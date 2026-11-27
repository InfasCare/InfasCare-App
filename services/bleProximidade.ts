// Lógica PURA da proximidade por Bluetooth LE (testável sem hardware).
// O ESP32 só anuncia "InfasCare-XXXX"; o app mede a força do sinal (RSSI).
// RSSI é uma ESTIMATIVA: paredes, corpo e antena mudam o valor. Nunca é distância exata.

export const BLE_SERVICE_UUID = '6e1f0001-7a4c-4b8e-9f3a-1a2b5c4e0001';
/** Sem ouvir o anúncio por este tempo => "não encontrada". */
export const BLE_SUMIU_APOS_MS = 15_000;

export type ProximidadeBle = 'muito-perto' | 'perto' | 'longe' | 'nao-encontrada' | 'desconhecida';

/** Mesmo cálculo do firmware: "InfasCare-" + últimos 2 bytes do MAC Wi-Fi. */
export function nomeBlePeloMac(mac?: string | null): string | null {
  if (!mac) return null;
  const hex = mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
  if (hex.length !== 12) return null;
  return `InfasCare-${hex.slice(8)}`;
}

export function classificarRssi(rssi: number | null | undefined): ProximidadeBle {
  if (rssi == null || !Number.isFinite(rssi)) return 'desconhecida';
  if (rssi >= -60) return 'muito-perto';
  if (rssi >= -78) return 'perto';
  return 'longe';
}

/** Resultado final: usa o último anúncio ouvido e o relógio. */
export function proximidade(
  ultimo: { rssi: number | null; quando: number } | null,
  agora: number = Date.now(),
): ProximidadeBle {
  if (!ultimo) return 'nao-encontrada';
  if (agora - ultimo.quando > BLE_SUMIU_APOS_MS) return 'nao-encontrada';
  return classificarRssi(ultimo.rssi);
}

/** Suaviza o RSSI (média móvel exponencial) para o texto não "pular". */
export function suavizarRssi(anterior: number | null, novo: number, alfa = 0.35): number {
  return anterior == null ? novo : Math.round(anterior + alfa * (novo - anterior));
}

/** Aceita o anúncio? Se o nome esperado é conhecido, precisa bater; senão, qualquer InfasCare-*. */
export function anuncioCorresponde(nomeAnunciado: string | null | undefined, nomeEsperado: string | null): boolean {
  if (!nomeAnunciado || !nomeAnunciado.startsWith('InfasCare-')) return false;
  return nomeEsperado == null || nomeAnunciado === nomeEsperado;
}
