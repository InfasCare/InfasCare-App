#pragma once
#include <WiFiClientSecure.h>
struct HTTPClient {
  bool begin(WiFiClientSecure&, const char*) { return true; }
  bool begin(WiFiClientSecure&, const String&) { return true; }
  void setTimeout(uint32_t) {}
  void addHeader(const char*, const String&) {}
  int POST(const String& b) { std::puts(b.c_str()); return 200; }
  String getString() { return String(""); }
  void end() {}
};
