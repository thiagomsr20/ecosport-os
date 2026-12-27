#include "gateway.hpp"

#include <cmath>
#include <cstdio>
#include <ctime>
#include <iomanip>
#include <locale>
#include <sstream>

namespace ecosport {
namespace {
constexpr std::array<SignalDefinition, signal_count> definitions{{
    {"engine.rpm", Unit::rpm},
    {"engine.coolant_temperature", Unit::celsius},
    {"vehicle.speed", Unit::kmh},
    {"electrical.battery_voltage", Unit::volt},
    {"engine.oil_pressure", Unit::bar}
}};

std::string escaped(const std::string& input) {
    std::string out;
    for (unsigned char c : input) {
        if (c == '"' || c == '\\') {
            out += '\\';
            out += static_cast<char>(c);
        } else if (c < 0x20) {
            char encoded[7];
            std::snprintf(encoded, sizeof(encoded), "\\u%04x", static_cast<unsigned>(c));
            out += encoded;
        } else {
            out += static_cast<char>(c);
        }
    }
    return out;
}
}

const SignalDefinition& definition(Signal signal) {
    return definitions.at(static_cast<std::size_t>(signal));
}
const char* unit_name(Unit unit) {
    switch (unit) {
    case Unit::rpm: return "rpm";
    case Unit::celsius: return "celsius";
    case Unit::kmh: return "km/h";
    case Unit::volt: return "volt";
    case Unit::bar: return "bar";
    case Unit::fahrenheit: return "fahrenheit";
    case Unit::meters_per_second: return "m/s";
    case Unit::millivolt: return "millivolt";
    case Unit::kilopascal: return "kPa";
    }
    return "unknown";
}
const char* quality_name(Quality quality) {
    switch (quality) {
    case Quality::simulated: return "simulated";
    case Quality::real: return "real";
    case Quality::estimated: return "estimated";
    case Quality::unavailable: return "unavailable";
    case Quality::stale: return "stale";
    }
    return "unavailable";
}

void Simulator::acquire(std::uint64_t now_ms, std::array<Sample, signal_count>& samples) {
    const double t = static_cast<double>(now_ms % 600000) / 1000.0;
    const double wave = std::sin(t * 0.35);
    const std::array<double, signal_count> values{{
        std::round(1700.0 + 800.0 * wave),
        std::round((88.0 + 4.0 * std::sin(t * 0.025)) * 10.0) / 10.0,
        std::round((35.0 + 30.0 * wave) * 10.0) / 10.0,
        std::round((14.1 + 0.2 * std::sin(t * 0.1)) * 10.0) / 10.0,
        0.0
    }};
    for (std::size_t i = 0; i < signal_count; ++i) {
        samples[i] = {static_cast<Signal>(i), values[i], definitions[i].unit,
                      i == static_cast<std::size_t>(Signal::oil_pressure)
                          ? Quality::unavailable : Quality::simulated, now_ms};
    }
}

Sample normalize(Sample sample) {
    const Unit target = definition(sample.signal).unit;
    if (sample.quality == Quality::unavailable || !std::isfinite(sample.value)) {
        sample.quality = Quality::unavailable;
    } else if (sample.unit != target) {
        if (sample.unit == Unit::fahrenheit && target == Unit::celsius)
            sample.value = (sample.value - 32.0) * 5.0 / 9.0;
        else if (sample.unit == Unit::meters_per_second && target == Unit::kmh)
            sample.value *= 3.6;
        else if (sample.unit == Unit::millivolt && target == Unit::volt)
            sample.value /= 1000.0;
        else if (sample.unit == Unit::kilopascal && target == Unit::bar)
            sample.value /= 100.0;
        else
            sample.quality = Quality::unavailable;
    }
    if (!std::isfinite(sample.value)) sample.quality = Quality::unavailable;
    sample.unit = target;
    return sample;
}
Sample with_staleness(Sample sample, std::uint64_t now_ms, std::uint64_t max_age_ms) {
    if (sample.quality == Quality::unavailable) return sample;
    if (sample.monotonic_ms > now_ms || now_ms - sample.monotonic_ms > max_age_ms)
        sample.quality = Quality::stale;
    return sample;
}

std::string telemetry_json(std::uint64_t sequence, const std::string& utc_timestamp,
                           const IVehicleProfile& profile,
                           const std::array<Sample, signal_count>& samples) {
    std::ostringstream out;
    out.imbue(std::locale::classic());
    out << "{\"schemaVersion\":\"1.0\",\"sequence\":" << sequence
        << ",\"timestamp\":\"" << escaped(utc_timestamp)
        << "\",\"source\":\"simulator\",\"vehicle\":{\"manufacturer\":\""
        << escaped(profile.manufacturer()) << "\",\"model\":\"" << escaped(profile.model())
        << "\",\"year\":" << profile.year() << "},\"signals\":{";
    bool first = true;
    for (const auto& sample : samples) {
        if (!first) out << ',';
        first = false;
        out << '"' << definition(sample.signal).id << "\":{\"value\":";
        if (sample.quality == Quality::unavailable || !std::isfinite(sample.value)) out << "null";
        else out << std::setprecision(12) << sample.value;
        out << ",\"unit\":\"" << unit_name(sample.unit)
            << "\",\"quality\":\"" << quality_name(sample.quality) << "\"}";
    }
    out << "}}";
    return out.str();
}

std::string simulation_timestamp(std::uint64_t elapsed_ms) {
    constexpr std::uint64_t epoch = 1767225600; // 2026-01-01T00:00:00Z
    const std::time_t seconds = static_cast<std::time_t>(epoch + elapsed_ms / 1000);
    std::tm utc{};
#ifdef _WIN32
    gmtime_s(&utc, &seconds);
#else
    gmtime_r(&seconds, &utc);
#endif
    char buffer[32];
    std::strftime(buffer, sizeof(buffer), "%Y-%m-%dT%H:%M:%SZ", &utc);
    return buffer;
}

bool Pipeline::tick(std::uint64_t now_ms, const std::string& timestamp) {
    std::array<Sample, signal_count> samples{};
    source_.acquire(now_ms, samples);
    for (auto& sample : samples) sample = with_staleness(normalize(sample), now_ms, 2000);
    history_.push({health_.frames, now_ms, samples});
    const auto json = telemetry_json(health_.frames++, timestamp, profile_, samples);
    const bool ok = publisher_.publish(json);
    if (!ok) ++health_.publish_errors;
    if (ok && !health_.connected) ++health_.reconnect_attempts;
    health_.connected = ok;
    health_.last_frame_ms = now_ms;
    return ok;
}
}
