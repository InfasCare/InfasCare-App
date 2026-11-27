import { anuncioCorresponde, BLE_SUMIU_APOS_MS, classificarRssi, nomeBlePeloMac, proximidade, suavizarRssi } from '@/services/bleProximidade';
import { ultimoLocalValido } from '@/services/ultimoLocal';

describe('nome BLE (igual ao firmware)', () => {
  test('últimos 2 bytes do MAC, maiúsculo', () => {
    expect(nomeBlePeloMac('24:6f:28:ab:12:ef')).toBe('InfasCare-12EF');
    expect(nomeBlePeloMac('246F28AB12EF')).toBe('InfasCare-12EF');
  });
  test('MAC inválido/ausente => null', () => {
    expect(nomeBlePeloMac('')).toBeNull();
    expect(nomeBlePeloMac(null)).toBeNull();
    expect(nomeBlePeloMac('AA:BB')).toBeNull();
  });
});

describe('proximidade', () => {
  test.each([[-40, 'muito-perto'], [-60, 'muito-perto'], [-61, 'perto'], [-78, 'perto'], [-79, 'longe'], [-95, 'longe']])('RSSI %d => %s', (r, e) => {
    expect(classificarRssi(r)).toBe(e);
  });
  test('RSSI ausente => desconhecida', () => { expect(classificarRssi(null)).toBe('desconhecida'); expect(classificarRssi(NaN)).toBe('desconhecida'); });
  test('sem anúncio ou anúncio antigo => nao-encontrada (nunca "perto")', () => {
    const t = 1_000_000;
    expect(proximidade(null, t)).toBe('nao-encontrada');
    expect(proximidade({ rssi: -40, quando: t - BLE_SUMIU_APOS_MS - 1 }, t)).toBe('nao-encontrada');
    expect(proximidade({ rssi: -40, quando: t - 1000 }, t)).toBe('muito-perto');
  });
  test('suavização anda na direção do novo valor', () => {
    expect(suavizarRssi(null, -70)).toBe(-70);
    const v = suavizarRssi(-50, -80);
    expect(v).toBeLessThan(-50); expect(v).toBeGreaterThan(-80);
  });
});

describe('anuncioCorresponde', () => {
  test('exige prefixo InfasCare- e, se conhecido, o nome exato', () => {
    expect(anuncioCorresponde('InfasCare-12EF', 'InfasCare-12EF')).toBe(true);
    expect(anuncioCorresponde('InfasCare-0000', 'InfasCare-12EF')).toBe(false);
    expect(anuncioCorresponde('InfasCare-0000', null)).toBe(true);
    expect(anuncioCorresponde('Fone', null)).toBe(false);
    expect(anuncioCorresponde(null, null)).toBe(false);
  });
});

describe('ultimoLocalValido', () => {
  test('rejeita coordenadas impossíveis', () => {
    expect(ultimoLocalValido({ latitude: -23.5, longitude: -46.6, precisaoM: 10, quando: 1 })).toBe(true);
    expect(ultimoLocalValido({ latitude: 99, longitude: 0, precisaoM: null, quando: 1 })).toBe(false);
    expect(ultimoLocalValido(null)).toBe(false);
  });
});
