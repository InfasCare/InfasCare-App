// services/presenca.ts
//
// Regra ÚNICA de "estado de presença" usada por todas as telas. Fica em um módulo
// sem dependência do Firebase para poder ser testada isoladamente.

/**
 * Sem telemetria há mais que isso => dispositivo considerado offline.
 * O ESP32 envia a cada 30 s; 75 s = 2 envios perdidos. É o ÚNICO limite usado
 * em todo o app, para nenhuma tela mostrar um estado antigo como atual.
 */
export const OFFLINE_AFTER_MS = 75_000;

/**
 * Estado de presença exibido em TODAS as telas (fonte única).
 * - presente / ausente: leitura recente do ESP32
 * - offline: ESP32 sem comunicação (NÃO significa criança ausente)
 * - desconhecido: sem dado confiável (nunca enviou telemetria, campo ausente
 *   ou o app só tem dados em cache, sem confirmar com o servidor)
 */
export type EstadoPresenca = 'presente' | 'ausente' | 'offline' | 'desconhecido';

export function estadoPresenca(
  d: { lastSeenAt: number | null; presence: boolean | null } | null | undefined,
  agora: number = Date.now(),
  daCache = false,
): EstadoPresenca {
  if (!d || d.lastSeenAt == null) return 'desconhecido';
  if (agora - d.lastSeenAt >= OFFLINE_AFTER_MS) return 'offline';
  if (daCache || d.presence == null) return 'desconhecido';
  return d.presence ? 'presente' : 'ausente';
}

/**
 * Online de verdade = o ESP32 enviou telemetria recentemente.
 * Dispositivos simulados (sem lastSeenAt) mantêm o status gravado.
 */
