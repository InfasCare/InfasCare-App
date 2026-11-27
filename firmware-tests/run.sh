#!/usr/bin/env bash
# Compila o firmware no PC com stubs de Arduino/WiFi e roda os testes. Precisa de g++ e git.
set -euo pipefail
cd "$(dirname "$0")"
[ -d aj ] || git clone --depth 1 --branch v7.2.0 https://github.com/bblanchon/ArduinoJson.git aj
g++ -std=c++17 -w -Istubs -Iaj/src -I. -DARDUINO=10607 -DARDUINOJSON_ENABLE_ARDUINO_STREAM=0 -DARDUINOJSON_ENABLE_ARDUINO_PRINT=0 -DARDUINOJSON_ENABLE_PROGMEM=0 test_presenca.cpp -o /tmp/infascare_fw_test
/tmp/infascare_fw_test
