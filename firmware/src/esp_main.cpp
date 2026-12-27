#ifdef ESP_PLATFORM
#include "gateway.hpp"
#include "sdkconfig.h"

#include <atomic>
#include <cstdio>
#include <cstring>
#include <new>
#include <string>
#include "esp_event.h"
#include "esp_heap_caps.h"
#include "esp_http_server.h"
#include "esp_log.h"
#include "esp_netif.h"
#include "esp_random.h"
#include "esp_system.h"
#include "esp_task_wdt.h"
#include "esp_timer.h"
#include "esp_wifi.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "nvs_flash.h"

namespace {
constexpr char tag[] = "gateway";
constexpr char ssid[] = "EcoSport-Gateway-Sim";
httpd_handle_t server = nullptr;
std::atomic<unsigned> ap_up{0}, pending{0};
std::atomic<unsigned> clients{0}, frames{0}, errors{0}, reconnects{0}, uptime_s{0};

void wifi_event(void*, esp_event_base_t, int32_t id, void*) {
    if (id == WIFI_EVENT_AP_START) ap_up.store(true);
    if (id == WIFI_EVENT_AP_STOP) ap_up.store(false);
}
esp_err_t send_json(httpd_req_t* req, const char* body) {
    httpd_resp_set_type(req, "application/json");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    httpd_resp_set_hdr(req, "Cache-Control", "no-store");
    return httpd_resp_sendstr(req, body);
}
esp_err_t info(httpd_req_t* req) {
    return send_json(req, R"({"device":"EcoSport Telemetry Gateway","firmwareVersion":"0.1.0","mode":"simulator","schemaVersion":"1.0","clock":"simulated"})");
}
esp_err_t capabilities(httpd_req_t* req) {
    return send_json(req, R"({"source":"simulator","readOnly":true,"vehicleTransmission":false,"interfaces":{"can":"not_connected","kLine":"not_implemented","wifi":"access_point"},"signals":["engine.rpm","engine.coolant_temperature","vehicle.speed","electrical.battery_voltage","engine.oil_pressure"],"updateHz":5})");
}
esp_err_t health(httpd_req_t* req) {
    char body[320];
    snprintf(body, sizeof(body),
             R"({"uptimeSeconds":%u,"freeHeapBytes":%u,"frames":%u,"publishErrors":%u,"reconnectAttempts":%u,"webSocketClients":%u,"accessPointUp":%s})",
             uptime_s.load(), static_cast<unsigned>(esp_get_free_heap_size()),
             frames.load(), errors.load(), reconnects.load(), clients.load(),
             ap_up.load() ? "true" : "false");
    return send_json(req, body);
}
esp_err_t websocket(httpd_req_t* req) {
    if (req->method == HTTP_GET) return ESP_OK;
    // This endpoint only sends telemetry. Reject all application frames.
    httpd_ws_frame_t frame{};
    if (httpd_ws_recv_frame(req, &frame, 0) != ESP_OK) return ESP_FAIL;
    return ESP_FAIL;
}
bool start_server() {
    httpd_config_t config = HTTPD_DEFAULT_CONFIG();
    if (httpd_start(&server, &config) != ESP_OK) {
        server = nullptr;
        return false;
    }
    httpd_uri_t routes[4]{};
    const char* paths[] = {"/info", "/capabilities", "/health", "/ws"};
    esp_err_t (*handlers[])(httpd_req_t*) = {info, capabilities, health, websocket};
    for (unsigned i = 0; i < 4; ++i) {
        routes[i].uri = paths[i];
        routes[i].method = HTTP_GET;
        routes[i].handler = handlers[i];
    }
    routes[3].is_websocket = true;
    for (const auto& route : routes) {
        if (httpd_register_uri_handler(server, &route) != ESP_OK) {
            httpd_stop(server);
            server = nullptr;
            return false;
        }
    }
    return true;
}
struct Work { std::string json; };
void broadcast(void* arg) {
    auto* work = static_cast<Work*>(arg);
    int sockets[16];
    size_t count = sizeof(sockets) / sizeof(sockets[0]);
    unsigned active = 0;
    if (httpd_get_client_list(server, &count, sockets) == ESP_OK) {
        for (size_t i = 0; i < count; ++i) {
            if (httpd_ws_get_fd_info(server, sockets[i]) != HTTPD_WS_CLIENT_WEBSOCKET) continue;
            ++active;
            httpd_ws_frame_t frame{};
            frame.type = HTTPD_WS_TYPE_TEXT;
            frame.payload = reinterpret_cast<uint8_t*>(work->json.data());
            frame.len = work->json.size();
            if (httpd_ws_send_frame_async(server, sockets[i], &frame) != ESP_OK) {
                ++errors;
                httpd_sess_trigger_close(server, sockets[i]);
            }
        }
    }
    clients.store(active);
    delete work;
    pending.store(false);
}
class WebPublisher final : public ecosport::ITelemetryPublisher {
public:
    bool publish(const std::string& json) override {
        unsigned expected = 0;
        if (!server || !ap_up.load() || !pending.compare_exchange_strong(expected, 1)) return false;
        auto* work = new (std::nothrow) Work{json};
        if (!work) { pending.store(false); return false; }
        if (httpd_queue_work(server, broadcast, work) != ESP_OK) {
            delete work;
            pending.store(false);
            return false;
        }
        return true;
    }
};
void random_password(uint8_t (&password)[64]) {
    uint8_t bytes[16];
    esp_fill_random(bytes, sizeof(bytes));
    constexpr char hex[] = "0123456789abcdef";
    for (size_t i = 0; i < sizeof(bytes); ++i) {
        password[i * 2] = hex[bytes[i] >> 4];
        password[i * 2 + 1] = hex[bytes[i] & 15];
    }
    password[32] = 0;
}
void init_wifi() {
    esp_err_t result = nvs_flash_init();
    if (result == ESP_ERR_NVS_NO_FREE_PAGES || result == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        // Only the simulation's NVS partition is used here.
        ESP_ERROR_CHECK(nvs_flash_erase());
        result = nvs_flash_init();
    }
    ESP_ERROR_CHECK(result);
    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    esp_netif_create_default_wifi_ap();
    wifi_init_config_t init = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&init));
    ESP_ERROR_CHECK(esp_event_handler_register(WIFI_EVENT, ESP_EVENT_ANY_ID, wifi_event, nullptr));
    wifi_config_t config{};
    std::memcpy(config.ap.ssid, ssid, sizeof(ssid) - 1);
    config.ap.ssid_len = sizeof(ssid) - 1;
    const char* configured = CONFIG_ECOSPORT_SIM_AP_PASSWORD;
    const size_t length = std::strlen(configured);
    if (length == 0) random_password(config.ap.password);
    else {
        if (length < 8 || length > 63) ESP_ERROR_CHECK(ESP_ERR_INVALID_ARG);
        std::memcpy(config.ap.password, configured, length);
    }
    config.ap.authmode = WIFI_AUTH_WPA2_PSK;
    config.ap.max_connection = 4;
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_AP));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_AP, &config));
    ESP_ERROR_CHECK(esp_wifi_start());
    if (length == 0) {
        // Refresh after Wi-Fi starts so the RF entropy source is active.
        random_password(config.ap.password);
        ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_AP, &config));
        std::printf("EcoSport bench AP password: %s\n", reinterpret_cast<const char*>(config.ap.password));
    }
}
}

extern "C" void app_main() {
    init_wifi();
    const bool watched = esp_task_wdt_add(nullptr) == ESP_OK;
    if (!watched) ESP_LOGW(tag, "Task watchdog subscription unavailable");
    static ecosport::Simulator source;
    static ecosport::EcoSportProfile profile;
    static WebPublisher publisher;
    // Keep the bounded history off the acquisition task stack.
    static ecosport::Pipeline pipeline(source, publisher, profile);
    const int64_t start = esp_timer_get_time();
    unsigned loops = 0;
    while (true) {
        const auto ms = static_cast<uint64_t>((esp_timer_get_time() - start) / 1000);
        uptime_s.store(static_cast<unsigned>(ms / 1000));
        if (loops % 5 == 0) {
            if (!ap_up.load()) {
                ++reconnects;
                const auto result = esp_wifi_start();
                if (result != ESP_OK) ESP_LOGW(tag, "wifi restart failed: %s", esp_err_to_name(result));
            }
            if (!server && ap_up.load()) {
                ++reconnects;
                if (!start_server()) ESP_LOGW(tag, "HTTP server start failed");
            }
        }
        pipeline.tick(ms, ecosport::simulation_timestamp(ms));
        const auto h = pipeline.snapshot();
        frames.store(static_cast<unsigned>(h.frames));
        // Count both queue failures and asynchronous socket failures.
        if (!h.connected) ++errors;
        if (loops % 25 == 0) {
            ESP_LOGI(tag, "{\"event\":\"health\",\"uptimeSeconds\":%u,\"frames\":%u,\"clients\":%u,\"errors\":%u}",
                     uptime_s.load(), frames.load(), clients.load(), errors.load());
        }
        ++loops;
        if (watched) esp_task_wdt_reset();
        vTaskDelay(pdMS_TO_TICKS(200));
    }
}
#endif
