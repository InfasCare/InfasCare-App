// app/(settings)/localizacao-cadeirinha.tsx
//
// Localização REAL, com a origem de cada dado explícita:
//  - Cadeirinha: o ESP32 do InfasCare NÃO tem GPS. Por Bluetooth LE o app só sabe se ela está
//    PERTO do celular (força do sinal = estimativa) e guarda, no aparelho, o último local DO
//    CELULAR em que ela foi detectada. Nenhuma coordenada da cadeirinha é inventada.
//  - Celular: posição obtida pelo próprio celular (expo-location), mostrada como
//    "localização do celular", nunca como se fosse a da cadeirinha.
// Nada é gravado no servidor (coleta mínima): a posição existe só nesta tela.

import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapaOSM from '@/components/MapaOSM';
import { useTheme } from '@/hooks/use-theme-color';
import { useBle } from '@/contexts/BleContext';
import { useAuth } from '@/contexts/AuthContext';
import { criarAlerta } from '@/services/alertas';
import { emFila } from '@/services/permissoesFila';
import { useDispositivoPrincipal } from '@/hooks/useDispositivoPrincipal';
import type { ProximidadeBle } from '@/services/bleProximidade';

type PosicaoCelular = {
  latitude: number;
  longitude: number;
  precisaoM: number | null;
  quando: number;
};

type Estado =
  | { tipo: 'inicial' }
  | { tipo: 'carregando' }
  | { tipo: 'ok'; posicao: PosicaoCelular }
  | { tipo: 'permissao-negada'; podePerguntar: boolean }
  | { tipo: 'servico-desligado' }
  | { tipo: 'sem-sinal' };

const TEXTO_PROX: Record<ProximidadeBle, { titulo: string; icone: keyof typeof Ionicons.glyphMap }> = {
  'muito-perto': { titulo: 'Muito perto do celular', icone: 'bluetooth' },
  perto: { titulo: 'Perto do celular', icone: 'bluetooth' },
  longe: { titulo: 'Longe do celular', icone: 'bluetooth-outline' },
  'nao-encontrada': { titulo: 'Cadeirinha não encontrada por Bluetooth', icone: 'bluetooth-outline' },
  desconhecida: { titulo: 'Proximidade indisponível', icone: 'bluetooth-outline' },
};

const AVISO_BLE: Record<string, string> = {
  'bluetooth-desligado': 'O Bluetooth do celular está desligado. Ligue-o para detectar a cadeirinha.',
  'sem-permissao': 'Sem permissão de Bluetooth. Autorize nos ajustes do aparelho para detectar a cadeirinha.',
  indisponivel: 'Bluetooth indisponível nesta versão do app (use o app instalado, não o Expo Go) ou neste aparelho.',
  erro: 'Não foi possível escanear o Bluetooth agora. Tente de novo.',
};

function formatarHora(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function LocalizacaoCadeirinha() {
  const theme = useTheme();
  const { dispositivo } = useDispositivoPrincipal();
  const [estado, setEstado] = useState<Estado>({ tipo: 'inicial' });
  const ble = useBle();   // escaneamento único, compartilhado pelo app (ver contexts/BleContext.tsx)
  const { user: usuarioLogado } = useAuth();
  const textoProx = TEXTO_PROX[ble.proximidade];

  const obterPosicao = useCallback(async () => {
    setEstado({ tipo: 'carregando' });
    try {
      let perm = await Location.getForegroundPermissionsAsync();
      if (perm.status !== 'granted') perm = await emFila(() => Location.requestForegroundPermissionsAsync());
      if (perm.status !== 'granted') {
        setEstado({ tipo: 'permissao-negada', podePerguntar: perm.canAskAgain });
        return;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        setEstado({ tipo: 'servico-desligado' });
        return;
      }
      // Sem timeout o GPS pode ficar rodando para sempre em ambiente fechado: espera até 12 s
      // e, se não vier posição, usa a última posição conhecida do aparelho.
      const p =
        (await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 12000)),
        ])) ?? (await Location.getLastKnownPositionAsync());
      if (!p) {
        setEstado({ tipo: 'sem-sinal' });
        return;
      }
      setEstado({
        tipo: 'ok',
        posicao: {
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          precisaoM: p.coords.accuracy ?? null,
          quando: p.timestamp,
        },
      });
    } catch (error) {
      console.warn('Falha ao obter localização do celular:', error);
      setEstado({ tipo: 'sem-sinal' });
    }
  }, []);

  useEffect(() => {
    obterPosicao();
  }, [obterPosicao]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  const posicao = estado.tipo === 'ok' ? estado.posicao : null;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundSoft }]}
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={voltar}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={[styles.backButton, { backgroundColor: theme.backgroundCard }]}
        >
          <Ionicons name="chevron-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text }]}>Localização</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Cada informação mostra de onde ela vem.
          </Text>
        </View>
      </View>

      {/* ── Cadeirinha ── */}
      <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
        <View style={styles.cardHead}>
          <Ionicons name="hardware-chip-outline" size={20} color="#7B4DFF" />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Cadeirinha (ESP32)</Text>
        </View>
        <View style={styles.cardHead}>
          <Ionicons name={textoProx.icone} size={20} color="#7B4DFF" />
          <Text style={[styles.big, { color: theme.text, marginTop: 0 }]}>{textoProx.titulo}</Text>
        </View>
        {ble.estado === 'ativo' && ble.rssi != null && ble.proximidade !== 'nao-encontrada' && (
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            Sinal Bluetooth: {ble.rssi} dBm (estimativa; paredes e o corpo alteram o valor)
          </Text>
        )}
        {AVISO_BLE[ble.estado] && (
          <>
            <Text style={[styles.body, { color: theme.textSecondary }]}>{AVISO_BLE[ble.estado]}</Text>
            {ble.estado !== 'indisponivel' && (
              <TouchableOpacity accessibilityRole="button" onPress={ble.reiniciar} style={styles.linkBtn}>
                <Text style={styles.linkText}>Tentar de novo</Text>
              </TouchableOpacity>
            )}
          </>
        )}
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          A cadeirinha não tem GPS: o Bluetooth só mostra se ela está perto deste celular. O mapa
          abaixo é o último lugar em que o celular estava quando a detectou.
        </Text>
        {dispositivo?.lastSeenAt != null && (
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            Última comunicação Wi-Fi com a cadeirinha: {formatarHora(dispositivo.lastSeenAt)}
          </Text>
        )}
      </View>

      {/* ── Diagnóstico do Bluetooth ── */}
      <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
        <View style={styles.cardHead}>
          <Ionicons name="bug-outline" size={20} color="#7B4DFF" />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Diagnóstico do Bluetooth</Text>
        </View>
        <Text style={[styles.meta, { color: theme.textMuted }]}>Rodando em: {ble.diag.ambiente}</Text>
        <Text style={[styles.meta, { color: theme.textMuted }]}>Estado do app: {ble.estado}</Text>
        <Text style={[styles.meta, { color: theme.textMuted }]}>Bluetooth do celular: {ble.diag.adaptador}</Text>
        <Text style={[styles.meta, { color: theme.textMuted }]}>Permissões: {ble.diag.permissoes}</Text>
        <Text style={[styles.meta, { color: theme.textMuted }]}>
          Localização do sistema: {ble.diag.gpsLigado == null ? '...' : ble.diag.gpsLigado ? 'ligada' : 'DESLIGADA'}
        </Text>
        <Text style={[styles.meta, { color: theme.textMuted }]}>
          Nome procurado: {ble.diag.nomeEsperado ?? 'qualquer InfasCare-*'}
        </Text>
        <Text style={[styles.meta, { color: theme.textMuted }]}>
          Anúncios Bluetooth recebidos: {ble.diag.totalAnuncios}
        </Text>
        <Text style={[styles.meta, { color: theme.text }]}>Alerta de distância: {ble.statusAlerta}</Text>
        {ble.diag.vistos.map((v, i) => (
          <Text key={i} style={[styles.meta, { color: theme.text }]}>
            ✔ {v.nome} · {v.rssi ?? '?'} dBm · há {v.haSeg}s{v.uuid ? ' · UUID ok' : ''}
          </Text>
        ))}
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          {ble.estado === 'indisponivel' && ble.diag.ambiente.startsWith('Expo Go')
            ? 'Você está no Expo Go, que não tem Bluetooth. Instale o app InfasCare gerado pelo build de desenvolvimento (Android) para testar esta parte.'
            : ble.estado !== 'ativo'
            ? 'O escaneamento ainda não está ativo: veja o estado e as permissões acima.'
            : ble.diag.totalAnuncios === 0
              ? 'Nenhum aparelho Bluetooth foi ouvido. Ligue a localização do sistema e confirme que as permissões acima estão "sim".'
              : ble.diag.vistos.length === 0
                ? 'O celular ouve outros aparelhos, mas não o ESP32. Confirme que ele está ligado e procure "InfasCare-XXXX" no app nRF Connect.'
                : 'O ESP32 está sendo ouvido.'}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.85}
          onPress={() => {
            if (!usuarioLogado) return;
            criarAlerta(usuarioLogado.uid, {
              type: 'critico',
              title: 'Teste de alerta',
              description: 'Se você viu e ouviu isto, o pop-up e o som dos alertas estão funcionando.',
            }).catch(() => {});
          }}
          style={{ marginTop: 10, height: 42, borderRadius: 12, borderWidth: 1, borderColor: '#E5484D', alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: '#E5484D', fontFamily: 'Poppins-SemiBold', fontSize: 12.5 }}>Testar o pop-up de alerta agora</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.85}
            onPress={ble.reiniciar}
            style={{ flex: 1, height: 42, borderRadius: 12, borderWidth: 1, borderColor: '#7B4DFF', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#7B4DFF', fontFamily: 'Poppins-SemiBold', fontSize: 12.5 }}>Tentar de novo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.85}
            onPress={() => Linking.openSettings()}
            style={{ flex: 1, height: 42, borderRadius: 12, backgroundColor: '#7B4DFF', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#FFFFFF', fontFamily: 'Poppins-SemiBold', fontSize: 12.5 }}>Abrir configurações</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Último local detectado ── */}
      <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
        <View style={styles.cardHead}>
          <Ionicons name="location-outline" size={20} color="#7B4DFF" />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Último local em que foi detectada</Text>
        </View>
        {ble.ultimoLocal ? (
          <>
            <Text style={[styles.tag, { color: '#7B4DFF', backgroundColor: theme.accentSoft }]}>
              Local do celular quando detectou a cadeirinha por Bluetooth
            </Text>
            <View style={styles.mapBox}>
              <MapaOSM
                latitude={ble.ultimoLocal.latitude}
                longitude={ble.ultimoLocal.longitude}
                precisaoM={ble.ultimoLocal.precisaoM}
                titulo="Último local detectado"
              />
            </View>
            <Text style={[styles.meta, { color: theme.textMuted }]}>
              Detectada às {formatarHora(ble.ultimoLocal.quando)}
              {ble.ultimoLocal.precisaoM != null ? ` · precisão ± ${Math.round(ble.ultimoLocal.precisaoM)} m` : ''}.
              Guardado só neste aparelho.
            </Text>
          </>
        ) : (
          <Text style={[styles.body, { color: theme.textSecondary }]}>
            Ainda não há um local: a cadeirinha ainda não foi detectada por Bluetooth com a
            permissão de localização ativa neste celular.
          </Text>
        )}
      </View>

      {/* ── Celular ── */}
      <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
        <View style={styles.cardHead}>
          <Ionicons name="phone-portrait-outline" size={20} color="#7B4DFF" />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Seu celular</Text>
        </View>
        <Text style={[styles.tag, { color: '#7B4DFF', backgroundColor: theme.accentSoft }]}>
          Esta é a localização do celular, não da cadeirinha
        </Text>

        {estado.tipo === 'carregando' && <ActivityIndicator style={{ marginVertical: 20 }} />}

        {posicao && (
          <>
            <View style={styles.mapBox}>
              <MapaOSM
                latitude={posicao.latitude}
                longitude={posicao.longitude}
                precisaoM={posicao.precisaoM}
                titulo="Seu celular"
              />
            </View>
            <Text style={[styles.body, { color: theme.text }]}>
              Latitude {posicao.latitude.toFixed(5)} · Longitude {posicao.longitude.toFixed(5)}
            </Text>
            <Text style={[styles.meta, { color: theme.textMuted }]}>
              Precisão: {posicao.precisaoM != null ? `± ${Math.round(posicao.precisaoM)} m` : 'não informada'} ·
              Atualizado às {formatarHora(posicao.quando)}
            </Text>
          </>
        )}

        {estado.tipo === 'permissao-negada' && (
          <>
            <Text style={[styles.body, { color: theme.textSecondary }]}>
              A permissão de localização foi negada. Sem ela não dá para mostrar a posição do celular.
            </Text>
            {!estado.podePerguntar && (
              <TouchableOpacity accessibilityRole="button" onPress={() => Linking.openSettings()} style={styles.linkBtn}>
                <Text style={styles.linkText}>Abrir ajustes do aparelho</Text>
              </TouchableOpacity>
            )}
          </>
        )}
        {estado.tipo === 'servico-desligado' && (
          <Text style={[styles.body, { color: theme.textSecondary }]}>
            O serviço de localização do aparelho está desligado. Ative o GPS e tente de novo.
          </Text>
        )}
        {estado.tipo === 'sem-sinal' && (
          <Text style={[styles.body, { color: theme.textSecondary }]}>
            Não foi possível obter uma posição agora (sem sinal de GPS). Tente em local aberto.
          </Text>
        )}

        <TouchableOpacity
          onPress={obterPosicao}
          disabled={estado.tipo === 'carregando'}
          accessibilityRole="button"
          style={[styles.button, { opacity: estado.tipo === 'carregando' ? 0.6 : 1 }]}
        >
          <Ionicons name="refresh" size={18} color="#fff" />
          <Text style={styles.buttonText}>Atualizar posição do celular</Text>
        </TouchableOpacity>
        <Text style={[styles.meta, { color: theme.textMuted }]}>
          A posição fica só nesta tela: não é enviada nem guardada nos nossos servidores.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 58 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  backButton: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontFamily: 'Poppins-SemiBold' },
  subtitle: { fontSize: 13, fontFamily: 'Poppins-Regular' },
  card: { borderRadius: 20, padding: 18, marginBottom: 16, gap: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontFamily: 'Poppins-SemiBold' },
  big: { fontSize: 18, fontFamily: 'Poppins-SemiBold', marginTop: 4 },
  body: { fontSize: 14, fontFamily: 'Poppins-Regular', lineHeight: 21 },
  meta: { fontSize: 12, fontFamily: 'Poppins-Regular', lineHeight: 18 },
  tag: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontFamily: 'Poppins-Medium',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  mapBox: { height: 180, borderRadius: 16, overflow: 'hidden', marginVertical: 8 },
  button: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#7B4DFF',
    borderRadius: 16,
    paddingVertical: 14,
    minHeight: 48,
  },
  buttonText: { color: '#fff', fontSize: 14, fontFamily: 'Poppins-SemiBold' },
  linkBtn: { paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
  linkText: { color: '#7B4DFF', fontSize: 14, fontFamily: 'Poppins-SemiBold' },
});