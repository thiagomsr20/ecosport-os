#ifdef ESP_PLATFORM
#include "twai_listener.hpp"

namespace ecosport {
TwaiListener::~TwaiListener() { stop(); }
esp_err_t TwaiListener::begin(gpio_num_t rx, gpio_num_t tx, const twai_timing_config_t& timing) {
    if (running_) return ESP_ERR_INVALID_STATE;
    twai_general_config_t general = TWAI_GENERAL_CONFIG_DEFAULT(tx, rx, TWAI_MODE_LISTEN_ONLY);
    const twai_filter_config_t filter = TWAI_FILTER_CONFIG_ACCEPT_ALL();
    esp_err_t result = twai_driver_install(&general, &timing, &filter);
    if (result != ESP_OK) return result;
    result = twai_start();
    if (result != ESP_OK) {
        twai_driver_uninstall();
        return result;
    }
    running_ = true;
    return ESP_OK;
}
bool TwaiListener::receive(CanFrame& frame) {
    if (!running_) return false;
    twai_message_t message{};
    if (twai_receive(&message, 0) != ESP_OK || message.rtr || message.data_length_code > 8)
        return false;
    frame = {};
    frame.id = message.identifier;
    frame.extended = message.extd;
    frame.length = message.data_length_code;
    for (std::size_t i = 0; i < frame.length; ++i) frame.data[i] = message.data[i];
    return true;
}
void TwaiListener::stop() {
    if (!running_) return;
    twai_stop();
    twai_driver_uninstall();
    running_ = false;
}
}
#endif
