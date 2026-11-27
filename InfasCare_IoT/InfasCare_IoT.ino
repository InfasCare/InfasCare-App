/*
  InfasCare IoT — firmware v1.4.4
  ESP32 + FSR (presença)  ->  Firestore
  DHT11 (temperatura): ligado (ENABLE_TEMPERATURE). Sem buzzer.

  Arquitetura
  - Core 1 (loop): sensores. NUNCA depende da rede.
  - Core 0 (netTask): Wi-Fi, login Firebase, telemetria e alertas.
  - Comunicação entre os dois: struct protegida por portMUX + fila de alertas.

  Fluxo no Firestore (coleções que o app já usa)
  - dispositivos/{DEVICE_DOC_ID}: criado no boot (se não existir) e atualizado
    a cada TELEMETRY_PERIOD_MS ou imediatamente quando a presença muda.
  - eventos/{id}: um documento por mudança CONFIRMADA de presença/ausência
    (gravação separada e NÃO bloqueante: se falhar, o estado de presença do
    dispositivo continua sendo atualizado normalmente). Alimenta o Histórico.
  - alertas/{id}: criança detectada (ALERT_ON_PRESENCE), ausência da criança (ALERT_ON_ABSENCE) e, com
    ENABLE_TEMPERATURE=1, criança + temperatura alta.

  Ligações:
  - FSR: 3V3 -> FSR -> GPIO34 -> resistor 10k -> GND
  - LED azul da placa (GPIO2): acende quando há presença
  - (ENABLE_TEMPERATURE) DHT11 de 4 pinos (grade p/ você): 1 VCC -> 3V3, 2 DATA -> GPIO4,
    3 NC (não liga), 4 GND -> GND; resistor 10k entre DATA e 3V3 (pull-up)

  Bibliotecas: "ArduinoJson" (v7) e (ENABLE_BLE) "NimBLE-Arduino" (h2zero, v2.x). Com ENABLE_TEMPERATURE=1 também:
  "DHT sensor library" (Adafruit) e "Adafruit Unified Sensor".
*/

// ───────────────── Chaves de funcionalidade ─────────────────
#define ENABLE_TEMPERATURE 1   // 1 = liga o DHT11 (leitura, alertas e risco)
#define ENABLE_BLE         1   // 1 = anuncia por Bluetooth LE (o app detecta a proximidade da cadeirinha)
#define ALERT_ON_PRESENCE  1   // 1 = cria um alerta quando a criança é detectada na cadeirinha
#define ALERT_ON_ABSENCE   1   // 1 = cria um alerta quando a criança é retirada da cadeirinha

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#if ENABLE_BLE
#include <NimBLEDevice.h>  // Biblioteca "NimBLE-Arduino" (h2zero) — mais leve que o BLE padrão
#endif
#if ENABLE_TEMPERATURE
#include <DHT.h>
#endif
#include "secrets.h"

// ── Wi-Fi definido direto no código (TEMPORÁRIO) ──────────────────────────
// Sobrescreve o que vier do secrets.h, para garantir que ESTES valores sejam usados.
// Depois que funcionar, apague este bloco e use só o secrets.h.
#undef  WIFI_SSID
#undef  WIFI_PASSWORD
#define WIFI_SSID      "LETICIA"
#define WIFI_PASSWORD  "@fasilw1"

// ───────────────────────── Pinos ─────────────────────────
// GPIO34 é ADC1 (ADC2 NÃO funciona com Wi-Fi ligado).
constexpr uint8_t FSR_PIN    = 34;
constexpr uint8_t LED_PIN    = 2;   // LED azul da maioria das DevKit
constexpr uint8_t DHT_PIN    = 4;
#define DHT_TYPE DHT11

// ─────────────────── Parâmetros ajustáveis ───────────────────
constexpr int      FSR_ON_THRESHOLD      = 600;    // acima disso => criança sentou (CALIBRAR)
constexpr int      FSR_OFF_THRESHOLD     = 400;    // abaixo disso => criança saiu (histerese)
// Filtro por janela deslizante (tolera picos esporádicos do sensor, que antes
// reiniciavam o tempo de confirmação e deixavam a presença "presa" em 1).
constexpr uint8_t  WINDOW_SAMPLES        = 30;     // 30 leituras x 100 ms = janela de 3 s
constexpr uint8_t  ON_MIN_PCT            = 70;     // >=70% da janela pressionada => criança presente
constexpr uint8_t  OFF_MAX_PCT           = 20;     // <=20% da janela pressionada => criança ausente
constexpr float    TEMP_HIGH_C           = 35.0f;  // DHT11 tem ±2 °C de precisão
constexpr float    TEMP_HYSTERESIS_C     = 2.0f;
constexpr uint8_t  DHT_FAULT_AFTER       = 5;      // leituras seguidas falhas => sensor com defeito
constexpr uint32_t FSR_PERIOD_MS         = 100;
constexpr uint32_t DHT_PERIOD_MS         = 2500;   // DHT11 aguenta no máx. 1 leitura/s
constexpr uint32_t TELEMETRY_PERIOD_MS   = 30000;  // 2880 escritas/dia (cota grátis: 20k)
constexpr uint32_t CRITICAL_REPEAT_MS    = 5UL * 60UL * 1000UL;
constexpr uint32_t HTTP_TIMEOUT_MS       = 10000;

#define DEVICE_DOC_ID     "esp32-infascare-01"
#define FIRMWARE_VERSION  "v1.4.4"
// UUID do serviço BLE do InfasCare (o app filtra por ele). O NOME anunciado é
// "InfasCare-XXXX", onde XXXX = últimos 2 bytes do MAC Wi-Fi (campo macAddress no Firestore).
#define BLE_SERVICE_UUID  "6e1f0001-7a4c-4b8e-9f3a-1a2b5c4e0001"

// ───────────────────── Endpoints Firestore ─────────────────────
#define FS_BASE        "projects/" FIREBASE_PROJECT_ID "/databases/(default)/documents"
#define FS_COMMIT_URL  "https://firestore.googleapis.com/v1/" FS_BASE ":commit"
#define AUTH_URL       "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" FIREBASE_API_KEY

// ───────────────────── Estado compartilhado ─────────────────────
struct Telemetry {
  bool  ready;        // já houve a 1ª leitura do FSR (antes disso NÃO se envia nada)
  uint32_t presenceSeq; // incrementa a cada mudança de presença (-> presenceChangedAt)
  bool  presence;
  bool  tempValid;
  float tempC;
  int   fsrRaw;
  bool  sensorFault;
  bool  dirty;        // houve mudança relevante: enviar já
};

struct PresenceEvent {
  bool present;       // true = criança colocada, false = criança retirada
  int  fsrRaw;
};

struct AlertMsg {
  char type[16];
  char title[48];
  char desc[112];
};

static Telemetry     g_tel = {};
static portMUX_TYPE  g_mux = portMUX_INITIALIZER_UNLOCKED;
static QueueHandle_t g_alertQueue = nullptr;
static QueueHandle_t g_presenceQueue = nullptr;

#if ENABLE_TEMPERATURE
static DHT dht(DHT_PIN, DHT_TYPE);
#endif

// Sessão Firebase (usada só pela netTask)
static String   g_idToken;
static String   g_uid;
static uint32_t g_tokenExpiresAt = 0;
static bool     g_registered = false;

// ───────────────────────── Utilidades ─────────────────────────
static void logHttpError(const char* what, int code, const String& body) {
  Serial.printf("[NET] %s falhou (HTTP %d): %s\n", what, code, body.substring(0, 220).c_str());
}

static int rssiToLevel(int rssi) {
  if (WiFi.status() != WL_CONNECTED) return 0;
  if (rssi >= -55) return 4;
  if (rssi >= -65) return 3;
  if (rssi >= -75) return 2;
  if (rssi >  -85) return 1;
  return 0;
}

static void queueAlert(const char* type, const char* title, const char* desc) {
  AlertMsg m = {};
  strlcpy(m.type, type, sizeof(m.type));
  strlcpy(m.title, title, sizeof(m.title));
  strlcpy(m.desc, desc, sizeof(m.desc));
  if (xQueueSend(g_alertQueue, &m, 0) != pdTRUE) {
    Serial.println(F("[ALERTA] fila cheia, alerta descartado"));
  }
}

// ───────────────────────── Firebase REST ─────────────────────────
static bool signIn() {
  WiFiClientSecure client;
  client.setInsecure();  // TODO produção: validar certificado (CA bundle / pinning)
  HTTPClient http;
  if (!http.begin(client, AUTH_URL)) return false;
  http.setTimeout(HTTP_TIMEOUT_MS);
  http.addHeader("Content-Type", "application/json");

  JsonDocument req;
  req["email"] = DEVICE_USER_EMAIL;
  req["password"] = DEVICE_USER_PASSWORD;
  req["returnSecureToken"] = true;
  String body;
  serializeJson(req, body);

  int code = http.POST(body);
  String resp = http.getString();
  http.end();

  if (code != 200) {
    logHttpError("login Firebase", code, resp);
    return false;
  }

  JsonDocument doc;
  if (deserializeJson(doc, resp)) {
    Serial.println(F("[NET] resposta de login inválida"));
    return false;
  }
  g_idToken = doc["idToken"].as<String>();
  g_uid     = doc["localId"].as<String>();
  long expiresIn = atol(doc["expiresIn"] | "3600");
  g_tokenExpiresAt = millis() + (uint32_t)(max(expiresIn - 300L, 60L)) * 1000UL;
  Serial.println(F("[NET] login Firebase OK"));
  return true;
}

static bool ensureToken() {
  bool expired = g_idToken.isEmpty() || (int32_t)(millis() - g_tokenExpiresAt) >= 0;
  return expired ? signIn() : true;
}

// Envia um Write (ou vários) para o endpoint :commit. Retorna o código HTTP.
static int firestoreCommit(const String& body, String& resp) {
  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  if (!http.begin(client, FS_COMMIT_URL)) return -1;
  http.setTimeout(HTTP_TIMEOUT_MS);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", "Bearer " + g_idToken);
  int code = http.POST(body);
  resp = http.getString();
  http.end();
  if (code == 401 || code == 403) {
    // token pode ter sido revogado: força novo login no próximo ciclo
    if (resp.indexOf("UNAUTHENTICATED") >= 0) g_idToken = "";
  }
  return code;
}

static void addServerTimestamp(JsonObject write, const char* fieldPath) {
  JsonObject t = write["updateTransforms"].add<JsonObject>();
  t["fieldPath"] = fieldPath;
  t["setToServerValue"] = "REQUEST_TIME";
}

// Cria o documento do dispositivo se ainda não existir (não sobrescreve nome/isMain editados no app).
static bool registerDevice(const Telemetry& snap) {
  JsonDocument doc;
  JsonObject w = doc["writes"].add<JsonObject>();
  JsonObject upd = w["update"].to<JsonObject>();
  upd["name"] = FS_BASE "/dispositivos/" DEVICE_DOC_ID;

  JsonObject f = upd["fields"].to<JsonObject>();
  f["responsavelId"]["stringValue"] = g_uid;
  f["name"]["stringValue"]          = "Cadeirinha InfasCare";
  f["model"]["stringValue"]         = "InfasCare ESP32";
  f["status"]["stringValue"]        = "conectado";
  // sem "battery": o hardware não mede bateria (o app mostra "—")
  f["signal"]["integerValue"]       = String(rssiToLevel(WiFi.RSSI()));
  if (snap.tempValid) f["temperature"]["doubleValue"] = snap.tempC;  // só com o DHT11 ligado
  f["lastSeen"]["stringValue"]      = "Agora";
  f["firmware"]["stringValue"]      = FIRMWARE_VERSION;
  f["macAddress"]["stringValue"]    = WiFi.macAddress();
  f["isMain"]["booleanValue"]       = false;
  f["presence"]["booleanValue"]     = snap.presence;
  f["fsrRaw"]["integerValue"]       = String(snap.fsrRaw);

  w["currentDocument"]["exists"] = false;  // só cria; se já existir, o Firestore recusa
  addServerTimestamp(w, "criadoEm");
  addServerTimestamp(w, "lastSeenAt");

  String body, resp;
  serializeJson(doc, body);
  int code = firestoreCommit(body, resp);

  if (code == 200) {
    Serial.println(F("[NET] dispositivo registrado no Firestore"));
    return true;
  }
  if (code == 409 || resp.indexOf("ALREADY_EXISTS") >= 0) {
    Serial.println(F("[NET] dispositivo já registrado"));
    return true;
  }
  logHttpError("registrar dispositivo", code, resp);
  return false;
}

static bool sendTelemetry(const Telemetry& snap, bool presenceChanged) {
  JsonDocument doc;
  JsonObject w = doc["writes"].add<JsonObject>();
  JsonObject upd = w["update"].to<JsonObject>();
  upd["name"] = FS_BASE "/dispositivos/" DEVICE_DOC_ID;

  JsonObject f = upd["fields"].to<JsonObject>();
  JsonArray mask = w["updateMask"]["fieldPaths"].to<JsonArray>();

  f["status"]["stringValue"]    = "conectado";           mask.add("status");
  f["lastSeen"]["stringValue"]  = "Agora";               mask.add("lastSeen");
  f["signal"]["integerValue"]   = String(rssiToLevel(WiFi.RSSI())); mask.add("signal");
  f["presence"]["booleanValue"] = snap.presence;         mask.add("presence");
  f["fsrRaw"]["integerValue"]   = String(snap.fsrRaw);   mask.add("fsrRaw");
  if (snap.tempValid) {
    f["temperature"]["doubleValue"] = snap.tempC;        mask.add("temperature");
  }
  addServerTimestamp(w, "lastSeenAt");
  if (presenceChanged) addServerTimestamp(w, "presenceChangedAt");  // hora (do servidor) da última mudança

  String body, resp;
  serializeJson(doc, body);
  int code = firestoreCommit(body, resp);

  if (code == 200) return true;
  if (code == 403 || code == 404) g_registered = false;  // doc removido no app? tenta recriar
  logHttpError("telemetria", code, resp);
  return false;
}

// Grava UM evento de histórico (presença/ausência). Separado do estado do dispositivo
// de propósito: se esta gravação falhar (ex.: regras do Firestore sem a coleção
// "eventos"), o estado de presença no app continua correto.
static bool sendPresenceEvent(const PresenceEvent& ev) {
  char id[28];
  snprintf(id, sizeof(id), "ev-%08lx%04lx", (unsigned long)esp_random(), (unsigned long)(millis() & 0xFFFF));

  JsonDocument doc;
  JsonObject w = doc["writes"].add<JsonObject>();
  JsonObject upd = w["update"].to<JsonObject>();
  upd["name"] = String(FS_BASE "/eventos/") + id;
  JsonObject f = upd["fields"].to<JsonObject>();
  f["tipo"]["stringValue"]          = ev.present ? "presenca" : "ausencia";
  f["deviceId"]["stringValue"]      = DEVICE_DOC_ID;
  f["fsrRaw"]["integerValue"]       = String(ev.fsrRaw);
  f["responsavelId"]["stringValue"] = g_uid;
  w["currentDocument"]["exists"] = false;
  addServerTimestamp(w, "criadoEm");

  String body, resp;
  serializeJson(doc, body);
  int code = firestoreCommit(body, resp);
  if (code == 200) {
    Serial.printf("[NET] evento de histórico enviado: %s\n", ev.present ? "PRESENCA" : "AUSENCIA");
    return true;
  }
  logHttpError("evento de histórico", code, resp);
  if (code == 403) Serial.println(F("[NET] dica: publique o firestore.rules novo (coleção 'eventos')."));
  return false;
}

static bool sendAlert(const AlertMsg& m) {
  char id[28];
  snprintf(id, sizeof(id), "esp32-%08lx%04lx", (unsigned long)esp_random(), (unsigned long)(millis() & 0xFFFF));

  JsonDocument doc;
  JsonObject w = doc["writes"].add<JsonObject>();
  JsonObject upd = w["update"].to<JsonObject>();
  upd["name"] = String(FS_BASE "/alertas/") + id;

  JsonObject f = upd["fields"].to<JsonObject>();
  f["type"]["stringValue"]          = m.type;
  f["title"]["stringValue"]         = m.title;
  f["description"]["stringValue"]   = m.desc;
  f["read"]["booleanValue"]         = false;
  f["responsavelId"]["stringValue"] = g_uid;

  w["currentDocument"]["exists"] = false;
  addServerTimestamp(w, "criadoEm");

  String body, resp;
  serializeJson(doc, body);
  int code = firestoreCommit(body, resp);
  if (code == 200) {
    Serial.printf("[NET] alerta enviado: %s\n", m.title);
    return true;
  }
  logHttpError("alerta", code, resp);
  return false;
}

// ───────────────────────── Task de rede (core 0) ─────────────────────────
static void netTask(void*) {
  uint32_t lastTelemetry = 0;
  bool     sentOnce = false;
  uint32_t lastWifiAttempt = millis() - 10000;  // 1ª tentativa com diagnóstico já no início

  AlertMsg pending;
  bool     hasPending = false;
  uint8_t  pendingTries = 0;

  PresenceEvent pendingEv;
  bool     hasPendingEv = false;
  uint8_t  evTries = 0;
  uint32_t evRetryAt = 0;
  uint32_t lastSentSeq = 0;   // última mudança de presença já gravada em presenceChangedAt

  for (;;) {
    if (WiFi.status() != WL_CONNECTED) {
      if (millis() - lastWifiAttempt > 10000) {
        Serial.println(F("[WIFI] reconectando..."));
        WiFi.disconnect();
        vTaskDelay(pdMS_TO_TICKS(200));
        // Diagnóstico: mostra o que o ESP32 enxerga a cada tentativa
        int n = WiFi.scanNetworks();
        bool achou = false;
        if (n < 0) Serial.println(F("[WIFI] a busca de redes falhou, tentando de novo no proximo ciclo"));
        Serial.printf("[WIFI] procurando \"%s\" (%d letras). Redes vistas: %d\n",
                      WIFI_SSID, (int)strlen(WIFI_SSID), n);
        for (int i = 0; i < n; i++) {
          Serial.printf("   \"%s\" (canal %d, %d dBm)\n",
                        WiFi.SSID(i).c_str(), WiFi.channel(i), WiFi.RSSI(i));
          if (WiFi.SSID(i) == WIFI_SSID) achou = true;
        }
        Serial.printf("[WIFI] rede \"%s\" %s\n", WIFI_SSID,
                      achou ? "ENCONTRADA" : "NAO ENCONTRADA (5 GHz, longe ou nome diferente)");
        WiFi.scanDelete();
        WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
        lastWifiAttempt = millis();
      }
      vTaskDelay(pdMS_TO_TICKS(1000));
      continue;
    }

    if (!ensureToken()) { vTaskDelay(pdMS_TO_TICKS(15000)); continue; }

    Telemetry snap;
    portENTER_CRITICAL(&g_mux);
    snap = g_tel;
    g_tel.dirty = false;
    portEXIT_CRITICAL(&g_mux);

    // não envia nada antes da 1ª leitura do sensor (evita "ausente" falso no boot)
    if (!snap.ready) { vTaskDelay(pdMS_TO_TICKS(500)); continue; }

    if (!g_registered) {
      if (!registerDevice(snap)) {
        if (snap.dirty) { portENTER_CRITICAL(&g_mux); g_tel.dirty = true; portEXIT_CRITICAL(&g_mux); }
        vTaskDelay(pdMS_TO_TICKS(15000));
        continue;
      }
      g_registered = true;
      snap.dirty = true;       // envia já a telemetria completa (inclui presenceChangedAt)
    }

    // 0) eventos de histórico — NÃO bloqueiam o estado de presença
    if (!hasPendingEv && xQueueReceive(g_presenceQueue, &pendingEv, 0) == pdTRUE) {
      hasPendingEv = true;
      evTries = 0;
      evRetryAt = 0;
    }
    if (hasPendingEv && (int32_t)(millis() - evRetryAt) >= 0) {
      if (sendPresenceEvent(pendingEv)) {
        hasPendingEv = false;
      } else if (++evTries >= 4) {
        Serial.println(F("[NET] evento de histórico descartado após 4 tentativas"));
        hasPendingEv = false;
      } else {
        evRetryAt = millis() + 5000;
      }
    }

    // 1) alertas têm prioridade
    if (!hasPending && xQueueReceive(g_alertQueue, &pending, 0) == pdTRUE) {
      hasPending = true;
      pendingTries = 0;
    }
    if (hasPending) {
      if (sendAlert(pending)) {
        hasPending = false;
      } else if (++pendingTries >= 5) {
        Serial.println(F("[ALERTA] descartado após 5 tentativas"));
        hasPending = false;
      } else {
        vTaskDelay(pdMS_TO_TICKS(5000));
      }
    }

    // 2) telemetria periódica ou por mudança de estado
    uint32_t now = millis();
    bool presenceChanged = (snap.presenceSeq != lastSentSeq);
    if (!sentOnce || snap.dirty || presenceChanged || (now - lastTelemetry) >= TELEMETRY_PERIOD_MS) {
      if (sendTelemetry(snap, presenceChanged)) {
        lastTelemetry = now;
        sentOnce = true;
        lastSentSeq = snap.presenceSeq;
      } else {
        if (snap.dirty) { portENTER_CRITICAL(&g_mux); g_tel.dirty = true; portEXIT_CRITICAL(&g_mux); }
        vTaskDelay(pdMS_TO_TICKS(2000));
      }
    }

    vTaskDelay(pdMS_TO_TICKS(300));
  }
}

// ───────────────────────── Sensores (core 1) ─────────────────────────
static int readFsr() {
  uint32_t sum = 0;
  for (int i = 0; i < 8; i++) {
    sum += analogRead(FSR_PIN);
    delayMicroseconds(200);
  }
  return (int)(sum / 8);
}

#if ENABLE_BLE
// Só ANUNCIA (broadcast). Não aceita conexão nem envia dados: o app só mede o sinal (RSSI).
static void startBle() {
  String mac = WiFi.macAddress();           // "AA:BB:CC:DD:EE:FF"
  String sufixo = mac.substring(12);        // "EE:FF"
  sufixo.replace(":", "");
  sufixo.toUpperCase();
  String nome = String("InfasCare-") + sufixo;

  NimBLEDevice::init(nome.c_str());
  NimBLEDevice::setPower(3);                // NimBLE 2.x: valor em dBm (+3 dBm)

  NimBLEAdvertising* adv = NimBLEDevice::getAdvertising();
  adv->addServiceUUID(BLE_SERVICE_UUID);
  adv->enableScanResponse(true);            // NimBLE 2.x (na 1.x era setScanResponse)
  adv->start();

  Serial.printf("[BLE] anunciando como \"%s\"\n", nome.c_str());
}
#endif

void setup() {
  Serial.begin(115200);
  delay(3000);  // dá tempo de abrir o Serial Monitor antes das mensagens de boot
  Serial.println(F("\n=== InfasCare IoT " FIRMWARE_VERSION " ==="));
  Serial.printf("[CFG] rede configurada: \"%s\"\n", WIFI_SSID);

  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  analogReadResolution(12);
  analogSetPinAttenuation(FSR_PIN, ADC_11db);  // faixa 0–3,3 V
#if ENABLE_TEMPERATURE
  dht.begin();
#endif

  g_alertQueue = xQueueCreate(6, sizeof(AlertMsg));
  g_presenceQueue = xQueueCreate(8, sizeof(PresenceEvent));

  WiFi.mode(WIFI_STA);
#if ENABLE_BLE
  startBle();
#endif
  WiFi.setSleep(false);  // mais estável com HTTPS
  WiFi.onEvent([](arduino_event_id_t event, arduino_event_info_t info) {
    if (event == ARDUINO_EVENT_WIFI_STA_GOT_IP) {
      Serial.printf("[WIFI] conectado! IP=%s RSSI=%d dBm\n", WiFi.localIP().toString().c_str(), WiFi.RSSI());
    } else if (event == ARDUINO_EVENT_WIFI_STA_DISCONNECTED) {
      // 201 = rede não encontrada | 15/202 = senha errada | 2 = autenticação expirou
      Serial.printf("[WIFI] desconectado, motivo=%d\n", info.wifi_sta_disconnected.reason);
    }
  });

  // Diagnóstico: lista as redes 2,4 GHz que o ESP32 enxerga
  int n = WiFi.scanNetworks();
  bool achou = false;
  Serial.printf("[WIFI] %d redes encontradas:\n", n);
  for (int i = 0; i < n; i++) {
    Serial.printf("  %s (canal %d, %d dBm)\n", WiFi.SSID(i).c_str(), WiFi.channel(i), WiFi.RSSI(i));
    if (WiFi.SSID(i) == WIFI_SSID) achou = true;
  }
  Serial.printf("[WIFI] rede \"%s\" %s\n", WIFI_SSID, achou ? "ENCONTRADA" : "NAO ENCONTRADA (5 GHz, longe ou nome errado)");
  WiFi.scanDelete();

  WiFi.setAutoReconnect(false);  // a netTask reconecta e imprime o diagnóstico
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  xTaskCreatePinnedToCore(netTask, "net", 16384, nullptr, 1, nullptr, 0);

  // pisca o LED no boot
  digitalWrite(LED_PIN, HIGH);
  delay(80);
  digitalWrite(LED_PIN, LOW);
}

void loop() {
  static bool     presence = false;
  static uint8_t  win[WINDOW_SAMPLES] = {};
  static uint8_t  winIdx = 0, winCount = 0;
  static int      fsrMaxPrint = 0;   // maior leitura desde o último log (diagnóstico)
  static float    lastTemp = NAN;
  static uint8_t  dhtFails = 0;
  static bool     tempHigh = false, prevRisk = false, prevTempHigh = false, prevFault = false;
  static uint32_t lastFsr = 0, lastDht = 0, lastCritical = 0, lastPrint = 0;
  static int      fsr = 0;
  static bool     sensorFault = false;
  static bool     haveReading = false;
  static uint32_t presenceSeq = 0;
  bool            tempOk = false;

  uint32_t now = millis();
  bool changed = false;

  // — FSR + presença com debounce e histerese —
  if (now - lastFsr >= FSR_PERIOD_MS) {
    lastFsr = now;
    fsr = readFsr();
    if (!haveReading) {
      // 1ª leitura: assume o estado real do sensor, sem gerar evento (nem alerta falso)
      haveReading = true;
      presence = fsr > FSR_ON_THRESHOLD;
      winIdx = 0; winCount = 0;
      digitalWrite(LED_PIN, presence ? HIGH : LOW);
      changed = true;
      presenceSeq++;
      Serial.printf("[SENSOR] leitura inicial: presença=%s (FSR=%d)\n", presence ? "SIM" : "NAO", fsr);
    } else {
      // Cada leitura vira "pressionado ou não" (com histerese) e entra na janela.
      win[winIdx] = (presence ? (fsr > FSR_OFF_THRESHOLD) : (fsr > FSR_ON_THRESHOLD)) ? 1 : 0;
      winIdx = (winIdx + 1) % WINDOW_SAMPLES;
      if (winCount < WINDOW_SAMPLES) winCount++;

      if (winCount == WINDOW_SAMPLES) {
        uint8_t pressed = 0;
        for (uint8_t i = 0; i < WINDOW_SAMPLES; i++) pressed += win[i];
        uint8_t pct = (uint8_t)(pressed * 100 / WINDOW_SAMPLES);

        bool newPresence = presence;
        if (!presence && pct >= ON_MIN_PCT)  newPresence = true;
        if (presence  && pct <= OFF_MAX_PCT) newPresence = false;

        if (newPresence != presence) {
          presence = newPresence;
          winIdx = 0; winCount = 0;   // recomeça a janela já com o limite do novo estado
          digitalWrite(LED_PIN, presence ? HIGH : LOW);
          changed = true;
          presenceSeq++;
          Serial.printf("[SENSOR] presença: %s (FSR=%d, janela=%u%%)\n", presence ? "SIM" : "NAO", fsr, pct);

          PresenceEvent ev = { presence, fsr };
          if (xQueueSend(g_presenceQueue, &ev, 0) != pdTRUE) {
            Serial.println(F("[SENSOR] fila de eventos cheia, evento descartado"));
          }
#if ALERT_ON_PRESENCE
          if (presence) {
            queueAlert("sucesso", "Criança detectada na cadeirinha",
                       "A cadeirinha detectou a presença da criança.");
          }
#endif
#if ALERT_ON_ABSENCE
          if (!presence) {
            queueAlert("informativo", "Criança retirada da cadeirinha",
                       "A cadeirinha deixou de detectar a presença da criança.");
          }
#endif
        }
      }
    }
    if (fsr > fsrMaxPrint) fsrMaxPrint = fsr;
  }

#if ENABLE_TEMPERATURE
  // — DHT11 —
  if (now - lastDht >= DHT_PERIOD_MS) {
    lastDht = now;
    float t = dht.readTemperature();
    if (isnan(t)) { if (dhtFails < 255) dhtFails++; }
    else          { lastTemp = t; dhtFails = 0; }
    sensorFault = dhtFails >= DHT_FAULT_AFTER;
  }

  tempOk = !isnan(lastTemp) && !sensorFault;
  if (tempOk) {
    if (!tempHigh && lastTemp >= TEMP_HIGH_C) tempHigh = true;
    else if (tempHigh && lastTemp <= TEMP_HIGH_C - TEMP_HYSTERESIS_C) tempHigh = false;
  }  // sensor com falha: mantém o último estado (fail-safe)
#endif

  bool risk = presence && tempHigh;

#if ENABLE_TEMPERATURE
  // — Eventos para a nuvem (borda de subida) —
  char desc[112];
  if (risk && (!prevRisk || (now - lastCritical) >= CRITICAL_REPEAT_MS)) {
    snprintf(desc, sizeof(desc), "Criança na cadeirinha com temperatura de %.0f °C. Verifique imediatamente.", lastTemp);
    queueAlert("critico", "Alerta crítico", desc);
    lastCritical = now;
  }
  if (tempHigh && !presence && !prevTempHigh) {
    snprintf(desc, sizeof(desc), "Temperatura interna de %.0f °C, acima do limite.", lastTemp);
    queueAlert("temperatura", "Temperatura elevada", desc);
  }
  if (sensorFault && !prevFault) {
    queueAlert("informativo", "Sensor de temperatura sem leitura", "O DHT11 parou de responder. Verifique a fiação.");
  }
#endif
  if (risk != prevRisk) changed = true;
  prevRisk = risk; prevTempHigh = tempHigh; prevFault = sensorFault;

  // — Publica snapshot para a netTask —
  portENTER_CRITICAL(&g_mux);
  g_tel.ready       = haveReading;
  g_tel.presenceSeq = presenceSeq;
  g_tel.presence    = presence;
  g_tel.tempValid   = tempOk;
  g_tel.tempC       = tempOk ? lastTemp : 0.0f;
  g_tel.fsrRaw      = fsr;
  g_tel.sensorFault = sensorFault;
  if (changed) g_tel.dirty = true;
  portEXIT_CRITICAL(&g_mux);

  // — Log serial (calibração) —
  if (now - lastPrint >= 2500) {
    lastPrint = now;
#if ENABLE_TEMPERATURE
    Serial.printf("FSR=%4d | presenca=%d | temp=%.1fC%s | risco=%d | wifi=%s\n",
                  fsr, presence, isnan(lastTemp) ? 0.0f : lastTemp, sensorFault ? " (FALHA)" : "",
                  risk, WiFi.status() == WL_CONNECTED ? "ok" : "off");
    if (WiFi.status() != WL_CONNECTED) {
      Serial.printf("   -> tentando rede \"%s\" (senha com %d caracteres)\n", WIFI_SSID, (int)strlen(WIFI_PASSWORD));
    }
#else
    Serial.printf("FSR=%4d (max=%4d) | presenca=%d | wifi=%s\n",
                  fsr, fsrMaxPrint, presence, WiFi.status() == WL_CONNECTED ? "ok" : "off");
#endif
    fsrMaxPrint = 0;
  }

  delay(10);
}
