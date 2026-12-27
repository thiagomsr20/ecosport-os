#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <string>

namespace ecosport {

enum class Quality { simulated, real, estimated, unavailable, stale };
enum class Unit { rpm, celsius, kmh, volt, bar, fahrenheit, meters_per_second, millivolt, kilopascal };
enum class Signal { rpm, coolant, speed, battery, oil_pressure, count };
constexpr std::size_t signal_count = static_cast<std::size_t>(Signal::count);

struct SignalDefinition {
    const char* id;
    Unit unit;
};
const SignalDefinition& definition(Signal signal);
const char* unit_name(Unit unit);
const char* quality_name(Quality quality);

struct Sample {
    Signal signal;
    double value;
    Unit unit;
    Quality quality;
    std::uint64_t monotonic_ms;
};

// Receive-only abstractions. No transport exposes a transmit operation.
struct CanFrame {
    std::uint32_t id;
    std::array<std::uint8_t, 8> data;
    std::uint8_t length;
    bool extended;
};
class ICanTransport {
public:
    virtual ~ICanTransport() = default;
    virtual bool receive(CanFrame& frame) = 0;
};
class IKLineTransport {
public:
    virtual ~IKLineTransport() = default;
    virtual bool receive_byte(std::uint8_t& byte) = 0;
};
class IDigitalInputReader {
public:
    virtual ~IDigitalInputReader() = default;
    virtual bool read(bool& value) = 0;
};
class IAnalogInputReader {
public:
    virtual ~IAnalogInputReader() = default;
    virtual bool read(double& value) = 0;
};
class ISignalDecoder {
public:
    virtual ~ISignalDecoder() = default;
    virtual bool decode(const CanFrame& frame, Sample& sample) = 0;
};
class IVehicleProfile {
public:
    virtual ~IVehicleProfile() = default;
    virtual const char* manufacturer() const = 0;
    virtual const char* model() const = 0;
    virtual int year() const = 0;
};
class EcoSportProfile final : public IVehicleProfile {
public:
    const char* manufacturer() const override { return "Ford"; }
    const char* model() const override { return "EcoSport"; }
    int year() const override { return 2007; }
};
class IVehicleDataSource {
public:
    virtual ~IVehicleDataSource() = default;
    virtual void acquire(std::uint64_t now_ms,
                         std::array<Sample, signal_count>& samples) = 0;
};
class ITelemetryPublisher {
public:
    virtual ~ITelemetryPublisher() = default;
    virtual bool publish(const std::string& json) = 0;
};
struct Health {
    std::uint64_t frames = 0;
    std::uint64_t publish_errors = 0;
    std::uint64_t reconnect_attempts = 0;
    std::uint64_t last_frame_ms = 0;
    bool connected = false;
};
class IHealthMonitor {
public:
    virtual ~IHealthMonitor() = default;
    virtual Health snapshot() const = 0;
};

// Fixed capacity, overwrite oldest on overflow. Access is single-task only.
template <typename T, std::size_t Capacity>
class RingBuffer {
    static_assert(Capacity > 0, "capacity must be positive");
    std::array<T, Capacity> data_{};
    std::size_t head_ = 0, size_ = 0;
public:
    void push(const T& value) {
        data_[head_] = value;
        head_ = (head_ + 1) % Capacity;
        if (size_ < Capacity) ++size_;
    }
    std::size_t size() const { return size_; }
    const T& at(std::size_t oldest_index) const {
        return data_[(head_ + Capacity - size_ + oldest_index) % Capacity];
    }
};

class Simulator final : public IVehicleDataSource {
public:
    void acquire(std::uint64_t now_ms, std::array<Sample, signal_count>& samples) override;
};

// Normalize only known, explicitly supported unit pairs. Invalid values become unavailable.
Sample normalize(Sample sample);
Sample with_staleness(Sample sample, std::uint64_t now_ms, std::uint64_t max_age_ms);
std::string telemetry_json(std::uint64_t sequence, const std::string& utc_timestamp,
                           const IVehicleProfile& profile,
                           const std::array<Sample, signal_count>& samples);
// Timestamp for a simulated clock with a fixed UTC epoch, advanced by elapsed milliseconds.
std::string simulation_timestamp(std::uint64_t elapsed_ms);

struct BufferedFrame {
    std::uint64_t sequence;
    std::uint64_t monotonic_ms;
    std::array<Sample, signal_count> samples;
};
class Pipeline final : public IHealthMonitor {
    IVehicleDataSource& source_;
    ITelemetryPublisher& publisher_;
    const IVehicleProfile& profile_;
    Health health_{};
    RingBuffer<BufferedFrame, 64> history_;
public:
    Pipeline(IVehicleDataSource& source, ITelemetryPublisher& publisher,
             const IVehicleProfile& profile) : source_(source), publisher_(publisher), profile_(profile) {}
    bool tick(std::uint64_t now_ms, const std::string& timestamp);
    Health snapshot() const override { return health_; }
    const RingBuffer<BufferedFrame, 64>& history() const { return history_; }
};
}
