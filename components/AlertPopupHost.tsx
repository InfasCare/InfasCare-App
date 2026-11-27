// components/AlertPopupHost.tsx
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { ouvirAlertas, marcarAlertaComoLido, type Alerta, type AlertType } from '@/services/alertas';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { usePathname, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ── Ajustes rápidos ──
const AUTO_FECHAR_MS = 6000;
const URGENTES: AlertType[] = ['critico', 'temperatura'];
const SEM_POPUP: AlertType[] = [];   // ex.: ['sucesso'] para não avisar "criança detectada"

// ── Som (se o módulo não existir, o app só fica sem som) ──
let AudioMod: any = null;
try {
  AudioMod = require('expo-audio');
} catch (_) {}

const SOM_COMUM = require('../assets/sounds/alerta.wav');
const SOM_CRITICO = require('../assets/sounds/alerta-critico.wav');

const VISUAL: Record<AlertType, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  critico:      { icon: 'alert-circle',       color: '#E5484D' },
  temperatura:  { icon: 'thermometer',        color: '#F4A340' },
  bateria:      { icon: 'battery-half',       color: '#F4A340' },
  conexao:      { icon: 'wifi',               color: '#4A90E2' },
  localizacao:  { icon: 'location',           color: '#7B4DFF' },
  sucesso:      { icon: 'checkmark-circle',   color: '#27AE60' },
  informativo:  { icon: 'information-circle', color: '#7B4DFF' },
};

export default function AlertPopupHost() {
  const { user } = useAuth();
  const { settings, resolvedColorScheme } = useSettings();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const theme = Colors[resolvedColorScheme];

  const [fila, setFila] = useState<Alerta[]>([]);
  const atual = fila[0];

  const vistos = useRef<Set<string>>(new Set());
  const primeiraCarga = useRef(true);
  const players = useRef<{ comum?: any; critico?: any }>({});
  const slide = useRef(new Animated.Value(-220)).current;

  const cfg = useRef({ sons: settings.soundsEnabled, vibra: settings.vibrationEnabled, pathname });
  cfg.current = { sons: settings.soundsEnabled, vibra: settings.vibrationEnabled, pathname };

  // Cria os players de som uma vez
  useEffect(() => {
    if (!AudioMod) return;
    try {
      Promise.resolve(AudioMod.setAudioModeAsync?.({ playsInSilentMode: true })).catch(() => {});
      players.current.comum = AudioMod.createAudioPlayer(SOM_COMUM);
      players.current.critico = AudioMod.createAudioPlayer(SOM_CRITICO);
    } catch (e) {
      console.warn('Som de alerta indisponível:', e);
    }
    return () => {
      try { players.current.comum?.remove?.(); } catch (_) {}
      try { players.current.critico?.remove?.(); } catch (_) {}
      players.current = {};
    };
  }, []);

  const avisar = useCallback((alerta: Alerta) => {
    const urgente = URGENTES.includes(alerta.type);

    if (cfg.current.sons) {
      try {
        const p = urgente ? players.current.critico : players.current.comum;
        p?.seekTo?.(0);
        p?.play?.();
      } catch (_) {}
    }
    if (cfg.current.vibra) {
      Haptics.notificationAsync(
        urgente ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
    }
  }, []);

  // Escuta os alertas e detecta os NOVOS
  useEffect(() => {
    vistos.current = new Set();
    primeiraCarga.current = true;
    setFila([]);
    if (!user) return;

    const unsubscribe = ouvirAlertas(user.uid, (lista) => {
      if (primeiraCarga.current) {
        lista.forEach((a) => vistos.current.add(a.id));   // o que já existia não avisa
        primeiraCarga.current = false;
        return;
      }
      const novos = lista.filter((a) => !vistos.current.has(a.id));
      novos.forEach((a) => vistos.current.add(a.id));

      const avisaveis = novos.filter((a) => !a.read && !SEM_POPUP.includes(a.type));
      if (avisaveis.length === 0) return;

      const ordenados = [...avisaveis].reverse();
      ordenados.forEach(avisar);

      // Já está na tela de Alertas? Só toca o som, sem pop-up.
      if (cfg.current.pathname.endsWith('/alertas')) return;
      setFila((f) => [...f, ...ordenados]);
    });
    return unsubscribe;
  }, [user, avisar]);

  // Anima a entrada e fecha sozinho (exceto os urgentes)
  useEffect(() => {
    if (!atual) return;
    slide.setValue(-220);
    Animated.spring(slide, { toValue: 0, useNativeDriver: true, friction: 8 }).start();

    if (URGENTES.includes(atual.type)) return;
    const timer = setTimeout(() => fechar(), AUTO_FECHAR_MS);
    return () => clearTimeout(timer);
  }, [atual?.id]);

  function fechar() {
    Animated.timing(slide, { toValue: -220, duration: 180, useNativeDriver: true }).start(() => {
      setFila((f) => f.slice(1));
    });
  }

  function abrir() {
    if (!atual) return;
    marcarAlertaComoLido(atual.id).catch(() => {});
    router.push('/(tabs)/alertas');
    fechar();
  }

  if (!user || !atual) return null;

  const visual = VISUAL[atual.type] ?? VISUAL.informativo;
  const restantes = fila.length - 1;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.card,
          {
            top: insets.top + 8,
            backgroundColor: theme.backgroundCard,
            borderColor: visual.color,
            transform: [{ translateY: slide }],
          },
        ]}
      >
        <Pressable accessibilityRole="button" style={styles.conteudo} onPress={abrir}>
          <View style={[styles.icone, { backgroundColor: visual.color + '26' }]}>
            <Ionicons name={visual.icon} size={26} color={visual.color} />
          </View>
          <View style={styles.textos}>
            <Text style={[styles.titulo, { color: theme.text }]} numberOfLines={1}>
              {atual.title}
            </Text>
            <Text style={[styles.descricao, { color: theme.textSecondary }]} numberOfLines={2}>
              {atual.description}
            </Text>
            {restantes > 0 && (
              <Text style={[styles.mais, { color: visual.color }]}>
                +{restantes} alerta{restantes > 1 ? 's' : ''}
              </Text>
            )}
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar alerta" hitSlop={10} onPress={fechar}>
          <Ionicons name="close" size={22} color={theme.textSecondary} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  conteudo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icone: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  textos: { flex: 1 },
  titulo: { fontFamily: 'Poppins-SemiBold', fontSize: 15 },
  descricao: { fontFamily: 'Poppins-Regular', fontSize: 13, marginTop: 2 },
  mais: { fontFamily: 'Poppins-Medium', fontSize: 12, marginTop: 4 },
});