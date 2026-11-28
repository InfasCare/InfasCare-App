import { useColorScheme } from '@/hooks/use-color-scheme';
import { Brand, Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/contexts/I18nContext';
import { AiAnalysisCard } from '@/components/AiAnalysisCard';
import { useDispositivoPrincipal } from '@/hooks/useDispositivoPrincipal';
import { ouvirAlertas, type Alerta } from '@/services/alertas';
import { ouvirEventosPresenca, type EventoPresenca } from '@/services/eventos';
import {
  AlertTriangle,
  BatteryMedium,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  ShieldCheck,
  Thermometer,
  TrendingUp,
  UserCheck,
  UserMinus,
  Wifi,
  X
} from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');
const CHART_HEIGHT = 190;
const BAR_WIDTH = 22;

type Period = '7d' | '15d' | '30d';
type EventType = 'critico' | 'temperatura' | 'viagem' | 'bateria' | 'conexao' | 'seguro' | 'presenca' | 'ausencia';

interface HistoryEvent {
  id: string;
  type: EventType;
  title: string;
  description: string;
  time: string;
  date: string;
}

const periods: { key: Period; label: string }[] = [
  { key: '7d', label: '7 dias' },
  { key: '15d', label: '15 dias' },
  { key: '30d', label: '30 dias' },
];

const PERIOD_DAYS: Record<Period, number> = { '7d': 7, '15d': 15, '30d': 30 };

const eventConfig: Record<EventType, { color: string; bg: string; icon: any }> = {
  critico: { color: '#E6485E', bg: '#FFF1F3', icon: AlertTriangle },
  temperatura: { color: '#FF8A34', bg: '#FFF6ED', icon: Thermometer },
  viagem: { color: '#3B82F6', bg: '#EEF5FF', icon: MapPin },
  bateria: { color: '#6A5AE0', bg: '#F0EEFF', icon: BatteryMedium },
  conexao: { color: '#38A169', bg: '#ECFFF4', icon: Wifi },
  seguro: { color: '#45B46B', bg: '#F0FFF5', icon: ShieldCheck },
  presenca: { color: '#45B46B', bg: '#F0FFF5', icon: UserCheck },
  ausencia: { color: '#6A5AE0', bg: '#F0EEFF', icon: UserMinus },
};

function FadeInUp({
  delay = 0,
  children,
  style,
}: {
  delay?: number;
  children: React.ReactNode;
  style?: any;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 560,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [22, 0] });

  return (
    <Animated.View style={[{ opacity: anim, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const progress = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const listener = progress.addListener(({ value: current }) => {
      setDisplay(Math.round(current));
    });

    Animated.timing(progress, {
      toValue: value,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    return () => progress.removeListener(listener);
  }, [value]);

  return <Text>{display}{suffix}</Text>;
}

function MetricCard({
  icon,
  label,
  value,
  suffix,
  color,
  C,
  delay,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix?: string;
  color: string;
  C: typeof Colors.light;
  delay: number;
}) {
  const shadow = Platform.select({
    ios: {
      shadowColor: '#2B1E63',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
    },
    android: { elevation: 2 },
  });

  return (
    <FadeInUp delay={delay} style={styles.metricFlex}>
      <View style={[styles.metricCard, { backgroundColor: C.backgroundCard, borderColor: C.border }, shadow]}>
        <View style={[styles.metricIcon, { backgroundColor: color + '18' }]}>
          {icon}
        </View>
        <Text style={[styles.metricValue, { color: C.text }]}>
          <AnimatedCounter value={value} suffix={suffix} />
        </Text>
        <Text style={[styles.metricLabel, { color: C.textSecondary }]}>{label}</Text>
      </View>
    </FadeInUp>
  );
}

function EventCard({
  item,
  C,
  isDark,
  delay,
}: {
  item: HistoryEvent;
  C: typeof Colors.light;
  isDark: boolean;
  delay: number;
}) {
  const cfg = eventConfig[item.type];
  const Icon = cfg.icon;
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.97, speed: 45, useNativeDriver: true }).start();

  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, speed: 45, useNativeDriver: true }).start();

  return (
    <FadeInUp delay={delay}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.9}
          onPressIn={pressIn}
          onPressOut={pressOut}
          style={[
            styles.eventCard,
            {
              backgroundColor: C.backgroundCard,
              borderColor: C.border,
            },
          ]}
        >
          <View style={[styles.eventIconWrap, { backgroundColor: isDark ? cfg.color + '22' : cfg.bg }]}>
            <Icon size={20} color={cfg.color} strokeWidth={2.2} />
          </View>

          <View style={styles.eventText}>
            <Text style={[styles.eventTitle, { color: C.text }]}>{item.title}</Text>
            {!!item.description && <Text style={[styles.eventDescription, { color: C.textSecondary }]}>{item.description}</Text>}
          </View>

          <View style={styles.eventTimeWrap}>
            <Text style={[styles.eventTime, { color: C.textMuted }]}>{item.time}</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </FadeInUp>
  );
}

// ───────────────────────── Helpers de data / textos ─────────────────────────
const pad2 = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseDayKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const getLocale = (language: string) =>
  language === 'en' ? 'en-US' : language === 'es' ? 'es-ES' : 'pt-BR';

type LocalTxt = {
  calendar: string; clear: string; close: string;
  total: string; presences: string; absences: string;
  perDay: string; lastDays: (n: number) => string; selectedDay: string;
};
const TXT: Record<string, LocalTxt> = {
  pt: { calendar: 'Calendário', clear: 'Limpar filtro', close: 'Fechar', total: 'Eventos', presences: 'Presenças', absences: 'Ausências', perDay: 'Eventos por dia', lastDays: (n) => `Últimos ${n} dias`, selectedDay: 'Dia selecionado' },
  en: { calendar: 'Calendar', clear: 'Clear filter', close: 'Close', total: 'Events', presences: 'Presences', absences: 'Absences', perDay: 'Events per day', lastDays: (n) => `Last ${n} days`, selectedDay: 'Selected day' },
  es: { calendar: 'Calendario', clear: 'Quitar filtro', close: 'Cerrar', total: 'Eventos', presences: 'Presencias', absences: 'Ausencias', perDay: 'Eventos por día', lastDays: (n) => `Últimos ${n} días`, selectedDay: 'Día seleccionado' },
};

// ───────────────────────── Gráfico de eventos por dia ─────────────────────────
function PeriodChart({
  days,
  selected,
  title,
  badge,
  C,
}: {
  days: { key: string; day: number; count: number }[];
  selected: string | null;
  title: string;
  badge: string;
  C: typeof Colors.light;
}) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const step = days.length <= 7 ? 1 : days.length <= 15 ? 2 : 5;
  const BAR_AREA = 110;

  return (
    <View style={[styles.chartCard, { backgroundColor: C.backgroundCard, borderColor: C.border }]}>
      <View style={styles.chartHeader}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{title}</Text>
        <View style={[styles.chartBadge, { backgroundColor: Brand.purple + '18' }]}>
          <TrendingUp size={14} color={Brand.purple} />
          <Text style={styles.chartBadgeText}>{badge}</Text>
        </View>
      </View>

      <View style={styles.miniChart}>
        {days.map((d, i) => {
          const h = d.count === 0 ? 4 : Math.max(8, (d.count / max) * BAR_AREA);
          const showLabel = i % step === 0 || i === days.length - 1;
          return (
            <View key={d.key} style={styles.miniCol}>
              <View style={{ height: BAR_AREA, justifyContent: 'flex-end', width: '100%', alignItems: 'center' }}>
                <View
                  style={{
                    width: '70%',
                    maxWidth: 22,
                    height: h,
                    borderRadius: 6,
                    backgroundColor: d.count === 0 ? C.border : Brand.purple,
                    opacity: selected && selected !== d.key ? 0.35 : 1,
                  }}
                />
              </View>
              <Text style={[styles.miniLabel, { color: C.textMuted, opacity: showLabel ? 1 : 0 }]} numberOfLines={1}>
                {d.day}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ───────────────────────── Calendário (modal) ─────────────────────────
function CalendarModal({
  visible,
  onClose,
  onSelect,
  selected,
  counts,
  C,
  locale,
  txt,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (key: string | null) => void;
  selected: string | null;
  counts: Record<string, number>;
  C: typeof Colors.light;
  locale: string;
  txt: LocalTxt;
}) {
  const [month, setMonth] = useState(() => new Date());

  useEffect(() => {
    if (visible) setMonth(selected ? parseDayKey(selected) : new Date());
  }, [visible]);

  const today = new Date();
  const todayKey = dayKey(today);
  const year = month.getFullYear();
  const m = month.getMonth();
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const lead = new Date(year, m, 1).getDay(); // 0 = domingo

  const cells: (number | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2023, 0, 1 + i).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '').slice(0, 3),
  );

  const title = month.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const titleCap = title.charAt(0).toUpperCase() + title.slice(1);
  const isCurrentMonth = year === today.getFullYear() && m === today.getMonth();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable accessibilityRole="button" style={styles.calOverlay} onPress={onClose}>
        <Pressable
          accessibilityRole="button"
          style={[styles.calCard, { backgroundColor: C.backgroundCard, borderColor: C.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.calHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Mês anterior"
              hitSlop={10}
              onPress={() => setMonth(new Date(year, m - 1, 1))}
            >
              <ChevronLeft size={24} color={Brand.purple} />
            </TouchableOpacity>
            <Text style={[styles.calTitle, { color: C.text }]}>{titleCap}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Próximo mês"
              hitSlop={10}
              disabled={isCurrentMonth}
              onPress={() => setMonth(new Date(year, m + 1, 1))}
            >
              <ChevronRight size={24} color={isCurrentMonth ? C.border : Brand.purple} />
            </TouchableOpacity>
          </View>

          <View style={styles.calRow}>
            {weekdays.map((w, i) => (
              <Text key={i} style={[styles.calWeekday, { color: C.textMuted }]}>{w}</Text>
            ))}
          </View>

          <View style={styles.calGrid}>
            {cells.map((day, i) => {
              if (day == null) return <View key={i} style={styles.calCell} />;
              const key = `${year}-${pad2(m + 1)}-${pad2(day)}`;
              const isFuture = new Date(year, m, day) > today && key !== todayKey;
              const isSel = selected === key;
              const has = (counts[key] ?? 0) > 0;
              return (
                <TouchableOpacity
                  key={i}
                  accessibilityRole="button"
                  disabled={isFuture}
                  activeOpacity={0.8}
                  style={styles.calCell}
                  onPress={() => { onSelect(isSel ? null : key); onClose(); }}
                >
                  <View
                    style={[
                      styles.calDay,
                      isSel && { backgroundColor: Brand.purple },
                      !isSel && key === todayKey && { borderWidth: 1.5, borderColor: Brand.purple },
                    ]}
                  >
                    <Text
                      style={[
                        styles.calDayText,
                        { color: isSel ? '#FFFFFF' : isFuture ? C.border : C.text },
                      ]}
                    >
                      {day}
                    </Text>
                    {has && (
                      <View style={[styles.calDot, { backgroundColor: isSel ? '#FFFFFF' : Brand.purple }]} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.calActions}>
            {selected && (
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.calBtn, { borderColor: C.border }]}
                onPress={() => { onSelect(null); onClose(); }}
              >
                <Text style={[styles.calBtnText, { color: C.text }]}>{txt.clear}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              style={[styles.calBtn, { backgroundColor: Brand.purple, borderColor: Brand.purple }]}
              onPress={onClose}
            >
              <Text style={[styles.calBtnText, { color: '#FFFFFF' }]}>{txt.close}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function HistoricoScreen() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { dispositivo } = useDispositivoPrincipal();
  const scheme = useColorScheme() ?? 'light';
  const C = Colors[scheme];
  const isDark = scheme === 'dark';
  const [period, setPeriod] = useState<Period>('7d');
  const [eventos, setEventos] = useState<EventoPresenca[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);   // 'AAAA-MM-DD'
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'presenca' | 'ausencia'>('todos');
  const [filterOpen, setFilterOpen] = useState(false);
  const locale = getLocale(language);
  const txt = TXT[language] ?? TXT.pt;

  // Eventos reais gravados pelo ESP32 (presença/ausência), em tempo real
  useEffect(() => {
    if (!user) { setEventos([]); return; }
    return ouvirEventosPresenca(user.uid, setEventos);
  }, [user]);

  // Alertas gravados no Firestore para alimentar a análise inteligente
  useEffect(() => {
    if (!user) { setAlertas([]); return; }
    return ouvirAlertas(user.uid, setAlertas);
  }, [user]);

  // Eventos do período (7/15/30 dias) ou, se um dia foi escolhido no calendário, só daquele dia
  const eventosFiltrados = useMemo(() => {
    if (selectedDay) {
      return eventos.filter((e) => e.quando != null && dayKey(new Date(e.quando)) === selectedDay);
    }
    const limite = Date.now() - PERIOD_DAYS[period] * 24 * 60 * 60 * 1000;
    return eventos.filter((e) => e.quando != null && e.quando >= limite);
  }, [eventos, period, selectedDay]);

  // Alertas do mesmo recorte (período ou dia escolhido) usado nos eventos
  const alertasFiltrados = useMemo(() => {
    if (selectedDay) {
      return alertas.filter((a) => a.quando != null && dayKey(new Date(a.quando)) === selectedDay);
    }
    const limite = Date.now() - PERIOD_DAYS[period] * 24 * 60 * 60 * 1000;
    return alertas.filter((a) => a.quando != null && a.quando >= limite);
  }, [alertas, period, selectedDay]);

  // Quantos eventos existem em cada dia (alimenta o gráfico e as bolinhas do calendário)
  const countsByDay = useMemo(() => {
    const m: Record<string, number> = {};
    eventos.forEach((e) => {
      if (e.quando == null) return;
      const k = dayKey(new Date(e.quando));
      m[k] = (m[k] ?? 0) + 1;
    });
    return m;
  }, [eventos]);

  const chartDays = useMemo(() => {
    const n = PERIOD_DAYS[period];
    const out: { key: string; day: number; count: number }[] = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = dayKey(d);
      out.push({ key, day: d.getDate(), count: countsByDay[key] ?? 0 });
    }
    return out;
  }, [period, countsByDay]);

  const totalEventos = eventosFiltrados.length;
  const totalPresencas = eventosFiltrados.filter((e) => e.tipo === 'presenca').length;
  const totalAusencias = totalEventos - totalPresencas;

  const historyEvents = useMemo<HistoryEvent[]>(() => {
    const hoje = new Date().toDateString();
    const ontem = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();
    return eventosFiltrados
      .filter((e) => filtroTipo === 'todos' || e.tipo === filtroTipo)
      .map((e) => {
        const d = new Date(e.quando as number);
        const dia = d.toDateString();
        return {
          id: e.id,
          type: e.tipo === 'presenca' ? 'presenca' : 'ausencia',
          title: e.tipo === 'presenca' ? t('history_evPresence') : t('history_evAbsence'),
          description: '',
          time: d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
          date: dia === hoje ? t('history_today') : dia === ontem ? t('history_yesterday') : d.toLocaleDateString(locale),
        } as HistoryEvent;
      });
  }, [eventosFiltrados, filtroTipo, locale, t]);

  const groupedEvents = useMemo(() => {
    return historyEvents.reduce<Record<string, HistoryEvent[]>>((acc, event) => {
      if (!acc[event.date]) acc[event.date] = [];
      acc[event.date].push(event);
      return acc;
    }, {});
  }, [historyEvents]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: C.background }]} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <FadeInUp>
          <View style={styles.header}>
            <View>
              <Text style={[styles.headerTitle, { color: C.text }]}>{t('history_title')}</Text>
              <Text style={[styles.headerSubtitle, { color: C.textSecondary }]}>{t('history_subtitle')}</Text>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.85}
              accessibilityLabel={txt.calendar}
              onPress={() => setCalendarOpen(true)}
              style={[styles.headerButton, { backgroundColor: C.backgroundSoft, borderColor: C.border }]}
            >
              <CalendarDays size={21} color={Brand.purple} />
            </TouchableOpacity>
          </View>
        </FadeInUp>

        <FadeInUp delay={80}>
          <View style={[styles.periodCard, { backgroundColor: C.backgroundSoft }]}>
            {periods.map(item => {
              const active = period === item.key;
              const periodLabels: Record<Period, string> = {
                '7d': t('history_period7d'),
                '15d': t('history_period15d'),
                '30d': t('history_period30d'),
              };
              return (
                <TouchableOpacity
                  accessibilityRole="button"
                  key={item.key}
                  activeOpacity={0.85}
                  onPress={() => { setPeriod(item.key); setSelectedDay(null); }}
                  style={[styles.periodButton, active && styles.periodButtonActive]}
                >
                  <Text style={[styles.periodText, { color: active ? '#FFFFFF' : C.textSecondary }]}>
                    {periodLabels[item.key]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </FadeInUp>

        {selectedDay && (
          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.85}
            onPress={() => setSelectedDay(null)}
            style={[styles.dayChip, { backgroundColor: Brand.purple + '18', borderColor: Brand.purple }]}
          >
            <CalendarDays size={15} color={Brand.purple} />
            <Text style={styles.dayChipText}>
              {txt.selectedDay}: {parseDayKey(selectedDay).toLocaleDateString(locale)}
            </Text>
            <X size={15} color={Brand.purple} />
          </TouchableOpacity>
        )}

        <View style={styles.metricsRow}>
          <MetricCard icon={<Clock3 size={18} color={Brand.purple} />} label={txt.total} value={totalEventos} color={Brand.purple} C={C} delay={140} />
          <MetricCard icon={<UserCheck size={18} color="#45B46B" />} label={txt.presences} value={totalPresencas} color="#45B46B" C={C} delay={190} />
          <MetricCard icon={<UserMinus size={18} color="#6A5AE0" />} label={txt.absences} value={totalAusencias} color="#6A5AE0" C={C} delay={240} />
        </View>

        <FadeInUp delay={200}>
          <AiAnalysisCard
            eventos={eventosFiltrados}
            eventosHistorico={eventos}
            alertas={alertasFiltrados}
            temperaturaAtual={typeof dispositivo?.temperature === 'number' ? dispositivo.temperature : null}
            periodoLabel={
              selectedDay
                ? `${txt.selectedDay}: ${parseDayKey(selectedDay).toLocaleDateString(locale)}`
                : txt.lastDays(PERIOD_DAYS[period])
            }
          />
        </FadeInUp>

        {!selectedDay && (
          <FadeInUp delay={220}>
            <PeriodChart
              days={chartDays}
              selected={null}
              title={txt.perDay}
              badge={txt.lastDays(PERIOD_DAYS[period])}
              C={C}
            />
          </FadeInUp>
        )}


        <FadeInUp delay={260}>
          <View style={styles.sectionRow}>
            <View>
              <Text style={[styles.sectionTitle, { color: C.text }]}>{t('history_eventsTitle')}</Text>
              <Text style={[styles.sectionSubtitle, { color: C.textSecondary }]}>{t('history_eventsSubtitle')}</Text>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setFilterOpen((v) => !v)}
              style={[styles.filterButton, { borderColor: filtroTipo === 'todos' ? C.border : Brand.purple }]}
            >
              <Text style={[styles.filterText, { color: Brand.purple }]}>
                {filtroTipo === 'todos' ? t('history_filterAll') : filtroTipo === 'presenca' ? txt.presences : txt.absences}
              </Text>
              <ChevronDown size={16} color={Brand.purple} style={filterOpen ? { transform: [{ rotate: '180deg' }] } : undefined} />
            </TouchableOpacity>
          </View>
        </FadeInUp>

        {filterOpen && (
          <View style={[styles.filterMenu, { backgroundColor: C.backgroundCard, borderColor: C.border }]}>
            {([
              { key: 'todos', label: t('history_filterAll') },
              { key: 'presenca', label: txt.presences },
              { key: 'ausencia', label: txt.absences },
            ] as const).map((op) => {
              const ativo = filtroTipo === op.key;
              return (
                <TouchableOpacity
                  key={op.key}
                  accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => { setFiltroTipo(op.key); setFilterOpen(false); }}
                  style={[styles.filterOption, ativo && { backgroundColor: Brand.purple }]}
                >
                  <Text style={[styles.filterOptionText, { color: ativo ? '#FFFFFF' : C.text }]}>{op.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {historyEvents.length === 0 && (
          <Text style={[styles.sectionSubtitle, { color: C.textSecondary, textAlign: 'center', marginTop: 24 }]}>
            {t('history_empty')}
          </Text>
        )}

        {Object.entries(groupedEvents).map(([date, events], groupIndex) => (
          <View key={date} style={styles.timelineGroup}>
            <FadeInUp delay={300 + groupIndex * 70}>
              <Text style={[styles.groupTitle, { color: C.textSecondary }]}>{date}</Text>
            </FadeInUp>

            {events.map((event, index) => (
              <EventCard
                key={event.id}
                item={event}
                C={C}
                isDark={isDark}
                delay={330 + groupIndex * 90 + index * 55}
              />
            ))}
          </View>
        ))}
      </ScrollView>

      <CalendarModal
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        onSelect={setSelectedDay}
        selected={selectedDay}
        counts={countsByDay}
        C={C}
        locale={locale}
        txt={txt}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 120,
  },
  header: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 24,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12.5,
    marginTop: 2,
  },
  headerButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  periodCard: {
    flexDirection: 'row',
    padding: 5,
    borderRadius: 18,
    marginBottom: 14,
  },
  periodButton: {
    flex: 1,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodButtonActive: {
    backgroundColor: Brand.purple,
    shadowColor: Brand.purple,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 3,
  },
  periodText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  metricFlex: {
    flex: 1,
  },
  metricCard: {
    minHeight: 112,
    borderRadius: 22,
    borderWidth: 1,
    padding: 13,
    justifyContent: 'space-between',
  },
  metricIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 21,
    marginTop: 8,
  },
  metricLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
  },
  chartCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 18,
    marginBottom: 22,
    overflow: 'hidden',
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 17,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    marginTop: 2,
  },
  chartBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chartBadgeText: {
    fontFamily: 'Poppins-SemiBold',
    color: Brand.purple,
    fontSize: 12,
  },
  chartArea: {
    height: CHART_HEIGHT,
    overflow: 'hidden',
  },
  yAxis: {
    position: 'absolute',
    left: 0,
    top: 20,
    bottom: 36,
    justifyContent: 'space-between',
    width: 30,
  },
  axisText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 10,
  },
  barsWrap: {
    flex: 1,
    marginLeft: 33,
    paddingTop: 30,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  barItem: {
    alignItems: 'center',
    width: 40,
  },
  barTrack: {
    width: BAR_WIDTH,
    height: 128,
    borderRadius: 999,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    backgroundColor: '#EEEAF8',
  },
  bar: {
    width: BAR_WIDTH,
    borderRadius: 999,
    backgroundColor: Brand.purple,
  },
  barLabel: {
    marginTop: 10,
    fontFamily: 'Poppins-Medium',
    fontSize: 10,
  },
  shimmer: {
    position: 'absolute',
    top: -50,
    left: 0,
    width: 70,
    height: 280,
    backgroundColor: '#FFFFFF',
    borderRadius: 40,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  filterButton: {
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  filterText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },
  timelineGroup: {
    marginBottom: 14,
  },
  groupTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    marginBottom: 8,
    marginLeft: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  eventCard: {
    minHeight: 78,
    borderWidth: 1,
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  eventText: {
    flex: 1,
  },
  eventTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13.5,
  },
  eventDescription: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: 2,
  },
  eventTimeWrap: {
    alignSelf: 'flex-start',
    marginLeft: 8,
    marginTop: 2,
  },
  eventTime: {
    fontFamily: 'Poppins-Medium',
    fontSize: 10.5,
  },
  // menu do filtro Todos / Presença / Ausência
  filterMenu: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  filterOption: {
    flex: 1,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterOptionText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },
  // gráfico por dia
  miniChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  miniCol: {
    flex: 1,
    alignItems: 'center',
  },
  miniLabel: {
    marginTop: 6,
    fontFamily: 'Poppins-Medium',
    fontSize: 9.5,
  },
  // chip do dia selecionado
  dayChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 14,
  },
  dayChipText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: Brand.purple,
  },
  // calendário
  calOverlay: {
    flex: 1,
    backgroundColor: 'rgba(31,22,68,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  calCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1,
    padding: 18,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  calTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 16,
  },
  calRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  calWeekday: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    textTransform: 'capitalize',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calCell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    paddingVertical: 3,
  },
  calDay: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13.5,
  },
  calDot: {
    position: 'absolute',
    bottom: 4,
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  calActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  calBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calBtnText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13.5,
  },
});