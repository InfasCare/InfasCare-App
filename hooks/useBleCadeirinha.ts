// Escaneia anúncios BLE do ESP32 e devolve proximidade + último local do celular.
// Requer dev build (react-native-ble-plx não roda no Expo Go).
//
// Também devolve `diag`: um resumo do que o Bluetooth está vendo (para a tela mostrar
// um "Diagnóstico" e dar para descobrir por que a cadeirinha não aparece).
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import {
  anuncioCorresponde, BLE_SERVICE_UUID, nomeBlePeloMac, proximidade, suavizarRssi, type ProximidadeBle,
} from '@/services/bleProximidade';
import { lerUltimoLocal, salvarUltimoLocal, type UltimoLocal } from '@/services/ultimoLocal';
import { emFila } from '@/services/permissoesFila';

export type EstadoBle =
  | 'iniciando' | 'ativo' | 'bluetooth-desligado' | 'sem-permissao' | 'indisponivel' | 'erro';

export type DiagBle = {
  /** Onde o app está rodando: o Expo Go NÃO tem Bluetooth; só o app instalado (build). */
  ambiente: string;
  /** Estado bruto do Bluetooth do celular (PoweredOn, PoweredOff, Unauthorized...). */
  adaptador: string;
  permissoes: string;
  /** Localização do sistema ligada? (no Android o escaneamento costuma exigir) */
  gpsLigado: boolean | null;
  nomeEsperado: string | null;
  totalAnuncios: number;
  vistos: { nome: string; rssi: number | null; uuid: boolean; haSeg: number }[];
};

const SALVAR_A_CADA_MS = 60_000;

const NO_EXPO_GO =
  String(Constants.executionEnvironment) === 'storeClient' || Constants.appOwnership === 'expo';
const AMBIENTE = NO_EXPO_GO ? 'Expo Go (sem Bluetooth)' : 'App instalado (build)';

async function pedirPermissoes(): Promise<{ ok: boolean; detalhe: string }> {
  if (Platform.OS !== 'android') return { ok: true, detalhe: 'iOS (automático)' };
  const P = PermissionsAndroid.PERMISSIONS;
  const api = Number(Platform.Version);
  const lista = api >= 31
    ? [P.BLUETOOTH_SCAN, P.BLUETOOTH_CONNECT, P.ACCESS_FINE_LOCATION]
    : [P.ACCESS_FINE_LOCATION];
  const r = (await PermissionsAndroid.requestMultiple(lista)) as Record<string, string>;
  const ok = (p: string) => r[p] === PermissionsAndroid.RESULTS.GRANTED;
  const detalhe = lista.map((p) => `${p.split('.').pop()}: ${ok(p) ? 'sim' : 'não'}`).join(' · ');
  const essencial = api >= 31 ? P.BLUETOOTH_SCAN : P.ACCESS_FINE_LOCATION;
  return { ok: ok(essencial), detalhe };
}

/**
 * `habilitado`: só começa a pedir permissão e escanear quando for true.
 */
export function useBleCadeirinha(dispositivoId: string | null, macAddress: string | null, habilitado = true) {
  const [estado, setEstado] = useState<EstadoBle>('iniciando');
  const [prox, setProx] = useState<ProximidadeBle>('nao-encontrada');
  const [rssi, setRssi] = useState<number | null>(null);
  const [ultimoLocal, setUltimoLocal] = useState<UltimoLocal | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [diag, setDiag] = useState<DiagBle>({
    ambiente: AMBIENTE, adaptador: '—', permissoes: '—', gpsLigado: null, nomeEsperado: nomeBlePeloMac(macAddress),
    totalAnuncios: 0, vistos: [],
  });
  const ultimo = useRef<{ rssi: number | null; quando: number } | null>(null);
  const ultimoSalvo = useRef(0);

  const reiniciar = useCallback(() => setTentativa((n) => n + 1), []);

  useEffect(() => {
    if (dispositivoId) lerUltimoLocal(dispositivoId).then(setUltimoLocal);
  }, [dispositivoId]);

  useEffect(() => {
    let vivo = true;
    let manager: import('react-native-ble-plx').BleManager | null = null;
    let sub: { remove(): void } | null = null;
    const nomeEsperado = nomeBlePeloMac(macAddress);
    ultimo.current = null;
    setEstado('iniciando');
    if (!habilitado) {
      return () => { vivo = false; };
    }
    // O Expo Go não inclui o módulo de Bluetooth: nem adianta pedir permissão ou escanear.
    if (NO_EXPO_GO) {
      setEstado('indisponivel');
      return () => { vivo = false; };
    }

    // Diagnóstico (refs: não causam re-render a cada anúncio)
    const vistos = new Map<string, { nome: string; rssi: number | null; uuid: boolean; quando: number }>();
    let total = 0;
    let adaptador = '—';
    let permissoes = '—';
    let gpsLigado: boolean | null = null;

    (async () => {
      try {
        permissoes = 'aguardando resposta do Android...';
        let perm: { ok: boolean; detalhe: string };
        try {
          perm = await emFila(pedirPermissoes);
        } catch {
          permissoes = 'sem resposta do Android (tempo esgotado)';
          if (vivo) setEstado('sem-permissao');
          return;
        }
        permissoes = perm.detalhe;
        if (!perm.ok) { if (vivo) setEstado('sem-permissao'); return; }
        let ble: typeof import('react-native-ble-plx');
        try { ble = require('react-native-ble-plx'); } catch { if (vivo) setEstado('indisponivel'); return; }
        manager = new ble.BleManager();

        sub = manager.onStateChange((s) => {
          if (!vivo || !manager) return;
          adaptador = String(s);
          if (s === ble.State.PoweredOff) { setEstado('bluetooth-desligado'); manager.stopDeviceScan(); }
          else if (s === ble.State.Unauthorized) { setEstado('sem-permissao'); }
          else if (s === ble.State.Unsupported) { setEstado('indisponivel'); }
          else if (s === ble.State.PoweredOn) {
            setEstado('ativo');
            // Sem filtro de UUID no scan: assim o diagnóstico enxerga tudo e a escolha é feita aqui.
            manager.startDeviceScan(null, { allowDuplicates: true }, (erro, dev) => {
              if (!vivo) return;
              if (erro) { setEstado('erro'); return; }
              if (!dev) return;
              total += 1;

              const nome = dev.localName ?? dev.name ?? null;
              const temUuid = (dev.serviceUUIDs ?? []).some((u) => u.toLowerCase() === BLE_SERVICE_UUID);
              const agora = Date.now();

              if (nome?.startsWith('InfasCare-') || temUuid) {
                vistos.set(dev.id, { nome: nome ?? '(sem nome)', rssi: dev.rssi ?? null, uuid: temUuid, quando: agora });
              }

              // É a nossa cadeirinha? Com nome: precisa bater. Sem nome: vale o UUID do serviço.
              const nosso = nome ? anuncioCorresponde(nome, nomeEsperado) : temUuid;
              if (!nosso) return;

              const suave = suavizarRssi(ultimo.current?.rssi ?? null, dev.rssi ?? -100);
              ultimo.current = { rssi: suave, quando: agora };
              setRssi(suave);
              // guarda o local do celular (no aparelho) no máximo 1x por minuto
              if (dispositivoId && agora - ultimoSalvo.current > SALVAR_A_CADA_MS) {
                ultimoSalvo.current = agora;
                Location.getForegroundPermissionsAsync().then(async (p) => {
                  if (p.status !== 'granted') return;
                  const pos = await Location.getLastKnownPositionAsync();
                  if (!pos || !vivo) return;
                  const v = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, precisaoM: pos.coords.accuracy ?? null, quando: agora };
                  await salvarUltimoLocal(dispositivoId, v);
                  if (vivo) setUltimoLocal(v);
                }).catch(() => {});
              }
            });
          }
        }, true);
      } catch {
        if (vivo) setEstado('erro');
      }
    })();

    const tick = setInterval(() => {
      if (!vivo) return;
      setProx(proximidade(ultimo.current));
      Location.hasServicesEnabledAsync().then((g) => { gpsLigado = g; }).catch(() => {});
      const agora = Date.now();
      setDiag({
        ambiente: AMBIENTE, adaptador, permissoes, gpsLigado, nomeEsperado, totalAnuncios: total,
        vistos: [...vistos.values()]
          .filter((v) => agora - v.quando < 60_000)
          .sort((a, b) => b.quando - a.quando)
          .slice(0, 6)
          .map((v) => ({ nome: v.nome, rssi: v.rssi, uuid: v.uuid, haSeg: Math.round((agora - v.quando) / 1000) })),
      });
    }, 2000);
    return () => {
      vivo = false;
      clearInterval(tick);
      try { manager?.stopDeviceScan(); sub?.remove(); manager?.destroy(); } catch { /* ignora */ }
    };
  }, [dispositivoId, macAddress, tentativa, habilitado]);

  return {
    estado,
    proximidade: estado === 'ativo' ? prox : 'desconhecida' as ProximidadeBle,
    rssi, ultimoLocal, reiniciar, diag,
  };
}