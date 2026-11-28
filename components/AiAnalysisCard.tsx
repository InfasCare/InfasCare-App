import { Brand, Colors } from '@/constants/theme';
import { useI18n, type TranslationKey } from '@/contexts/I18nContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  gerarAnaliseHistoricoIA,
  ResultadoAnaliseIA,
  StatusSegurancaIA,
} from '../services/aiAnalysisService';

type AbaAnalise = 'resumo' | 'rotina' | 'prevencao';

interface AiAnalysisCardProps {
  eventos: Record<string, any>[];
  alertas: Record<string, any>[];
  temperaturaAtual?: number | null;
  periodoLabel?: string;
  darkMode?: boolean;
  isDark?: boolean;
}

const CORES_STATUS: Record<
  StatusSegurancaIA,
  {
    bgLight: string;
    bgDark: string;
    textLight: string;
    textDark: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  Seguro: {
    bgLight: '#F0FFF5',
    bgDark: '#45B46B22',
    textLight: '#2E8B57',
    textDark: '#6EE7B7',
    icon: 'shield-checkmark',
  },
  Atenção: {
    bgLight: '#FFF6ED',
    bgDark: '#FF8A3422',
    textLight: '#C2590A',
    textDark: '#FDBA74',
    icon: 'warning',
  },
  Crítico: {
    bgLight: '#FFF1F3',
    bgDark: '#E6485E22',
    textLight: '#E6485E',
    textDark: '#FDA4AF',
    icon: 'alert-circle',
  },
};

const ABAS: { key: AbaAnalise; labelKey: TranslationKey; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'resumo', labelKey: 'ai_tabSummary', icon: 'stats-chart' },
  { key: 'rotina', labelKey: 'ai_tabRoutine', icon: 'time' },
  { key: 'prevencao', labelKey: 'ai_tabPrevention', icon: 'shield' },
];

const STATUS_LABEL_KEY: Record<StatusSegurancaIA, TranslationKey> = {
  Seguro: 'ai_statusSafe',
  Atenção: 'ai_statusAttention',
  Crítico: 'ai_statusCritical',
};

export function AiAnalysisCard({
  eventos,
  alertas,
  temperaturaAtual = null,
  periodoLabel,
  darkMode,
  isDark: isDarkProp,
}: AiAnalysisCardProps) {
  const { t, language } = useI18n();
  const periodo = periodoLabel ?? t('ai_defaultPeriod');
  const systemScheme = useColorScheme() ?? 'light';
  const resolvedScheme =
    typeof darkMode === 'boolean'
      ? darkMode
        ? 'dark'
        : 'light'
      : typeof isDarkProp === 'boolean'
        ? isDarkProp
          ? 'dark'
          : 'light'
        : systemScheme;

  const C = Colors[resolvedScheme];
  const isDark = resolvedScheme === 'dark';

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoAnaliseIA | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaAnalise>('resumo');

  const handleGerarAnalise = async () => {
    setCarregando(true);
    setErro(null);
    try {
      const analise = await gerarAnaliseHistoricoIA({
        eventos,
        alertas,
        temperaturaAtual,
        periodoLabel: periodo,
        idioma: language,
      });
      setResultado(analise);
      setAbaAtiva('resumo');
    } catch (e: any) {
      setErro(e?.message || t('ai_errorDefault'));
    } finally {
      setCarregando(false);
    }
  };

  const cardShadow = Platform.select({
    ios: {
      shadowColor: '#2B1E63',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
    },
    android: { elevation: 2 },
  });

  const estiloStatus = resultado ? CORES_STATUS[resultado.statusGeral] : null;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: C.backgroundCard, borderColor: C.border },
        cardShadow,
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconBadge, { backgroundColor: Brand.purple }]}>
            <Ionicons name="sparkles" size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: C.text }]}>{t('ai_title')}</Text>
            <Text style={[styles.subtitle, { color: C.textSecondary }]}>
              {t('ai_subtitlePrefix')} • {periodo}
            </Text>
          </View>
        </View>
      </View>

      {!resultado && !carregando && (
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: Brand.purple }]}
          onPress={handleGerarAnalise}
          activeOpacity={0.85}
        >
          <Ionicons name="analytics-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>{t('ai_generate')}</Text>
        </TouchableOpacity>
      )}

      {carregando && (
        <View
          style={[
            styles.stateBox,
            { backgroundColor: C.backgroundSoft, borderColor: C.border },
          ]}
        >
          <ActivityIndicator size="small" color={Brand.purple} />
          <Text style={[styles.stateText, { color: C.textSecondary }]}>
            {t('ai_analyzing')}
          </Text>
        </View>
      )}

      {erro && !carregando && (
        <View
          style={[
            styles.errorBox,
            {
              backgroundColor: isDark ? '#E6485E18' : '#FFF1F3',
              borderColor: isDark ? '#E6485E40' : '#E6485E30',
            },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={20} color="#E6485E" />
          <Text style={[styles.errorText, { color: isDark ? '#FDA4AF' : '#B91C1C' }]}>
            {erro}
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: '#E6485E' }]}
            onPress={handleGerarAnalise}
            activeOpacity={0.85}
          >
            <Text style={styles.retryButtonText}>{t('ai_retry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {resultado && !carregando && estiloStatus && (
        <View style={styles.resultWrapper}>
          {/* Selo de Status + Índice */}
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: isDark ? estiloStatus.bgDark : estiloStatus.bgLight },
              ]}
            >
              <Ionicons
                name={estiloStatus.icon}
                size={15}
                color={isDark ? estiloStatus.textDark : estiloStatus.textLight}
              />
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: isDark ? estiloStatus.textDark : estiloStatus.textLight },
                ]}
              >
                {t(STATUS_LABEL_KEY[resultado.statusGeral])}
              </Text>
            </View>
            <Text style={[styles.scoreText, { color: C.text }]}>
              {t('ai_safetyScore')}:{' '}
              <Text style={[styles.scoreHighlight, { color: Brand.purple }]}>
                {resultado.pontuacaoSeguranca}/100
              </Text>
            </Text>
          </View>

          {/* Barra de Abas no mesmo estilo do seletor de dias */}
          <View style={[styles.tabBar, { backgroundColor: C.backgroundSoft }]}>
            {ABAS.map((aba) => {
              const ativa = abaAtiva === aba.key;
              return (
                <TouchableOpacity
                  key={aba.key}
                  style={[
                    styles.tabButton,
                    ativa && [styles.tabButtonActive, { backgroundColor: Brand.purple }],
                  ]}
                  onPress={() => setAbaAtiva(aba.key)}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name={aba.icon}
                    size={14}
                    color={ativa ? '#FFFFFF' : C.textSecondary}
                  />
                  <Text
                    style={[
                      styles.tabButtonText,
                      { color: ativa ? '#FFFFFF' : C.textSecondary },
                    ]}
                  >
                    {t(aba.labelKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ABA 1: RESUMO */}
          {abaAtiva === 'resumo' && (
            <View style={styles.tabContent}>
              <View style={styles.metricsRow}>
                <View
                  style={[
                    styles.metricBox,
                    { backgroundColor: C.backgroundSoft, borderColor: C.border },
                  ]}
                >
                  <Text style={[styles.metricLabel, { color: C.textSecondary }]}>
                    {t('ai_avgTemp')}
                  </Text>
                  <Text style={[styles.metricValue, { color: C.text }]}>
                    {resultado.metricasGrafico.mediaTemperatura !== null
                      ? `${resultado.metricasGrafico.mediaTemperatura} °C`
                      : t('ai_normal')}
                  </Text>
                </View>

                <View
                  style={[
                    styles.metricBox,
                    { backgroundColor: C.backgroundSoft, borderColor: C.border },
                  ]}
                >
                  <Text style={[styles.metricLabel, { color: C.textSecondary }]}>{t('ai_max')}</Text>
                  <Text style={[styles.metricValue, { color: C.text }]}>
                    {resultado.metricasGrafico.maximaTemperatura !== null
                      ? `${resultado.metricasGrafico.maximaTemperatura} °C`
                      : '—'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.metricBox,
                    { backgroundColor: C.backgroundSoft, borderColor: C.border },
                  ]}
                >
                  <Text style={[styles.metricLabel, { color: C.textSecondary }]}>{t('ai_alerts')}</Text>
                  <Text style={[styles.metricValue, { color: C.text }]}>
                    {resultado.metricasGrafico.totalAlertas}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.sectionBox,
                  { backgroundColor: C.backgroundSoft, borderColor: C.border },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: C.text }]}>{t('ai_periodSummary')}</Text>
                <Text style={[styles.bodyText, { color: C.textSecondary }]}>
                  {resultado.resumoRelatorio}
                </Text>
              </View>
            </View>
          )}

          {/* ABA 2: ROTINA & HORÁRIOS INCOMUNS */}
          {abaAtiva === 'rotina' && (
            <View style={styles.tabContent}>
              <View
                style={[
                  styles.sectionBox,
                  { backgroundColor: C.backgroundSoft, borderColor: C.border },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: C.text }]}>{t('ai_usualRoutine')}</Text>
                <Text style={[styles.bodyText, { color: C.textSecondary }]}>
                  {resultado.rotinaHabitual}
                </Text>
              </View>

              <View style={styles.listSection}>
                <Text style={[styles.sectionTitle, { color: C.text }]}>
                  {t('ai_unusualTimes')}
                </Text>
                {resultado.horariosIncomuns && resultado.horariosIncomuns.length > 0 ? (
                  resultado.horariosIncomuns.map((item, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                      <Ionicons
                        name="time-outline"
                        size={15}
                        color="#FF8A34"
                        style={{ marginTop: 2 }}
                      />
                      <Text style={[styles.bulletText, { color: C.textSecondary }]}>{item}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={[styles.bodyText, { color: C.textSecondary }]}>
                    {t('ai_noUnusual')}
                  </Text>
                )}
              </View>

              {resultado.padroesIdentificados.length > 0 && (
                <View style={styles.listSection}>
                  <Text style={[styles.sectionTitle, { color: C.text }]}>
                    {t('ai_patterns')}
                  </Text>
                  {resultado.padroesIdentificados.map((item, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                      <Text style={[styles.bulletDot, { color: Brand.purple }]}>•</Text>
                      <Text style={[styles.bulletText, { color: C.textSecondary }]}>{item}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* ABA 3: PREVENÇÃO & RECOMENDAÇÕES */}
          {abaAtiva === 'prevencao' && (
            <View style={styles.tabContent}>
              {resultado.alertasPreventivos && resultado.alertasPreventivos.length > 0 && (
                <View
                  style={[
                    styles.sectionBox,
                    {
                      backgroundColor: isDark ? '#FF8A3418' : '#FFF6ED',
                      borderColor: isDark ? '#FF8A3440' : '#FF8A3430',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: isDark ? '#FDBA74' : '#C2590A' },
                    ]}
                  >
                    {t('ai_preventiveAlerts')}
                  </Text>
                  {resultado.alertasPreventivos.map((item, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                      <Ionicons
                        name="alert-circle-outline"
                        size={15}
                        color="#FF8A34"
                        style={{ marginTop: 2 }}
                      />
                      <Text
                        style={[
                          styles.bulletText,
                          { color: isDark ? '#FED7AA' : '#7C2D12' },
                        ]}
                      >
                        {item}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {resultado.recomendacoes.length > 0 && (
                <View style={styles.listSection}>
                  <Text style={[styles.sectionTitle, { color: C.text }]}>
                    {t('ai_recommendations')}
                  </Text>
                  {resultado.recomendacoes.map((item, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                      <Ionicons
                        name="checkmark-circle"
                        size={15}
                        color={Brand.purple}
                        style={{ marginTop: 2 }}
                      />
                      <Text style={[styles.bulletText, { color: C.textSecondary }]}>{item}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Rodapé */}
          <View style={[styles.footerRow, { borderTopColor: C.border }]}>
            <Text style={[styles.footerTime, { color: C.textMuted }]}>
              {t('ai_updatedAt')} {resultado.geradoEm}
            </Text>
            <TouchableOpacity onPress={handleGerarAnalise} style={styles.refreshLink}>
              <Ionicons name="refresh" size={14} color={Brand.purple} />
              <Text style={[styles.refreshLinkText, { color: Brand.purple }]}>{t('ai_refresh')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 28,
    padding: 18,
    marginBottom: 22,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 16.5,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    marginTop: 1,
  },
  primaryButton: {
    borderRadius: 15,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontFamily: 'Poppins-SemiBold',
    color: '#FFFFFF',
    fontSize: 13.5,
  },
  stateBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stateText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12.5,
    flex: 1,
  },
  errorBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  errorText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12.5,
    lineHeight: 18,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 10,
  },
  retryButtonText: {
    fontFamily: 'Poppins-SemiBold',
    color: '#FFFFFF',
    fontSize: 12,
  },
  resultWrapper: {
    gap: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
  },
  scoreText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
  },
  scoreHighlight: {
    fontFamily: 'Poppins-SemiBold',
  },
  tabBar: {
    flexDirection: 'row',
    padding: 5,
    borderRadius: 18,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    height: 36,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  tabButtonActive: {
    shadowColor: Brand.purple,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 2,
  },
  tabButtonText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },
  tabContent: {
    gap: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricBox: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 11,
    alignItems: 'center',
  },
  metricLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    marginBottom: 3,
  },
  metricValue: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 14.5,
  },
  sectionBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 4,
  },
  sectionTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13.5,
    marginBottom: 2,
  },
  bodyText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12.5,
    lineHeight: 18,
  },
  listSection: {
    gap: 6,
    paddingHorizontal: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '700',
  },
  bulletText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  footerTime: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
  },
  refreshLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refreshLinkText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
  },
});