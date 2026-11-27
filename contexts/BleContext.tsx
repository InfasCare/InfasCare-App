// contexts/BleContext.tsx
//
// Um ÚNICO escaneamento Bluetooth para o app inteiro (e não só na tela Localização).
// Daqui saem:
//  - o estado de proximidade usado pela tela Localização (useBle);
//  - o ALERTA DE DISTÂNCIA: se a cadeirinha estava por perto e some do Bluetooth com a
//    criança nela, cria um alerta crítico (pop-up + alarme + lista de alertas + push).
//
// Limite real: o escaneamento só roda com o app ABERTO (em primeiro plano).

import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useBleCadeirinha } from '@/hooks/useBleCadeirinha';
import { useDispositivoPrincipal } from '@/hooks/useDispositivoPrincipal';
import { criarAlerta } from '@/services/alertas';
import { BLE_SUMIU_APOS_MS, type ProximidadeBle } from '@/services/bleProximidade';

// ── Ajustes rápidos ──────────────────────────────────────────────────────────
/** Em quais situações avisar. 'nao-encontrada' = sumiu do Bluetooth (~15 s sem sinal).
 *  Para avisar também quando o sinal ficar fraco, use: ['nao-encontrada', 'longe']. */
const ALERTAR_QUANDO: ProximidadeBle[] = ['nao-encontrada'];
/** true = só avisa se houver criança na cadeirinha. Para testar sem apertar o sensor, use false. */
const EXIGIR_CRIANCA = true;
/** Se continuar longe, repete o alerta a cada tanto tempo. */
const REPETIR_MS = 5 * 60 * 1000;

type BleValor = ReturnType<typeof useBleCadeirinha> & {
  /** Texto explicando em que situação está o alerta de distância (usado no diagnóstico). */
  statusAlerta: string;
};
const BleContext = createContext<BleValor | null>(null);

export function BleProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { dispositivo } = useDispositivoPrincipal();

  const ble = useBleCadeirinha(
    dispositivo?.id ?? null,
    dispositivo?.macAddress ?? null,
    !!user && !!dispositivo,
  );

  const [statusAlerta, setStatusAlerta] = useState('Iniciando...');

  // Valores mais recentes, lidos pelo verificador periódico
  const atual = useRef({ ble, presenca: dispositivo?.presence ?? null, uid: user?.uid ?? null });
  atual.current = { ble, presenca: dispositivo?.presence ?? null, uid: user?.uid ?? null };

  const jaVista = useRef(false);       // a cadeirinha já foi ouvida nesta sessão
  const ultimoAlerta = useRef(0);      // 0 = nenhum alerta neste "episódio" de distância

  useEffect(() => {
    function definirStatus(txt: string) {
      setStatusAlerta((a) => (a === txt ? a : txt));
    }

    function verificar() {
      const { ble: b, presenca, uid } = atual.current;
      if (!uid) return definirStatus('Sem login.');
      if (b.estado !== 'ativo') return definirStatus('O Bluetooth ainda não está ativo.');

      const p = b.proximidade;
      if (p === 'muito-perto' || p === 'perto' || p === 'longe') jaVista.current = true;
      const perto = p === 'muito-perto' || p === 'perto';

      // Voltou para perto: encerra o episódio (o próximo afastamento avisa de novo)
      if (perto) ultimoAlerta.current = 0;

      const presTxt =
        presenca === true ? 'criança na cadeirinha: SIM'
        : presenca === false ? 'criança na cadeirinha: NÃO'
        : 'criança na cadeirinha: sem dado';

      if (!jaVista.current) return definirStatus(`Aguardando ouvir a cadeirinha pela 1ª vez. (${presTxt})`);
      if (EXIGIR_CRIANCA && presenca !== true) {
        return definirStatus(`NÃO ARMADO: ${presTxt}. Segure o sensor FSR até a presença aparecer no app.`);
      }
      if (perto) {
        return definirStatus(`ARMADO (${presTxt}). Dispara se o sinal sumir por ${BLE_SUMIU_APOS_MS / 1000} s.`);
      }
      if (!ALERTAR_QUANDO.includes(p)) {
        return definirStatus(`ARMADO, mas só dispara quando o sinal SUMIR (agora: ${p}).`);
      }

      const agora = Date.now();
      if (ultimoAlerta.current !== 0 && agora - ultimoAlerta.current < REPETIR_MS) {
        return definirStatus(`ALERTA ENVIADO há ${Math.round((agora - ultimoAlerta.current) / 1000)} s.`);
      }
      ultimoAlerta.current = agora;
      definirStatus('ALERTA ENVIADO agora.');

      criarAlerta(uid, {
        type: 'critico',
        title: 'Você se afastou da cadeirinha',
        description:
          presenca === true
            ? 'Há uma criança na cadeirinha e o seu celular não detecta mais a cadeirinha por Bluetooth. Verifique agora.'
            : 'O seu celular não detecta mais a cadeirinha por Bluetooth.',
      }).catch((e) => {
        ultimoAlerta.current = 0; // falhou ao gravar: tenta de novo no próximo ciclo
        definirStatus(`Falha ao gravar o alerta: ${String((e as any)?.message ?? e)}`);
      });
    }

    verificar();
    const id = setInterval(verificar, 3000);
    return () => clearInterval(id);
  }, []);

  return <BleContext.Provider value={{ ...ble, statusAlerta }}>{children}</BleContext.Provider>;
}

export function useBle(): BleValor {
  const ctx = useContext(BleContext);
  if (!ctx) throw new Error('useBle precisa estar dentro de <BleProvider>');
  return ctx;
}