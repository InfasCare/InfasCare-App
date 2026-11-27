#pragma once
#include <Arduino.h>
#define ESP_PWR_LVL_P3 3
struct NimBLEAdvertising { void addServiceUUID(const char*) {} void setScanResponse(bool) {} bool start() { std::puts("[stub] adv start"); return true; } };
struct NimBLEDevice {
  static void init(const char* n) { std::printf("[stub] BLE init %s\n", n); }
  static void setPower(int) {}
  static NimBLEAdvertising* getAdvertising() { static NimBLEAdvertising a; return &a; }
};
