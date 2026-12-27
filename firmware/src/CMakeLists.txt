idf_component_register(
  SRCS "core.cpp" "esp_main.cpp" "twai_listener.cpp"
  INCLUDE_DIRS "../include"
  REQUIRES esp_http_server esp_wifi esp_event esp_netif nvs_flash esp_timer esp_hw_support driver
)
target_compile_features(${COMPONENT_LIB} PUBLIC cxx_std_17)
