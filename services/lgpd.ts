// services/lgpd.ts
//
// Direitos do titular (LGPD, art. 18) dentro do app:
//  - criar e acompanhar solicitações (coleção "solicitacoesLGPD");
//  - exportar todos os dados da conta (acesso/portabilidade) — na hora;
//  - excluir a conta e os dados — na hora, após confirmar a senha.
//
// As solicitações registradas são atendidas por uma pessoa responsável
// (ver constants/legal.ts, documento "titulares"). O app só garante o REGISTRO
// e mostra o estado; ele não finge que o pedido já foi atendido.

import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/config/firebase';

export type TipoSolicitacao =
  | 'acesso'
  | 'correcao'
  | 'exclusao'
  | 'revogacao'
  | 'informacoes'
  | 'portabilidade'
  | 'contato';

export const TIPOS_SOLICITACAO: { tipo: TipoSolicitacao; rotulo: string }[] = [
  { tipo: 'acesso', rotulo: 'Acesso aos meus dados' },
  { tipo: 'correcao', rotulo: 'Correção de dados' },
  { tipo: 'exclusao', rotulo: 'Exclusão de dados' },
  { tipo: 'revogacao', rotulo: 'Revogar consentimento' },
  { tipo: 'informacoes', rotulo: 'Informações sobre o tratamento' },
  { tipo: 'portabilidade', rotulo: 'Portabilidade' },
  { tipo: 'contato', rotulo: 'Contato sobre privacidade' },
];

export type EstadoSolicitacao = 'recebida' | 'em_andamento' | 'concluida' | 'negada';

export const ROTULO_ESTADO: Record<EstadoSolicitacao, string> = {
  recebida: 'Recebida',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  negada: 'Negada',
};

export type Solicitacao = {
  id: string;
  tipo: TipoSolicitacao;
  mensagem: string;
  estado: EstadoSolicitacao;
  criadoEm: number | null;
};

const COLECAO = 'solicitacoesLGPD';

export async function criarSolicitacao(user: User, tipo: TipoSolicitacao, mensagem: string): Promise<string> {
  const ref = await addDoc(collection(db, COLECAO), {
    uid: user.uid,
    email: user.email ?? '',
    tipo,
    mensagem: mensagem.trim(),
    estado: 'recebida',
    origem: 'app',
    criadoEm: serverTimestamp(),
  });
  return ref.id;
}

export function ouvirSolicitacoes(
  uid: string,
  callback: (lista: Solicitacao[]) => void,
  onError?: (e: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, COLECAO), where('uid', '==', uid)),
    (snap) => {
      const lista = snap.docs
        .map((d) => {
          const x = d.data();
          return {
            id: d.id,
            tipo: x.tipo as TipoSolicitacao,
            mensagem: String(x.mensagem ?? ''),
            estado: (x.estado as EstadoSolicitacao) ?? 'recebida',
            criadoEm: typeof x.criadoEm?.toMillis === 'function' ? x.criadoEm.toMillis() : null,
          };
        })
        .sort((a, b) => (b.criadoEm ?? Date.now()) - (a.criadoEm ?? Date.now()));
      callback(lista);
    },
    (e) => {
      console.error('Erro ao ouvir solicitações (Firestore):', e);
      onError?.(e);
    },
  );
}

// Coleções com dados do titular e o campo que as liga ao uid.
const COLECOES_DO_USUARIO: { nome: string; campo: string }[] = [
  { nome: 'criancas', campo: 'responsavelId' },
  { nome: 'dispositivos', campo: 'responsavelId' },
  { nome: 'responsaveis', campo: 'donoId' },
  { nome: 'alertas', campo: 'responsavelId' },
  { nome: 'eventos', campo: 'responsavelId' },
  { nome: 'notificacoes', campo: 'donoId' },
];

/** Converte Timestamps do Firestore em texto ISO para o JSON exportado. */
function limpar(valor: unknown): unknown {
  if (valor && typeof (valor as any).toDate === 'function') return (valor as any).toDate().toISOString();
  if (Array.isArray(valor)) return valor.map(limpar);
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor as object).map(([k, v]) => [k, limpar(v)]));
  }
  return valor;
}

/** Reúne TODOS os dados da conta (a senha não é guardada por nós: fica no Firebase Auth). */
export async function exportarMeusDados(user: User): Promise<string> {
  const resultado: Record<string, unknown> = {
    geradoEm: new Date().toISOString(),
    conta: { uid: user.uid, email: user.email },
  };
  const perfil = await getDoc(doc(db, 'usuarios', user.uid));
  resultado.usuario = perfil.exists() ? limpar(perfil.data()) : null;

  for (const { nome, campo } of COLECOES_DO_USUARIO) {
    const snap = await getDocs(query(collection(db, nome), where(campo, '==', user.uid)));
    resultado[nome] = snap.docs.map((d) => ({ id: d.id, ...(limpar(d.data()) as object) }));
  }
  const sols = await getDocs(query(collection(db, COLECAO), where('uid', '==', user.uid)));
  resultado.solicitacoesLGPD = sols.docs.map((d) => ({ id: d.id, ...(limpar(d.data()) as object) }));
  return JSON.stringify(resultado, null, 2);
}

async function apagarEmLotes(refs: { ref: any }[]) {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

/**
 * Exclui a conta: confirma a senha, registra o pedido (comprovante), apaga os dados
 * e remove a conta de acesso. Lança o erro do Firebase se a senha estiver errada.
 */
export async function excluirConta(user: User, senha: string): Promise<void> {
  if (!user.email) throw new Error('Conta sem e-mail.');
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, senha));

  // Comprovante mínimo do pedido (mantido; ver "Retenção e exclusão")
  await addDoc(collection(db, COLECAO), {
    uid: user.uid,
    email: '',
    tipo: 'exclusao',
    mensagem: 'Exclusão feita pelo próprio titular no app.',
    estado: 'concluida',
    origem: 'autoatendimento',
    criadoEm: serverTimestamp(),
  });

  for (const { nome, campo } of COLECOES_DO_USUARIO) {
    const snap = await getDocs(query(collection(db, nome), where(campo, '==', user.uid)));
    await apagarEmLotes(snap.docs);
  }
  const tokens = await getDocs(collection(db, 'usuarios', user.uid, 'tokensPush'));
  await apagarEmLotes(tokens.docs);
  await apagarEmLotes([{ ref: doc(db, 'usuarios', user.uid) }]);

  await deleteUser(user);
}
