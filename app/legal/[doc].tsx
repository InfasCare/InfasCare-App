// app/legal/[doc].tsx
//
// Exibe um documento legal (privacidade, termos, etc.). Fica FORA dos grupos
// protegidos de propósito: precisa abrir também na tela de cadastro, sem login.

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@/hooks/use-theme-color';
import { obterDocumento } from '@/constants/legal';

export default function DocumentoLegal() {
  const theme = useTheme();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const documento = obterDocumento(doc);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundSoft }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={voltar}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={[styles.back, { backgroundColor: theme.backgroundCard }]}
        >
          <Ionicons name="chevron-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {documento?.titulo ?? 'Documento não encontrado'}
        </Text>
      </View>

      {documento?.secoes.map((secao) => (
        <View key={secao.titulo} style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
          <Text accessibilityRole="header" style={[styles.h2, { color: theme.text }]}>
            {secao.titulo}
          </Text>
          {secao.paragrafos.map((p, i) => (
            <Text key={i} style={[styles.p, { color: theme.textSecondary }]}>
              {p}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 58, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  back: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 20, fontFamily: 'Poppins-SemiBold' },
  card: { borderRadius: 18, padding: 16, marginBottom: 14, gap: 8 },
  h2: { fontSize: 15, fontFamily: 'Poppins-SemiBold' },
  p: { fontSize: 14, fontFamily: 'Poppins-Regular', lineHeight: 22 },
});
