#pragma once
#include <Arduino.h>
#define WL_CONNECTED 3
#define WIFI_STA 1
enum arduino_event_id_t { ARDUINO_EVENT_WIFI_STA_GOT_IP, ARDUINO_EVENT_WIFI_STA_DISCONNECTED };
union arduino_event_info_t { struct { uint8_t reason; } wifi_sta_disconnected; };
struct IPAddr { String toString() const { return String("1.2.3.4"); } };
struct WiFiT {
  int status() { return 0; }
  int RSSI() { return -50; }
  int RSSI(int) { return -50; }
  String macAddress() { return String("24:6F:28:AB:12:EF"); }
  void mode(int) {}
  void setSleep(bool) {}
  void setAutoReconnect(bool) {}
  void begin(const char*, const char*) {}
  void disconnect() {}
  void onEvent(std::function<void(arduino_event_id_t, arduino_event_info_t)>) {}
  int scanNetworks() { return 0; }
  String SSID(int) { return String("x"); }
  int channel(int) { return 1; }
  void scanDelete() {}
  IPAddr localIP() { return {}; }
};
static WiFiT WiFi;
