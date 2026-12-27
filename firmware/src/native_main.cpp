#ifdef ECOSPORT_NATIVE
#include "gateway.hpp"
#include <iostream>
#include <limits>
#include <string>

namespace {
class ConsolePublisher final : public ecosport::ITelemetryPublisher {
public:
    bool publish(const std::string& json) override {
        std::cout << json << '\n';
        return static_cast<bool>(std::cout);
    }
};
}
int main(int argc, char** argv) {
    unsigned long count = 5;
    if (argc > 1) {
        try {
            const std::string arg(argv[1]);
            std::size_t consumed = 0;
            count = std::stoul(arg, &consumed);
            if (consumed != arg.size() || count > 1000000 || arg.empty() || arg[0] == '-') return 2;
        } catch (...) { return 2; }
    }
    ecosport::Simulator source;
    ecosport::EcoSportProfile profile;
    ConsolePublisher publisher;
    ecosport::Pipeline pipeline(source, publisher, profile);
    for (unsigned long i = 0; i < count; ++i) {
        const std::uint64_t ms = static_cast<std::uint64_t>(i) * 200;
        if (!pipeline.tick(ms, ecosport::simulation_timestamp(ms))) return 1;
    }
    return 0;
}
#endif
