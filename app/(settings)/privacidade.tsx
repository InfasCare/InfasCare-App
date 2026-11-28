// app/(settings)/privacidade.tsx
//
// Privacidade e direitos do titular (LGPD). Tudo aqui tem efeito real:
//  - documentos legais (constants/legal.ts);
//  - exportar meus dados (acesso/portabilidade), na hora;
//  - fazer uma solicitação (fica registrada no Firestore, com acompanhamento);
//  - excluir minha conta e os dados, na hora, após confirmar a senha.
// (As chaves antigas "Dados de uso / Salvar histórico / Compartilhar" foram removidas:
//  não controlavam nada de verdade.)

import FeedbackModal from '@/components/FeedbackModal';
import { DOCUMENTOS } from '@/constants/legal';
import { traduzErroFirebase, useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useTheme } from '@/hooks/use-theme-color';
import {
  criarSolicitacao,
  excluirConta,
  exportarMeusDados,
  ouvirSolicitacoes,
  ROTULO_ESTADO,
  TIPOS_SOLICITACAO,
  type Solicitacao,
  type TipoSolicitacao,
} from '@/services/lgpd';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Aviso = { visible: boolean; title: string; message: string; type: 'success' | 'warning' | 'info' };

export default function Privacidade() {
  const theme = useTheme();
  const { user } = useAuth();
  const { resetSettings } = useSettings();

  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);
  const [modalSolicitacao, setModalSolicitacao] = useState(false);
  const [modalExcluir, setModalExcluir] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<Aviso>({ visible: false, title: '', message: '', type: 'info' });

  const [tipo, setTipo] = useState<TipoSolicitacao>('acesso');
  const [mensagem, setMensagem] = useState('');
  const [senha, setSenha] = useState('');

  useEffect(() => {
    if (!user) return;
    return ouvirSolicitacoes(user.uid, setSolicitacoes);
  }, [user]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/(settings)/configuracoes');
  }

  function mostrar(title: string, message: string, type: Aviso['type'] = 'info') {
    setAviso({ visible: true, title, message, type });
  }

  async function exportar() {
    if (!user || ocupado) return;
    try {
      setOcupado(true);
      const json = await exportarMeusDados(user);
      await Share.share({ title: 'Meus dados do InfasCare', message: json });
    } catch (error) {
      console.error('Erro ao exportar dados (InfasCare):', error);
      mostrar('Não foi possível exportar', 'Tente novamente em instantes.', 'warning');
    } finally {
      setOcupado(false);
    }
  }

  async function enviarSolicitacao() {
    if (!user || ocupado) return;
    if (mensagem.trim().length < 10) {
      mostrar('Descreva seu pedido', 'Escreva pelo menos 10 caracteres para podermos atender.', 'warning');
      return;
    }
    try {
      setOcupado(true);
      await criarSolicitacao(user, tipo, mensagem);
      setModalSolicitacao(false);
      setMensagem('');
      mostrar(
        'Solicitação registrada',
        'Recebemos o seu pedido. Ele será analisado por uma pessoa da equipe e você acompanha o andamento aqui na tela.',
        'success',
      );
    } catch (error) {
      console.error('Erro ao registrar solicitação (InfasCare):', error);
      mostrar('Não foi possível registrar', 'Verifique sua conexão e tente novamente.', 'warning');
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarExclusao() {
    if (!user || ocupado) return;
    if (!senha) {
      mostrar('Confirme sua senha', 'Digite a senha da conta para excluir.', 'warning');
      return;
    }
    try {
      setOcupado(true);
      await excluirConta(user, senha);
      // O AuthGate detecta que o usuário saiu e leva para a tela de login.
    } catch (error: any) {
      console.error('Erro ao excluir conta (InfasCare):', error?.code, error?.message);
      setOcupado(false);
      mostrar('Não foi possível excluir', traduzErroFirebase(error?.code), 'warning');
    }
  }

  const Linha = ({
    icon,
    titulo,
    descricao,
    onPress,
    perigo,
  }: {
    icon: any;
    titulo: string;
    descricao?: string;
    onPress: () => void;
    perigo?: boolean;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={descricao ? `${titulo}. ${descricao}` : titulo}
      style={styles.row}
      activeOpacity={0.75}
    >
      <View style={[styles.rowIcon, { backgroundColor: perigo ? '#FDECEC' : theme.accentSoft }]}>
        <Ionicons name={icon} size={20} color={perigo ? theme.danger : '#7B4DFF'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: perigo ? theme.danger : theme.text }]}>{titulo}</Text>
        {!!descricao && <Text style={[styles.rowDesc, { color: theme.textSecondary }]}>{descricao}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
    </TouchableOpacity>
  );

  const Div = () => <View style={[styles.div, { backgroundColor: theme.border }]} />;

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundSoft }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={voltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={[styles.back, { backgroundColor: theme.backgroundCard }]}
          >
            <Ionicons name="chevron-back" size={22} color={theme.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
              Privacidade
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Seus dados e seus direitos</Text>
          </View>
        </View>

        <Text style={[styles.section, { color: theme.textSecondary }]}>Documentos</Text>
        <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
          {DOCUMENTOS.map((d, i) => (
            <View key={d.id}>
              {i > 0 && <Div />}
              <Linha
                icon="document-text-outline"
                titulo={d.titulo}
                descricao={d.resumo}
                onPress={() => router.push(`/legal/${d.id}` as any)}
              />
            </View>
          ))}
        </View>

        <Text style={[styles.section, { color: theme.textSecondary }]}>Análise com IA</Text>
        <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
          <Linha
            icon="sparkles-outline"
            titulo="Envio de métricas para o Google Gemini"
            descricao="Só quando você toca em “Gerar Análise com IA” no Histórico, enviamos à API do Google Gemini um resumo anonimizado do período: horários, tipos de evento/alerta e temperaturas. Não enviamos nome, e-mail, CPF, telefone, identificadores da conta ou do dispositivo, nem localização. Nada é enviado automaticamente."
            onPress={() => router.push('/legal/compartilhamento' as any)}
          />
        </View>

        <Text style={[styles.section, { color: theme.textSecondary }]}>Seus direitos</Text>
        <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
          <Linha
            icon="download-outline"
            titulo={ocupado ? 'Preparando seus dados...' : 'Exportar meus dados'}
            descricao="Gera um arquivo com tudo que o InfasCare guarda sobre você."
            onPress={exportar}
          />
          <Div />
          <Linha
            icon="chatbubble-ellipses-outline"
            titulo="Fazer uma solicitação"
            descricao="Acesso, correção, exclusão, revogar consentimento e outros."
            onPress={() => setModalSolicitacao(true)}
          />
          <Div />
          <Linha
            icon="trash-outline"
            titulo="Excluir minha conta"
            descricao="Apaga sua conta e todos os dados, e não pode ser desfeito."
            onPress={() => { setSenha(''); setModalExcluir(true); }}
            perigo
          />
        </View>

        <Text style={[styles.section, { color: theme.textSecondary }]}>Minhas solicitações</Text>
        <View style={[styles.card, { backgroundColor: theme.backgroundCard, padding: 16 }]}>
          {solicitacoes.length === 0 ? (
            <Text style={[styles.rowDesc, { color: theme.textSecondary }]}>
              Você ainda não fez nenhuma solicitação.
            </Text>
          ) : (
            solicitacoes.map((s, i) => (
              <View key={s.id}>
                {i > 0 && <Div />}
                <View style={{ paddingVertical: 10 }}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>
                    {TIPOS_SOLICITACAO.find((t) => t.tipo === s.tipo)?.rotulo ?? s.tipo}
                  </Text>
                  <Text style={[styles.rowDesc, { color: theme.textSecondary }]}>
                    Situação: {ROTULO_ESTADO[s.estado] ?? s.estado}
                    {s.criadoEm ? ` · ${new Date(s.criadoEm).toLocaleDateString()}` : ''}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        <TouchableOpacity
          onPress={() => setConfirmReset(true)}
          accessibilityRole="button"
          style={[styles.reset, { backgroundColor: theme.backgroundCard }]}
        >
          <Ionicons name="refresh-outline" size={20} color={theme.danger} />
          <Text style={[styles.rowTitle, { color: theme.danger, flex: 1 }]}>Restaurar configurações do app</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Modal: solicitação ── */}
      <Modal visible={modalSolicitacao} transparent animationType="slide" onRequestClose={() => setModalSolicitacao(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.backgroundCard }]}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text, fontSize: 18 }]}>
              Fazer uma solicitação
            </Text>
            <View style={styles.chips}>
              {TIPOS_SOLICITACAO.map((t) => {
                const ativo = t.tipo === tipo;
                return (
                  <TouchableOpacity
                    key={t.tipo}
                    onPress={() => setTipo(t.tipo)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: ativo }}
                    style={[
                      styles.chip,
                      { borderColor: ativo ? '#7B4DFF' : theme.border, backgroundColor: ativo ? theme.accentSoft : 'transparent' },
                    ]}
                  >
                    <Text style={{ color: ativo ? '#7B4DFF' : theme.textSecondary, fontFamily: 'Poppins-Medium', fontSize: 13 }}>
                      {ativo ? '✓ ' : ''}{t.rotulo}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              value={mensagem}
              onChangeText={setMensagem}
              multiline
              maxLength={2000}
              placeholder="Descreva o seu pedido"
              placeholderTextColor={theme.textMuted}
              accessibilityLabel="Descrição da solicitação"
              style={[styles.input, { color: theme.text, borderColor: theme.borderInput }]}
            />
            <TouchableOpacity
              onPress={enviarSolicitacao}
              disabled={ocupado}
              accessibilityRole="button"
              style={[styles.primary, { opacity: ocupado ? 0.6 : 1 }]}
            >
              {ocupado ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Enviar solicitação</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setModalSolicitacao(false)} accessibilityRole="button" style={styles.cancel}>
              <Text style={[styles.rowDesc, { color: theme.textSecondary }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Modal: excluir conta ── */}
      <Modal visible={modalExcluir} transparent animationType="slide" onRequestClose={() => setModalExcluir(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.backgroundCard }]}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.danger, fontSize: 18 }]}>
              Excluir minha conta
            </Text>
            <Text style={[styles.rowDesc, { color: theme.textSecondary }]}>
              Vamos apagar seu cadastro, as crianças, os dispositivos, os responsáveis, os alertas, os eventos e o
              histórico de notificações. A cadeirinha deixará de enviar dados. Isso não pode ser desfeito.
            </Text>
            <TextInput
              value={senha}
              onChangeText={setSenha}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Digite sua senha para confirmar"
              placeholderTextColor={theme.textMuted}
              accessibilityLabel="Senha da conta"
              style={[styles.input, { color: theme.text, borderColor: theme.borderInput, minHeight: 48 }]}
            />
            <TouchableOpacity
              onPress={confirmarExclusao}
              disabled={ocupado}
              accessibilityRole="button"
              style={[styles.primary, { backgroundColor: theme.danger, opacity: ocupado ? 0.6 : 1 }]}
            >
              {ocupado ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Excluir definitivamente</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setModalExcluir(false)} disabled={ocupado} accessibilityRole="button" style={styles.cancel}>
              <Text style={[styles.rowDesc, { color: theme.textSecondary }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <FeedbackModal
        visible={aviso.visible}
        title={aviso.title}
        message={aviso.message}
        type={aviso.type}
        confirmText="Entendi"
        theme={theme}
        onConfirm={() => setAviso((a) => ({ ...a, visible: false }))}
      />

      <FeedbackModal
        visible={confirmReset}
        title="Restaurar configurações"
        message="Todas as preferências locais do app voltarão ao padrão. Deseja continuar?"
        type="warning"
        confirmText="Restaurar"
        cancelText="Cancelar"
        showCancel
        theme={theme}
        onConfirm={async () => {
          await resetSettings();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 58, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  back: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontFamily: 'Poppins-SemiBold' },
  subtitle: { fontSize: 13, fontFamily: 'Poppins-Regular' },
  section: { fontSize: 13, fontFamily: 'Poppins-SemiBold', marginTop: 8, marginBottom: 8, marginLeft: 4 },
  card: { borderRadius: 20, marginBottom: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 56 },
  rowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontFamily: 'Poppins-SemiBold' },
  rowDesc: { fontSize: 12.5, fontFamily: 'Poppins-Regular', lineHeight: 18 },
  div: { height: StyleSheet.hairlineWidth, marginLeft: 66 },
  reset: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, minHeight: 56 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 14, padding: 12, minHeight: 90, textAlignVertical: 'top', fontFamily: 'Poppins-Regular' },
  primary: { backgroundColor: '#7B4DFF', borderRadius: 16, paddingVertical: 14, alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 14, fontFamily: 'Poppins-SemiBold' },
  cancel: { alignItems: 'center', paddingVertical: 12, minHeight: 44, justifyContent: 'center' },
});
