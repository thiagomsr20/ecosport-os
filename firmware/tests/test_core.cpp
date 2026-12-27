#include "gateway.hpp"
#include "signal_catalog.hpp"

#include <cmath>
#include <cstring>
#include <iostream>
#include <limits>
#include <string>

namespace {
int failures = 0;
#define CHECK(expr) do { if (!(expr)) { \
    std::cerr << __FILE__ << ":" << __LINE__ << " failed: " #expr "\n"; ++failures; \
} } while (false)

class Publisher final : public ecosport::ITelemetryPublisher {
public:
    bool enabled = true;
    std::string last;
    bool publish(const std::string& json) override {
        last = json;
        return enabled;
    }
};
void test_catalog() {
    using namespace ecosport;
    for (std::size_t i = 0; i < signal_count; ++i) {
        const auto& signal = definition(static_cast<Signal>(i));
        bool found = false;
        for (const auto& entry : eco_catalog::signals) {
            if (std::strcmp(signal.id, entry.id) == 0) {
                found = true;
                CHECK(std::strcmp(unit_name(signal.unit), entry.unit) == 0);
                break;
            }
        }
        CHECK(found);
    }
}
void test_normalization() {
    using namespace ecosport;
    Sample s{Signal::coolant, 212, Unit::fahrenheit, Quality::real, 100};
    s = normalize(s);
    CHECK(s.unit == Unit::celsius && std::abs(s.value - 100) < 0.001);
    CHECK(s.quality == Quality::real);
    CHECK(with_staleness(s, 2100, 2000).quality == Quality::real);
    CHECK(with_staleness(s, 2101, 2000).quality == Quality::stale);
    CHECK(with_staleness(s, 99, 2000).quality == Quality::stale);
    s.unit = Unit::bar;
    CHECK(normalize(s).quality == Quality::unavailable);
    s.unit = Unit::celsius;
    s.value = std::numeric_limits<double>::quiet_NaN();
    CHECK(normalize(s).quality == Quality::unavailable);
    s.quality = Quality::unavailable;
    CHECK(with_staleness(s, 9999, 1).quality == Quality::unavailable);
    s = {Signal::speed, 10, Unit::meters_per_second, Quality::estimated, 0};
    CHECK(std::abs(normalize(s).value - 36) < 0.001);
    s = {Signal::battery, 14200, Unit::millivolt, Quality::real, 0};
    CHECK(std::abs(normalize(s).value - 14.2) < 0.001);
    s = {Signal::oil_pressure, 200, Unit::kilopascal, Quality::real, 0};
    CHECK(std::abs(normalize(s).value - 2) < 0.001);
}
void test_ring() {
    ecosport::RingBuffer<int, 3> ring;
    CHECK(ring.size() == 0);
    for (int i = 1; i <= 5; ++i) ring.push(i);
    CHECK(ring.size() == 3);
    CHECK(ring.at(0) == 3 && ring.at(1) == 4 && ring.at(2) == 5);
}
void test_pipeline() {
    using namespace ecosport;
    CHECK(simulation_timestamp(0) == "2026-01-01T00:00:00Z");
    CHECK(simulation_timestamp(86400000) == "2026-01-02T00:00:00Z");
    Simulator source;
    EcoSportProfile profile;
    Publisher publisher;
    Pipeline pipeline(source, publisher, profile);
    CHECK(pipeline.tick(0, simulation_timestamp(0)));
    CHECK(publisher.last.find("\"schemaVersion\":\"1.0\"") != std::string::npos);
    CHECK(publisher.last.find("\"source\":\"simulator\"") != std::string::npos);
    CHECK(publisher.last.find("\"engine.oil_pressure\":{\"value\":null,\"unit\":\"bar\",\"quality\":\"unavailable\"}") != std::string::npos);
    CHECK(publisher.last.find("\"sequence\":0") != std::string::npos);
    publisher.enabled = false;
    CHECK(!pipeline.tick(200, simulation_timestamp(200)));
    CHECK(!pipeline.snapshot().connected && pipeline.snapshot().publish_errors == 1);
    publisher.enabled = true;
    CHECK(pipeline.tick(400, simulation_timestamp(400)));
    CHECK(pipeline.snapshot().connected && pipeline.snapshot().reconnect_attempts == 2);
    CHECK(pipeline.snapshot().frames == 3 && pipeline.history().size() == 3);
    CHECK(pipeline.history().at(2).monotonic_ms == 400);
    CHECK(pipeline.history().at(2).sequence == 2);
    CHECK(pipeline.history().at(2).samples[0].quality == Quality::simulated);
}
}
int main() {
    test_catalog();
    test_normalization();
    test_ring();
    test_pipeline();
    if (failures) return 1;
    std::cout << "All gateway tests passed\n";
    return 0;
}
