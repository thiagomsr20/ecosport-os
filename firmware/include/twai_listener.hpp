#pragma once

#include "gateway.hpp"
#ifdef ESP_PLATFORM
#include "driver/gpio.h"
#include "driver/twai.h"

namespace ecosport {
// Optional bench integration. No instance is started by the simulated firmware.
// Pins and timing must be supplied by a separately reviewed hardware integration.
class TwaiListener final : public ICanTransport {
    bool running_ = false;
public:
    TwaiListener() = default;
    TwaiListener(const TwaiListener&) = delete;
    TwaiListener& operator=(const TwaiListener&) = delete;
    ~TwaiListener() override;
    esp_err_t begin(gpio_num_t rx, gpio_num_t tx, const twai_timing_config_t& timing);
    bool receive(CanFrame& frame) override;
    void stop();
};
}
#endif
