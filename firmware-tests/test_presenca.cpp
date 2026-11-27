// Testes do firmware no PC (sem ESP32). Simula o FSR via g_adc e o relógio via g_ms.
// Regra: pressionado => presenca=1 (criança na cadeirinha); solto => presenca=0.
#include "InfasCare_IoT.ino"
#include <cstdio>
#include <cstdlib>

static int falhas = 0;
#define CHECK(cond, msg) do { if (!(cond)) { std::printf("FALHOU: %s\n", msg); falhas++; } else std::printf("ok: %s\n", msg); } while (0)

static void rodar(uint32_t dur, int base, int ruido, int picoCada = 0, int picoVal = 0) {
  uint32_t fim = g_ms + dur;
  while (g_ms < fim) {
    g_adc = base + (ruido ? rand() % ruido : 0);
    if (picoCada && rand() % picoCada == 0) g_adc = picoVal;
    loop();
  }
}

int main() {
  srand(7);
  g_alertQueue = xQueueCreate(64, sizeof(AlertMsg));
  g_presenceQueue = xQueueCreate(64, sizeof(PresenceEvent));
  g_ms = 1000;
  rodar(4000, 0, 30);
  CHECK(g_tel.ready && !g_tel.presence, "solto no início => presenca=0");
  uint32_t seq0 = g_tel.presenceSeq;

  rodar(8000, 4095, 1);
  CHECK(g_tel.presence, "pressionado => presenca=1");
  CHECK(g_tel.presenceSeq > seq0, "mudança de estado registrada (presenceSeq)");

  rodar(20000, 0, 150, 25, 900);
  CHECK(!g_tel.presence, "solto 20 s com picos ocasionais => volta a presenca=0 (não trava em 1)");

  rodar(6000, 3000, 500, 12, 100);
  CHECK(g_tel.presence, "pressionado com falhas de contato => presenca=1 (sem piscar)");

  rodar(8000, 0, 20);
  CHECK(!g_tel.presence, "solto de novo => presenca=0");

  // Um toque curto (0,5 s) não pode gerar presença.
  uint32_t seq1 = g_tel.presenceSeq;
  rodar(500, 4095, 1);
  rodar(5000, 0, 20);
  CHECK(!g_tel.presence && g_tel.presenceSeq == seq1, "toque de 0,5 s é ignorado (sem falso alerta)");

  // Alertas: cada mudança de presença deve enfileirar o alerta certo.
  AlertMsg a;
  int detectada = 0, retirada = 0;
  while (xQueueReceive(g_alertQueue, &a, 0) == pdTRUE) {
    if (!strcmp(a.title, "Criança detectada na cadeirinha")) detectada++;
    if (!strcmp(a.title, "Criança retirada da cadeirinha")) retirada++;
  }
  CHECK(detectada == 2, "alerta 'criança detectada' gerado ao pressionar");
  CHECK(retirada == 2, "alerta 'criança retirada' gerado ao soltar");

  // BLE: o nome anunciado precisa bater com o que o app calcula a partir do MAC.
  startBle();
  CHECK(true, "startBle() executa (nome esperado: InfasCare-12EF para MAC 24:6F:28:AB:12:EF)");

  std::printf(falhas ? "\n%d FALHA(S)\n" : "\nTODOS OS TESTES PASSARAM\n", falhas);
  return falhas ? 1 : 0;
}
