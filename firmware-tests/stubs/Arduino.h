#pragma once
#include <cstdint>
#include <cstring>
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <string>
#include <algorithm>
#include <functional>
using std::max; using std::min; using std::isnan;
#define F(x) x
#define HIGH 1
#define LOW 0
#define OUTPUT 1
#define ADC_11db 3
#ifndef NAN
#define NAN (0.0f/0.0f)
#endif
class String {
 public:
  std::string s;
  String() {}
  String(const char* c) : s(c ? c : "") {}
  String(int v) : s(std::to_string(v)) {}
  String(unsigned v) : s(std::to_string(v)) {}
  String(const std::string& x) : s(x) {}
  const char* c_str() const { return s.c_str(); }
  unsigned length() const { return s.size(); }
  bool isEmpty() const { return s.empty(); }
  int indexOf(const char* p) const { auto i = s.find(p); return i == std::string::npos ? -1 : (int)i; }
  String substring(unsigned a, unsigned b) const { return String(s.substr(a, b - a)); }
  String& operator=(const char* c) { s = c ? c : ""; return *this; }
  String& operator+=(const char* c) { s += c; return *this; }
  bool concat(const char* c, unsigned n) { s.append(c, n); return true; }
  bool concat(const char* c) { s += c; return true; }
  bool concat(char c) { s += c; return true; }
  bool reserve(unsigned) { return true; }
  explicit operator bool() const { return !s.empty(); }
  char* begin() { return &s[0]; }
  bool operator==(const char* c) const { return s == c; }
  bool operator==(const String& o) const { return s == o.s; }
  bool equals(const char* c) const { return s == c; }
  bool equals(const String& o) const { return s == o.s; }
  char operator[](unsigned i) const { return s[i]; }
  String substring(unsigned a) const { return String(s.substr(a)); }
  void replace(const char* a, const char* b) { size_t i; std::string x(a); while ((i = s.find(x)) != std::string::npos) s.replace(i, x.size(), b); }
  void toUpperCase() { for (auto& c : s) c = toupper(c); }
  String operator+(const String& o) const { return String(s + o.s); }
};
inline String operator+(const String& a, const String& b) { return String(a.s + b.s); }
inline String operator+(const String& a, const char* b) { return String(a.s + b); }
inline String operator+(const char* a, const String& b) { return String(std::string(a) + b.s); }
struct SerialT {
  void begin(int) {}
  template <typename... A> void printf(const char* f, A... a) { std::printf(f, a...); }
  void println(const char* c) { std::puts(c); }
};
static SerialT Serial;
inline uint32_t g_ms_dummy = 0;
inline void pinMode(int, int) {}
inline void digitalWrite(int, int) {}
inline uint32_t g_ms = 0; inline int g_adc = 0;
inline int analogRead(int) { return g_adc; }
inline void analogReadResolution(int) {}
inline void analogSetPinAttenuation(int, int) {}
inline void delay(uint32_t ms) { g_ms += ms; }
inline void delayMicroseconds(uint32_t) {}
inline uint32_t millis() { return g_ms; }
inline uint32_t esp_random() { return 1; }
inline size_t strlcpy(char* d, const char* s, size_t n) { std::strncpy(d, s, n); d[n - 1] = 0; return std::strlen(s); }
// FreeRTOS
typedef void* QueueHandle_t; typedef uint32_t TickType_t;
struct portMUX_TYPE { int x; };
#define portMUX_INITIALIZER_UNLOCKED {0}
#define portENTER_CRITICAL(m) ((void)(m))
#define portEXIT_CRITICAL(m) ((void)(m))
#define pdTRUE 1
#define pdMS_TO_TICKS(x) (x)
#include <deque>
struct StubQueue { size_t item; size_t cap; std::deque<std::string> q; };
inline QueueHandle_t xQueueCreate(int cap, int item) { return new StubQueue{(size_t)item, (size_t)cap, {}}; }
inline int xQueueSend(QueueHandle_t h, const void* p, TickType_t) {
  if (!h) return 1; auto* q = (StubQueue*)h; if (q->q.size() >= q->cap) return 0;
  q->q.emplace_back((const char*)p, q->item); return 1; }
inline int xQueueReceive(QueueHandle_t h, void* p, TickType_t) {
  if (!h) return 0; auto* q = (StubQueue*)h; if (q->q.empty()) return 0;
  memcpy(p, q->q.front().data(), q->item); q->q.pop_front(); return 1; }
inline void vTaskDelay(TickType_t) {}
inline int xTaskCreatePinnedToCore(void (*)(void*), const char*, int, void*, int, void*, int) { return 1; }
