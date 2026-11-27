// "Último local do celular em que a cadeirinha foi detectada por Bluetooth".
// Fica SÓ neste aparelho (AsyncStorage). Nada é enviado aos servidores (coleta mínima).
import AsyncStorage from '@react-native-async-storage/async-storage';

export type UltimoLocal = { latitude: number; longitude: number; precisaoM: number | null; quando: number };
const chave = (id: string) => `infascare:ultimoLocalBle:${id}`;

export function ultimoLocalValido(x: unknown): x is UltimoLocal {
  const o = x as UltimoLocal;
  return !!o && Number.isFinite(o.latitude) && Number.isFinite(o.longitude) && Number.isFinite(o.quando) &&
    Math.abs(o.latitude) <= 90 && Math.abs(o.longitude) <= 180;
}

export async function lerUltimoLocal(id: string): Promise<UltimoLocal | null> {
  try {
    const raw = await AsyncStorage.getItem(chave(id));
    const v = raw ? JSON.parse(raw) : null;
    return ultimoLocalValido(v) ? v : null;
  } catch { return null; }
}
export async function salvarUltimoLocal(id: string, v: UltimoLocal) {
  try { await AsyncStorage.setItem(chave(id), JSON.stringify(v)); } catch { /* sem armazenamento: só não guarda */ }
}
export async function apagarUltimoLocal(id: string) {
  try { await AsyncStorage.removeItem(chave(id)); } catch { /* ignora */ }
}
