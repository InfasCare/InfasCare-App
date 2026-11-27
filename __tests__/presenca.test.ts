// Cenários 1 e 3 do prompt (lado do app): presença, ausência, offline e desconhecido.
import { estadoPresenca, OFFLINE_AFTER_MS } from '@/services/presenca';

const AGORA = 1_000_000_000_000;
const visto = (msAtras: number) => AGORA - msAtras;

describe('estadoPresenca (fonte única do estado)', () => {
  test('criança presente: leitura recente com presence=true', () => {
    expect(estadoPresenca({ lastSeenAt: visto(5_000), presence: true }, AGORA)).toBe('presente');
  });

  test('criança retirada: leitura recente com presence=false => ausente', () => {
    expect(estadoPresenca({ lastSeenAt: visto(5_000), presence: false }, AGORA)).toBe('ausente');
  });

  test('ESP32 sem comunicação => offline, NUNCA presente nem ausente (mesmo com presence=true)', () => {
    expect(estadoPresenca({ lastSeenAt: visto(OFFLINE_AFTER_MS + 1), presence: true }, AGORA)).toBe('offline');
    expect(estadoPresenca({ lastSeenAt: visto(OFFLINE_AFTER_MS + 1), presence: false }, AGORA)).toBe('offline');
  });

  test('limite exato de 75 s já conta como offline', () => {
    expect(estadoPresenca({ lastSeenAt: visto(OFFLINE_AFTER_MS - 1), presence: true }, AGORA)).toBe('presente');
    expect(estadoPresenca({ lastSeenAt: visto(OFFLINE_AFTER_MS), presence: true }, AGORA)).toBe('offline');
  });

  test('nunca enviou telemetria => desconhecido', () => {
    expect(estadoPresenca({ lastSeenAt: null, presence: null }, AGORA)).toBe('desconhecido');
    expect(estadoPresenca(null, AGORA)).toBe('desconhecido');
    expect(estadoPresenca(undefined, AGORA)).toBe('desconhecido');
  });

  test('campo presence ausente => desconhecido (não inventa estado)', () => {
    expect(estadoPresenca({ lastSeenAt: visto(1_000), presence: null }, AGORA)).toBe('desconhecido');
  });

  test('dados só de cache (sem confirmação do servidor) => desconhecido', () => {
    expect(estadoPresenca({ lastSeenAt: visto(1_000), presence: true }, AGORA, true)).toBe('desconhecido');
  });

  test('o tempo passa: presente vira offline sem nova leitura (não fica preso)', () => {
    const d = { lastSeenAt: visto(0), presence: true };
    expect(estadoPresenca(d, AGORA + 10_000)).toBe('presente');
    expect(estadoPresenca(d, AGORA + OFFLINE_AFTER_MS + 1)).toBe('offline');
  });
});
