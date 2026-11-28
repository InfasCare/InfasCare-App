// constants/legal.ts
//
// Documentos de privacidade e termos do InfasCare (pt-BR).
//
// ATENÇÃO: este é um texto-base escrito a partir do que o app realmente faz hoje.
// Ele NÃO é garantia de conformidade jurídica: precisa ser revisado por um
// profissional de direito antes da publicação. Tudo que está como [PENDENTE: ...]
// são dados institucionais que ainda não existem neste projeto e NÃO foram inventados.

export const VERSAO_DOCUMENTOS = '2026-11-05-rascunho';

export const PENDENTE = {
  razaoSocial: '[PENDENTE: razão social]',
  cnpj: '[PENDENTE: CNPJ]',
  endereco: '[PENDENTE: endereço]',
  representante: '[PENDENTE: representante legal]',
  contatoPrivacidade: '[PENDENTE: e-mail do canal de privacidade / encarregado (DPO)]',
  vigencia: '[PENDENTE: data de vigência]',
  regiaoDados: '[PENDENTE: confirmar a região do banco de dados no Firebase]',
} as const;

export type Secao = { titulo: string; paragrafos: string[] };
export type DocumentoLegal = {
  id: string;
  titulo: string;
  resumo: string;
  secoes: Secao[];
};

const AVISO_RASCUNHO =
  'Texto-base em revisão. Os campos marcados como [PENDENTE] ainda não foram preenchidos e este documento não substitui a análise de um profissional de direito.';

export const DOCUMENTOS: DocumentoLegal[] = [
  {
    id: 'privacidade',
    titulo: 'Política de Privacidade',
    resumo: 'Quais dados coletamos, para quê, e como você controla.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO, `Versão: ${VERSAO_DOCUMENTOS} · Vigência: ${PENDENTE.vigencia}`] },
      {
        titulo: 'Quem é o controlador dos dados',
        paragrafos: [
          `${PENDENTE.razaoSocial}, CNPJ ${PENDENTE.cnpj}, ${PENDENTE.endereco}.`,
          `Canal de privacidade: ${PENDENTE.contatoPrivacidade}. Você também pode usar o formulário dentro do app, em Configurações › Privacidade.`,
        ],
      },
      {
        titulo: 'Quais dados o InfasCare coleta',
        paragrafos: [
          '• Conta do responsável: nome, e-mail, telefone, CPF e senha (a senha fica com o Firebase Authentication, nunca em texto puro no nosso banco). Endereço é opcional.',
          '• Crianças: nome, idade, data de nascimento, sexo e foto/avatar, informados por você.',
          '• Cadeirinha (ESP32): estado de presença (presente/ausente), leitura do sensor de pressão, intensidade do sinal Wi-Fi, endereço MAC, versão do firmware, horário da última comunicação e, se o sensor de temperatura estiver ligado, a temperatura.',
          '• Eventos e alertas: histórico de quando a criança foi colocada ou retirada da cadeirinha e os alertas gerados.',
          '• Outros responsáveis que você cadastra: nome, parentesco, telefone, e-mail, preferências de alerta e o registro de que a pessoa consentiu em receber comunicações.',
          '• Notificações: um identificador (token) do seu aparelho, só se você ativar as notificações, e o histórico de envio (enviado, entregue, falhou).',
          '• Preferências do app (tema, idioma, som): ficam salvas no próprio aparelho.',
        ],
      },
      {
        titulo: 'Localização',
        paragrafos: [
          'A cadeirinha não tem GPS e o InfasCare não informa a localização dela.',
          'Por Bluetooth, o app detecta se a cadeirinha está perto do seu celular (a força do sinal é só uma estimativa) e, com sua permissão de localização, guarda NO SEU APARELHO o último local do celular em que a detectou. Esse local não é enviado nem guardado nos nossos servidores e pode ser apagado ao limpar os dados do app.',
          'Na tela de Localização o app também pode mostrar a posição atual do SEU CELULAR, com sua permissão, apenas na tela.',
        ],
      },
      {
        titulo: 'Para que usamos cada dado',
        paragrafos: [
          '• Identificar você e proteger o acesso à conta.',
          '• Mostrar se a criança está na cadeirinha e se a cadeirinha está conectada.',
          '• Enviar alertas aos responsáveis que você escolher.',
          '• Atender pedidos seus sobre os seus dados.',
          'Não usamos dados de crianças para publicidade, perfilamento comportamental ou venda.',
        ],
      },
      {
        titulo: 'Base legal',
        paragrafos: [
          'Execução do serviço que você contratou (LGPD, art. 7º, V) e consentimento (art. 7º, I). Para dados de crianças, o tratamento depende do consentimento específico e em destaque dado por um dos pais ou pelo responsável legal (art. 14, §1º), sempre no melhor interesse da criança.',
          'Ao cadastrar uma criança, você declara ser o pai, a mãe ou o responsável legal dela.',
        ],
      },
      {
        titulo: 'Seus direitos',
        paragrafos: [
          'Você pode pedir confirmação do tratamento, acesso, correção, anonimização ou eliminação, portabilidade, informação sobre compartilhamento e revogação do consentimento (LGPD, art. 18).',
          'No app, em Configurações › Privacidade, você pode exportar seus dados, abrir uma solicitação e excluir a sua conta. Respondemos solicitações no prazo legal (LGPD, art. 19).',
          'Se achar que seus direitos não foram respeitados, você pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
        ],
      },
      {
        titulo: 'Limites do produto',
        paragrafos: [
          'O InfasCare é um apoio. Ele não substitui a supervisão de um adulto nem dispositivos de segurança certificados, e pode falhar ou atrasar (sensor, bateria, Wi-Fi, internet, notificações).',
        ],
      },
    ],
  },
  {
    id: 'termos',
    titulo: 'Termos de Serviço',
    resumo: 'Regras de uso do aplicativo e da cadeirinha.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO, `Versão: ${VERSAO_DOCUMENTOS} · Vigência: ${PENDENTE.vigencia}`] },
      {
        titulo: 'O que é o InfasCare',
        paragrafos: [
          'Aplicativo que se conecta a uma cadeirinha com sensor de pressão (ESP32) para mostrar se há uma criança sentada e enviar alertas aos responsáveis.',
          `Responsável pelo serviço: ${PENDENTE.razaoSocial}, CNPJ ${PENDENTE.cnpj}.`,
        ],
      },
      {
        titulo: 'Quem pode usar',
        paragrafos: [
          'Pessoas maiores de 18 anos, que sejam pai, mãe ou responsável legal das crianças cadastradas.',
          'Você é responsável por manter sua senha em segurança e pelas informações que cadastra.',
        ],
      },
      {
        titulo: 'Limites e responsabilidades',
        paragrafos: [
          'O InfasCare NÃO substitui a supervisão de um adulto, nem cadeirinhas, cintos ou dispositivos de segurança certificados. Nunca deixe uma criança sozinha em um veículo.',
          'O sistema depende de sensor, energia, Wi-Fi, internet e do serviço de notificações do seu aparelho. Qualquer um deles pode falhar ou atrasar, e por isso um alerta pode não chegar ou chegar tarde. O app mostra "offline" ou "sem leitura" quando não consegue confirmar o estado, e isso não significa que a criança não está lá.',
          'A temperatura, quando medida, tem margem de erro do sensor (cerca de ± 2 °C).',
        ],
      },
      {
        titulo: 'Uso adequado',
        paragrafos: [
          'Não use o InfasCare para monitorar pessoas sem autorização, nem tente acessar dados de outras famílias ou alterar o funcionamento do serviço.',
        ],
      },
      {
        titulo: 'Encerramento',
        paragrafos: [
          'Você pode excluir sua conta a qualquer momento em Configurações › Privacidade. A exclusão apaga os dados descritos na página "Retenção e exclusão".',
        ],
      },
      {
        titulo: 'Foro e lei aplicável',
        paragrafos: ['Lei brasileira. [PENDENTE: foro e demais cláusulas contratuais, a definir com apoio jurídico.]'],
      },
    ],
  },
  {
    id: 'tratamento',
    titulo: 'Tratamento de dados pessoais',
    resumo: 'Para cada dado: finalidade, onde fica, quem acessa e por quanto tempo.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO] },
      {
        titulo: 'Resumo por dado',
        paragrafos: [
          '• Nome, e-mail, telefone, CPF · identificar o responsável · Firebase Authentication e Firestore · só você · até você excluir a conta.',
          '• Dados da criança · identificar a criança no app · Firestore · só você · até você excluir a criança ou a conta.',
          '• Presença, sensor, sinal, MAC, firmware · mostrar o estado da cadeirinha · Firestore · só você · até você excluir o dispositivo ou a conta.',
          '• Eventos de presença e alertas · histórico e avisos · Firestore · só você · até você excluir ou excluir a conta.',
          '• Responsáveis cadastrados e consentimento · enviar alertas a quem você escolher · Firestore · só você · até você remover o responsável ou excluir a conta.',
          '• Token de notificação · entregar alertas no aparelho · Firestore · só você e o serviço de envio · até você desativar as notificações ou excluir a conta.',
          '• Localização do celular · mostrar na tela e guardar o último local de detecção Bluetooth · fica só no aparelho · não é compartilhada.',
          '• Bluetooth (sinal da cadeirinha) · estimar proximidade · não é gravado · não é compartilhado.',
        ],
      },
      {
        titulo: 'Medidas de segurança',
        paragrafos: [
          'Cada família só acessa os próprios dados, por regras de segurança do banco de dados vinculadas à sua conta. A comunicação usa HTTPS.',
          'Nenhum sistema é totalmente imune a falhas. Em caso de incidente de segurança que possa causar risco relevante, comunicaremos você e a ANPD, conforme o art. 48 da LGPD.',
        ],
      },
    ],
  },
  {
    id: 'compartilhamento',
    titulo: 'Compartilhamento com terceiros',
    resumo: 'Quais serviços de terceiros processam dados do app.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO] },
      {
        titulo: 'Quem recebe dados',
        paragrafos: [
          '• Google Firebase (Authentication, Cloud Firestore, Cloud Functions): guarda sua conta e os dados do app e executa o envio de alertas.',
          '• Serviço de notificações push da Expo (que entrega por FCM/APNs): recebe o token do aparelho e o texto do alerta para entregá-lo.',
          '• Apple Maps / Google Maps: exibem o mapa na tela de Localização, no aparelho.',
          '• Google Gemini (API de IA): só quando você toca em "Gerar Análise com IA" no Histórico, recebe um resumo anonimizado do período (horários, tipos de evento/alerta e temperaturas) para gerar o relatório. Não enviamos nome, e-mail, CPF, telefone, uid, identificador do dispositivo nem localização.',
          'Não vendemos dados e não compartilhamos dados de crianças com anunciantes.',
        ],
      },
      {
        titulo: 'Transferência internacional',
        paragrafos: [
          `Esses serviços podem processar dados fora do Brasil (LGPD, art. 33). Região escolhida no Firebase: ${PENDENTE.regiaoDados}.`,
        ],
      },
      {
        titulo: 'SMS e WhatsApp',
        paragrafos: ['Ainda não disponíveis. Se forem adicionados, este documento será atualizado antes e o provedor será informado aqui.'],
      },
    ],
  },
  {
    id: 'retencao',
    titulo: 'Retenção e exclusão de dados',
    resumo: 'Por quanto tempo guardamos e o que acontece ao excluir a conta.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO] },
      {
        titulo: 'Enquanto sua conta existir',
        paragrafos: ['Guardamos os dados para o app funcionar. Você pode apagar crianças, dispositivos, responsáveis e alertas a qualquer momento.'],
      },
      {
        titulo: 'Ao excluir a conta',
        paragrafos: [
          'No app, em Configurações › Privacidade › Excluir minha conta, apagamos: seu cadastro, as crianças, os dispositivos, os responsáveis cadastrados, os alertas, os eventos de presença, o histórico de notificações e os tokens de notificação. Em seguida a conta de acesso é removida.',
          'Mantemos apenas o registro do seu pedido de exclusão (data e tipo), para comprovar que atendemos o pedido, conforme obrigações legais. [PENDENTE: prazo de guarda desse registro, a definir com apoio jurídico.]',
          'A cadeirinha (ESP32) continua ligada fisicamente, mas deixa de enviar dados quando a conta é apagada.',
          'Cópias técnicas de segurança do provedor podem levar um período adicional para desaparecer. [PENDENTE: confirmar prazo com o provedor.]',
        ],
      },
    ],
  },
  {
    id: 'titulares',
    titulo: 'Canal para solicitações dos titulares',
    resumo: 'Como pedir acesso, correção, exclusão e outros direitos.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO] },
      {
        titulo: 'Como pedir',
        paragrafos: [
          'No app: Configurações › Privacidade › Fazer uma solicitação. Escolha o tipo (acesso, correção, exclusão, revogação de consentimento, informações sobre tratamento, portabilidade ou contato) e descreva o pedido. Ele fica registrado e você acompanha o andamento na mesma tela.',
          `Fora do app: ${PENDENTE.contatoPrivacidade}.`,
        ],
      },
      {
        titulo: 'Pedidos que você resolve na hora',
        paragrafos: ['Exportar seus dados e excluir a conta são feitos diretamente no app, sem esperar resposta.'],
      },
      {
        titulo: 'Prazo e atendimento',
        paragrafos: [
          'A confirmação de existência ou o acesso, quando pedidos em formato completo, são respondidos em até 15 dias (LGPD, art. 19).',
          '[PENDENTE: nomear a pessoa/equipe responsável por atender os pedidos e acompanhar o painel de solicitações.]',
        ],
      },
    ],
  },
  {
    id: 'cookies',
    titulo: 'Cookies e rastreadores',
    resumo: 'O app não usa cookies de publicidade nem ferramentas de análise.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO] },
      {
        titulo: 'O que o aplicativo usa',
        paragrafos: [
          'O InfasCare é um aplicativo, não um site, e não usa cookies.',
          'Não há ferramentas de análise de uso, pixels, publicidade comportamental ou SDKs de rastreamento de terceiros.',
          'Para funcionar, o app guarda no próprio aparelho: sua sessão de login e suas preferências (tema, idioma, som e vibração).',
          'Se no futuro adicionarmos alguma ferramenta de análise, ela só será ativada com o seu consentimento e este aviso será atualizado antes.',
        ],
      },
    ],
  },
  {
    id: 'reembolso',
    titulo: 'Política de reembolso',
    resumo: 'Ainda não há cobrança definida.',
    secoes: [
      { titulo: 'Aviso', paragrafos: [AVISO_RASCUNHO] },
      {
        titulo: 'Situação atual',
        paragrafos: [
          'O InfasCare ainda não tem venda ou cobrança definida, então não há regras de reembolso em vigor.',
          '[PENDENTE: se houver venda do produto ou assinatura, definir prazos e condições (incluindo o direito de arrependimento do Código de Defesa do Consumidor) com apoio jurídico.]',
        ],
      },
    ],
  },
  {
    id: 'institucional',
    titulo: 'Informações institucionais',
    resumo: 'Quem está por trás do InfasCare.',
    secoes: [
      {
        titulo: 'Responsável',
        paragrafos: [
          `Razão social: ${PENDENTE.razaoSocial}`,
          `CNPJ: ${PENDENTE.cnpj}`,
          `Endereço: ${PENDENTE.endereco}`,
          `Representante legal: ${PENDENTE.representante}`,
          `Contato de privacidade: ${PENDENTE.contatoPrivacidade}`,
          'Os campos acima não foram preenchidos porque ainda não existem informações oficiais neste projeto.',
        ],
      },
      {
        titulo: 'Créditos e licenças',
        paragrafos: [
          'O app usa bibliotecas de código aberto (React Native, Expo, Firebase SDK, entre outras) sob suas respectivas licenças. A lista completa está em docs/CREDITOS-E-LICENCAS.md, no código-fonte.',
          'Fontes: Poppins (licença SIL Open Font License).',
          '[PENDENTE: confirmar a origem e a licença das imagens e ilustrações em assets/.]',
        ],
      },
    ],
  },
];

export function obterDocumento(id: string | undefined): DocumentoLegal | undefined {
  return DOCUMENTOS.find((d) => d.id === id);
}
