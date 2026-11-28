const GEMINI_MODELS_PREFERIDOS = [
  'gemini-3.8-flash-lite',
  'gemini-3.8-flash',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
] as const;

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'] as const;

const TERMOS_MODELO_BLOQUEADOS = [
  'tts',
  'audio',
  'image',
  'vision',
  'live',
  'embedding',
  'aqa',
  'robotics',
  'computer-use',
];

const LIMITE_TERMICO_FIRMWARE_C = 35; // TEMP_HIGH_C definido em InfasCare_IoT.ino
const TIMEOUT_POR_TENTATIVA_MS = 14000;

export type IdiomaIA = 'pt' | 'en' | 'es';

const LOCALE_IA: Record<IdiomaIA, string> = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' };
const NOME_IDIOMA_PROMPT: Record<IdiomaIA, string> = {
  pt: 'português do Brasil',
  en: 'English',
  es: 'español',
};

/** Textos gerados localmente (fallback e valores padrão), nos 3 idiomas do app. */
const TXT_IA = {
  pt: {
    dias: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
    periodoPadrao: 'Período selecionado',
    periodoCurto: 'selecionado',
    noturno: 'período noturno/madrugada',
    fimSemana: 'uso em fim de semana fora do padrão de dias úteis',
    horarioRaro: 'faixa horária rara no histórico',
    permanencia: (d: number, m: number) => `permanência prolongada de ${d} min (média habitual: ${m} min)`,
    resumoPadrao: 'Análise concluída com base nos registros disponíveis.',
    rotinaPadrao: 'Padrão de uso em formação com base nos eventos recentes.',
    motorLocal: 'Análise Inteligente',
    motorGemini: 'Gemini IA',
    motorLlama: 'Llama IA',
    termicos: (n: number, max: any) => `Foram registrados ${n} alerta(s) térmico(s), com máxima de ${max} °C.`,
    semTermicos: 'Não houve ocorrências térmicas críticas registradas no período analisado.',
    tempoMedio: (m: number) => ` O tempo médio de permanência na cadeirinha foi de ${m} min.`,
    resumoComDados: (per: string, n: number, term: string, tempo: string) =>
      `No período (${per}), foram detectadas ${n} presenças na cadeirinha. ${term}${tempo}`,
    resumoSemDados: (per: string, term: string) =>
      `Ainda há poucos registros de presença no período (${per}). ${term}`,
    rotinaComFaixas: (f: string, pct: any) => `Concentração principal de uso nas faixas de ${f}, com ${pct}% dos registros em dias úteis.`,
    rotinaEmFormacao: 'Rotina ainda em consolidação: o sistema está mapeando os horários mais frequentes conforme novos trajetos são registrados.',
    incomum: (dia: string, h: string, motivo: string) => `${dia} às ${h} — ${motivo}.`,
    prevTermico: (max: any, lim: number) => `Temperatura interna atingiu ${max} °C (acima do limite de ${lim} °C). Verifique a ventilação antes de acomodar a criança.`,
    prevDesvio: 'Foram identificados deslocamentos fora da faixa horária habitual. Mudanças de rotina aumentam o risco de distração ao estacionar.',
    prevBluetooth: 'Mantenha o Bluetooth e as notificações ativas para receber alertas imediatos de afastamento com criança na cadeirinha.',
    padraoCiclos: (n: number) => `Total de ${n} ciclos de presença monitorados pelo sensor de pressão (FSR).`,
    padraoPico: (f: string) => `Horários de pico identificados: ${f}.`,
    padraoDuracao: (m: number) => `Duração média por trajeto: ${m} minutos.`,
    rec1: 'Crie o hábito de deixar um objeto pessoal (bolsa, mochila ou celular) próximo à cadeirinha no banco traseiro.',
    rec2: 'Ao alterar quem leva ou busca a criança, confirme o status de ausência no aplicativo logo após o desembarque.',
  },
  en: {
    dias: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    periodoPadrao: 'Selected period',
    periodoCurto: 'selected',
    noturno: 'night/early-morning period',
    fimSemana: 'weekend use outside the weekday pattern',
    horarioRaro: 'rare time slot in the history',
    permanencia: (d: number, m: number) => `prolonged stay of ${d} min (usual average: ${m} min)`,
    resumoPadrao: 'Analysis completed based on the available records.',
    rotinaPadrao: 'Usage pattern still forming based on recent events.',
    motorLocal: 'Smart Analysis',
    motorGemini: 'Gemini AI',
    motorLlama: 'Llama AI',
    termicos: (n: number, max: any) => `${n} thermal alert(s) were recorded, with a maximum of ${max} °C.`,
    semTermicos: 'No critical thermal events were recorded in the analyzed period.',
    tempoMedio: (m: number) => ` The average time spent in the car seat was ${m} min.`,
    resumoComDados: (per: string, n: number, term: string, tempo: string) =>
      `In the period (${per}), ${n} presences were detected in the car seat. ${term}${tempo}`,
    resumoSemDados: (per: string, term: string) =>
      `There are still few presence records in the period (${per}). ${term}`,
    rotinaComFaixas: (f: string, pct: any) => `Main usage concentrated in the ${f} time slots, with ${pct}% of records on weekdays.`,
    rotinaEmFormacao: 'Routine still consolidating: the system is mapping the most frequent times as new trips are recorded.',
    incomum: (dia: string, h: string, motivo: string) => `${dia} at ${h} — ${motivo}.`,
    prevTermico: (max: any, lim: number) => `Interior temperature reached ${max} °C (above the ${lim} °C limit). Check the ventilation before seating the child.`,
    prevDesvio: 'Trips outside the usual time range were identified. Routine changes increase the risk of distraction when parking.',
    prevBluetooth: 'Keep Bluetooth and notifications on to receive immediate alerts when you move away with a child in the car seat.',
    padraoCiclos: (n: number) => `A total of ${n} presence cycles monitored by the pressure sensor (FSR).`,
    padraoPico: (f: string) => `Peak times identified: ${f}.`,
    padraoDuracao: (m: number) => `Average duration per trip: ${m} minutes.`,
    rec1: 'Build the habit of leaving a personal item (bag, backpack or phone) next to the car seat in the back seat.',
    rec2: 'When someone different drops off or picks up the child, confirm the absence status in the app right after getting out.',
  },
  es: {
    dias: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    periodoPadrao: 'Período seleccionado',
    periodoCurto: 'seleccionado',
    noturno: 'período nocturno/madrugada',
    fimSemana: 'uso en fin de semana fuera del patrón de días laborables',
    horarioRaro: 'franja horaria poco frecuente en el historial',
    permanencia: (d: number, m: number) => `permanencia prolongada de ${d} min (promedio habitual: ${m} min)`,
    resumoPadrao: 'Análisis completado con base en los registros disponibles.',
    rotinaPadrao: 'Patrón de uso en formación según los eventos recientes.',
    motorLocal: 'Análisis Inteligente',
    motorGemini: 'Gemini IA',
    motorLlama: 'Llama IA',
    termicos: (n: number, max: any) => `Se registraron ${n} alerta(s) térmica(s), con máxima de ${max} °C.`,
    semTermicos: 'No hubo eventos térmicos críticos registrados en el período analizado.',
    tempoMedio: (m: number) => ` El tiempo promedio de permanencia en la silla fue de ${m} min.`,
    resumoComDados: (per: string, n: number, term: string, tempo: string) =>
      `En el período (${per}), se detectaron ${n} presencias en la silla. ${term}${tempo}`,
    resumoSemDados: (per: string, term: string) =>
      `Aún hay pocos registros de presencia en el período (${per}). ${term}`,
    rotinaComFaixas: (f: string, pct: any) => `Uso concentrado principalmente en las franjas de ${f}, con ${pct}% de los registros en días laborables.`,
    rotinaEmFormacao: 'Rutina aún en consolidación: el sistema está mapeando los horarios más frecuentes a medida que se registran nuevos trayectos.',
    incomum: (dia: string, h: string, motivo: string) => `${dia} a las ${h} — ${motivo}.`,
    prevTermico: (max: any, lim: number) => `La temperatura interna alcanzó ${max} °C (por encima del límite de ${lim} °C). Verifica la ventilación antes de acomodar al niño.`,
    prevDesvio: 'Se identificaron desplazamientos fuera del horario habitual. Los cambios de rutina aumentan el riesgo de distracción al estacionar.',
    prevBluetooth: 'Mantén el Bluetooth y las notificaciones activos para recibir alertas inmediatas de alejamiento con un niño en la silla.',
    padraoCiclos: (n: number) => `Total de ${n} ciclos de presencia monitoreados por el sensor de presión (FSR).`,
    padraoPico: (f: string) => `Horarios pico identificados: ${f}.`,
    padraoDuracao: (m: number) => `Duración promedio por trayecto: ${m} minutos.`,
    rec1: 'Crea el hábito de dejar un objeto personal (bolso, mochila o celular) junto a la silla en el asiento trasero.',
    rec2: 'Al cambiar quién lleva o recoge al niño, confirma el estado de ausencia en la app justo después de bajar.',
  },
} as const;

export type StatusSegurancaIA = 'Seguro' | 'Atenção' | 'Crítico';

export interface MetricasGraficoIA {
  mediaTemperatura: number | null;
  maximaTemperatura: number | null;
  totalAlertas: number;
  totalAlertasTermicos: number;
  totalEventosPresenca: number;
  tempoMedioPermanenciaMin: number | null;
  temperaturaAtual: number | null;
}

export interface ResultadoAnaliseIA {
  statusGeral: StatusSegurancaIA;
  pontuacaoSeguranca: number;
  resumoRelatorio: string;
  rotinaHabitual: string;
  horariosIncomuns: string[];
  alertasPreventivos: string[];
  padroesIdentificados: string[];
  recomendacoes: string[];
  metricasGrafico: MetricasGraficoIA;
  geradoEm: string;
}

export interface EntradaAnaliseIA {
  eventos: Record<string, any>[];
  alertas: Record<string, any>[];
  temperaturaAtual?: number | null;
  periodoLabel?: string;
  /** Idioma do app: define o idioma dos textos gerados. Padrão: 'pt'. */
  idioma?: IdiomaIA;
}

function normalizarTimestampMs(item: Record<string, any>): number | null {
  const bruto = item?.quando ?? item?.timestamp ?? item?.createdAt ?? item?.dataHora;
  if (typeof bruto === 'number' && !Number.isNaN(bruto)) {
    return bruto < 1e12 ? bruto * 1000 : bruto;
  }
  if (bruto && typeof bruto === 'object' && typeof bruto.toMillis === 'function') {
    return bruto.toMillis();
  }
  if (typeof bruto === 'string') {
    const parsed = Date.parse(bruto);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

function extrairTemperaturaAlerta(alerta: Record<string, any>): number | null {
  const direto = alerta?.temperatura ?? alerta?.temperature;
  if (typeof direto === 'number' && !Number.isNaN(direto) && direto > -10 && direto < 90) {
    return direto;
  }

  const texto = `${alerta?.titulo ?? alerta?.title ?? ''} ${alerta?.descricao ?? alerta?.description ?? ''}`;
  const matchGraus = texto.match(/(\d+(?:[.,]\d+)?)\s*°\s*C\b/i);
  const matchTemp = texto.match(/temperatura[^\d]*(\d+(?:[.,]\d+)?)/i);
  const encontrado = matchGraus?.[1] ?? matchTemp?.[1];

  if (!encontrado) return null;
  const valor = parseFloat(encontrado.replace(',', '.'));
  if (Number.isNaN(valor) || valor <= -10 || valor >= 90) return null;
  return valor;
}

function ehAlertaTermico(alerta: Record<string, any>): boolean {
  const tipo = String(alerta?.tipo ?? alerta?.type ?? '').toLowerCase();
  return tipo.includes('temperatura') || extrairTemperaturaAlerta(alerta) !== null;
}

function ehEventoPresenca(evento: Record<string, any>): boolean | null {
  if (typeof evento?.presente === 'boolean') return evento.presente;
  if (typeof evento?.presence === 'boolean') return evento.presence;
  const tipo = String(evento?.tipo ?? evento?.type ?? '').toLowerCase();
  if (tipo.includes('presen') || tipo === 'entrada') return true;
  if (tipo.includes('ausen') || tipo === 'saida' || tipo === 'saída') return false;
  return null;
}

function calcularSessoesPresenca(eventos: Record<string, any>[]) {
  const ordenados = eventos
    .map((ev) => ({ ts: normalizarTimestampMs(ev), presente: ehEventoPresenca(ev) }))
    .filter((item): item is { ts: number; presente: boolean } => item.ts !== null && item.presente !== null)
    .sort((a, b) => a.ts - b.ts);

  const sessoes: { inicioMs: number; duracaoMin: number }[] = [];
  let inicioPresenca: number | null = null;

  for (const item of ordenados) {
    if (item.presente && inicioPresenca === null) {
      inicioPresenca = item.ts;
    } else if (!item.presente && inicioPresenca !== null) {
      const diffMin = (item.ts - inicioPresenca) / 60000;
      if (diffMin >= 0.1 && diffMin <= 720) {
        sessoes.push({ inicioMs: inicioPresenca, duracaoMin: Math.round(diffMin * 10) / 10 });
      }
      inicioPresenca = null;
    }
  }

  return sessoes;
}

function calcularTempoMedioPermanencia(eventos: Record<string, any>[]): number | null {
  const sessoes = calcularSessoesPresenca(eventos);
  if (sessoes.length === 0) return null;
  const soma = sessoes.reduce((acc, s) => acc + s.duracaoMin, 0);
  return Math.round((soma / sessoes.length) * 10) / 10;
}

function analisarRotinaEHorariosIncomuns(
  eventos: Record<string, any>[],
  tempoMedioMin: number | null,
  idioma: IdiomaIA = 'pt'
) {
  const X = TXT_IA[idioma];
  const presencasTs = eventos
    .filter((ev) => ehEventoPresenca(ev) === true)
    .map(normalizarTimestampMs)
    .filter((ts): ts is number => ts !== null);

  if (presencasTs.length === 0) {
    return {
      faixasHabituais: [] as string[],
      proporcaoDiasUteisPct: null as number | null,
      desviosDetectados: [] as { horario: string; diaSemana: string; motivo: string }[],
    };
  }

  const contagemPorHora: Record<number, number> = {};
  let diasUteis = 0;

  for (const ts of presencasTs) {
    const d = new Date(ts);
    const hora = d.getHours();
    const diaSemana = d.getDay();
    contagemPorHora[hora] = (contagemPorHora[hora] || 0) + 1;
    if (diaSemana >= 1 && diaSemana <= 5) diasUteis++;
  }

  const total = presencasTs.length;
  const proporcaoDiasUteisPct = Math.round((diasUteis / total) * 100);

  const faixasHabituais = Object.entries(contagemPorHora)
    .filter(([, qtd]) => qtd / total >= 0.2)
    .sort((a, b) => b[1] - a[1])
    .map(([hora, qtd]) => `${String(hora).padStart(2, '0')}h (${Math.round((qtd / total) * 100)}%)`);

  const nomesDias = X.dias;
  const desviosDetectados: { horario: string; diaSemana: string; motivo: string }[] = [];

  for (const ts of presencasTs) {
    const d = new Date(ts);
    const hora = d.getHours();
    const diaSemana = d.getDay();
    const freqHora = (contagemPorHora[hora] || 0) / total;
    const ehMadrugada = hora >= 22 || hora <= 5;
    const ehFimDeSemanaAtipico = (diaSemana === 0 || diaSemana === 6) && proporcaoDiasUteisPct >= 80;
    const ehHorarioRaro = total >= 5 && freqHora < 0.15;

    if (ehMadrugada || ehFimDeSemanaAtipico || ehHorarioRaro) {
      const motivos: string[] = [];
      if (ehMadrugada) motivos.push(X.noturno);
      if (ehFimDeSemanaAtipico) motivos.push(X.fimSemana);
      if (ehHorarioRaro) motivos.push(X.horarioRaro);

      desviosDetectados.push({
        horario: `${String(hora).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
        diaSemana: nomesDias[diaSemana],
        motivo: motivos.join(', '),
      });
    }
  }

  if (tempoMedioMin !== null && tempoMedioMin > 0) {
    const sessoes = calcularSessoesPresenca(eventos);
    for (const s of sessoes) {
      if (s.duracaoMin > tempoMedioMin * 1.5 && s.duracaoMin - tempoMedioMin >= 5) {
        const d = new Date(s.inicioMs);
        desviosDetectados.push({
          horario: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
          diaSemana: nomesDias[d.getDay()],
          motivo: X.permanencia(s.duracaoMin, tempoMedioMin),
        });
      }
    }
  }

  return {
    faixasHabituais,
    proporcaoDiasUteisPct,
    desviosDetectados: desviosDetectados.slice(0, 6),
  };
}

export function calcularMetricasLocais(entrada: EntradaAnaliseIA): MetricasGraficoIA {
  const { eventos = [], alertas = [], temperaturaAtual = null } = entrada;

  const tempsAlertas = alertas
    .map(extrairTemperaturaAlerta)
    .filter((t): t is number => t !== null);

  const mediaTemperatura =
    tempsAlertas.length > 0
      ? Math.round((tempsAlertas.reduce((acc, v) => acc + v, 0) / tempsAlertas.length) * 10) / 10
      : null;

  const maximaTemperatura =
    tempsAlertas.length > 0 ? Math.round(Math.max(...tempsAlertas) * 10) / 10 : null;

  const atualValida =
    typeof temperaturaAtual === 'number' &&
    Number.isFinite(temperaturaAtual) &&
    temperaturaAtual > -10 &&
    temperaturaAtual < 90
      ? Math.round(temperaturaAtual * 10) / 10
      : null;

  return {
    mediaTemperatura,
    maximaTemperatura,
    totalAlertas: alertas.length,
    totalAlertasTermicos: alertas.filter(ehAlertaTermico).length,
    totalEventosPresenca: eventos.filter((ev) => ehEventoPresenca(ev) === true).length,
    tempoMedioPermanenciaMin: calcularTempoMedioPermanencia(eventos),
    temperaturaAtual: atualValida,
  };
}

function resumirDadosAnonimizados(entrada: EntradaAnaliseIA, metricas: MetricasGraficoIA) {
  const distribuicaoPorHora: Record<string, number> = {};

  for (const ev of entrada.eventos || []) {
    const ts = normalizarTimestampMs(ev);
    if (ts !== null) {
      const hora = new Date(ts).getHours();
      const faixa = `${String(hora).padStart(2, '0')}h`;
      distribuicaoPorHora[faixa] = (distribuicaoPorHora[faixa] || 0) + 1;
    }
  }

  const amostraAlertas = (entrada.alertas || []).slice(0, 10).map((al) => {
    const ts = normalizarTimestampMs(al);
    return {
      tipo: String(al?.tipo ?? al?.type ?? 'alerta'),
      horario: ts ? new Date(ts).toISOString() : 'desconhecido',
      temperaturaC: extrairTemperaturaAlerta(al),
    };
  });

  const idioma: IdiomaIA = entrada.idioma ?? 'pt';
  const analiseRotina = analisarRotinaEHorariosIncomuns(
    entrada.eventos || [],
    metricas.tempoMedioPermanenciaMin,
    idioma
  );

  return {
    periodo: entrada.periodoLabel ?? TXT_IA[idioma].periodoPadrao,
    limiteCriticoC: LIMITE_TERMICO_FIRMWARE_C,
    metricas,
    rotinaEHorarios: analiseRotina,
    eventosPorHora: distribuicaoPorHora,
    alertasRecentes: amostraAlertas,
  };
}

async function fetchComTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function modeloGeminiEhTextoValido(nomeModelo: string): boolean {
  const lower = nomeModelo.toLowerCase();
  if (!lower.includes('gemini')) return false;
  return !TERMOS_MODELO_BLOQUEADOS.some((termo) => lower.includes(termo));
}

async function descobrirModelosGeminiTexto(apiKey: string): Promise<string[]> {
  try {
    const res = await fetchComTimeout(
      `${GEMINI_BASE_URL}?key=${encodeURIComponent(apiKey)}`,
      { method: 'GET' },
      8000
    );
    if (!res.ok) return [];
    const json = await res.json();
    const models: any[] = Array.isArray(json?.models) ? json.models : [];
    return models
      .filter(
        (m) =>
          typeof m?.name === 'string' &&
          modeloGeminiEhTextoValido(m.name) &&
          Array.isArray(m?.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => String(m.name).replace(/^models\//, ''))
      .sort((a, b) => {
        const aFlash = a.includes('flash') ? 0 : 1;
        const bFlash = b.includes('flash') ? 0 : 1;
        return aFlash - bFlash;
      });
  } catch {
    return [];
  }
}

function normalizarResultadoIA(
  parsed: any,
  metricas: MetricasGraficoIA,
  origemMotor: string,
  idioma: IdiomaIA = 'pt'
): ResultadoAnaliseIA {
  const X = TXT_IA[idioma];
  const statusValidos: StatusSegurancaIA[] = ['Seguro', 'Atenção', 'Crítico'];
  const statusGeral: StatusSegurancaIA = statusValidos.includes(parsed?.statusGeral)
    ? parsed.statusGeral
    : 'Atenção';

  const pontuacaoBruta = Number(parsed?.pontuacaoSeguranca);
  const pontuacaoSeguranca = Number.isNaN(pontuacaoBruta)
    ? 85
    : Math.max(0, Math.min(100, Math.round(pontuacaoBruta)));

  const horaAtual = new Date().toLocaleTimeString(LOCALE_IA[idioma], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    statusGeral,
    pontuacaoSeguranca,
    resumoRelatorio: String(
      parsed?.resumoRelatorio || X.resumoPadrao
    ),
    rotinaHabitual: String(
      parsed?.rotinaHabitual || X.rotinaPadrao
    ),
    horariosIncomuns: Array.isArray(parsed?.horariosIncomuns)
      ? parsed.horariosIncomuns.map(String).slice(0, 4)
      : [],
    alertasPreventivos: Array.isArray(parsed?.alertasPreventivos)
      ? parsed.alertasPreventivos.map(String).slice(0, 4)
      : [],
    padroesIdentificados: Array.isArray(parsed?.padroesIdentificados)
      ? parsed.padroesIdentificados.map(String).slice(0, 4)
      : [],
    recomendacoes: Array.isArray(parsed?.recomendacoes)
      ? parsed.recomendacoes.map(String).slice(0, 4)
      : [],
    metricasGrafico: metricas,
    geradoEm: `${horaAtual} • ${origemMotor}`,
  };
}

async function tentarGemini(
  apiKey: string,
  promptSistema: string,
  resumoAnonimo: object,
  metricas: MetricasGraficoIA,
  idioma: IdiomaIA = 'pt'
): Promise<ResultadoAnaliseIA | null> {
  const corpo = JSON.stringify({
    systemInstruction: { parts: [{ text: promptSistema }] },
    contents: [
      {
        role: 'user',
        parts: [{ text: JSON.stringify(resumoAnonimo) }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          statusGeral: { type: 'STRING', enum: ['Seguro', 'Atenção', 'Crítico'] },
          pontuacaoSeguranca: { type: 'INTEGER' },
          resumoRelatorio: { type: 'STRING' },
          rotinaHabitual: { type: 'STRING' },
          horariosIncomuns: { type: 'ARRAY', items: { type: 'STRING' } },
          alertasPreventivos: { type: 'ARRAY', items: { type: 'STRING' } },
          padroesIdentificados: { type: 'ARRAY', items: { type: 'STRING' } },
          recomendacoes: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: [
          'statusGeral',
          'pontuacaoSeguranca',
          'resumoRelatorio',
          'rotinaHabitual',
          'horariosIncomuns',
          'alertasPreventivos',
          'padroesIdentificados',
          'recomendacoes',
        ],
      },
    },
  });

  const candidatos: string[] = [...GEMINI_MODELS_PREFERIDOS];

  for (let i = 0; i < candidatos.length; i++) {
    const modelo = candidatos[i];
    if (!modeloGeminiEhTextoValido(modelo)) continue;

    try {
      const url = `${GEMINI_BASE_URL}/${modelo}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetchComTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: corpo,
        },
        TIMEOUT_POR_TENTATIVA_MS
      );

      if (res.ok) {
        const data = await res.json();
        const textoJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textoJson) {
          const parsed = JSON.parse(textoJson);
          return normalizarResultadoIA(parsed, metricas, TXT_IA[idioma].motorGemini, idioma);
        }
      }
    } catch {
      // Ignora falha individual deste modelo e passa imediatamente para o próximo
    }

    if (i === GEMINI_MODELS_PREFERIDOS.length - 1) {
      const descobertos = await descobrirModelosGeminiTexto(apiKey);
      for (const m of descobertos) {
        if (!candidatos.includes(m)) candidatos.push(m);
      }
    }
  }

  return null;
}

async function tentarGroq(
  groqKey: string,
  promptSistema: string,
  resumoAnonimo: object,
  metricas: MetricasGraficoIA,
  idioma: IdiomaIA = 'pt'
): Promise<ResultadoAnaliseIA | null> {
  const promptJson = [
    promptSistema,
    'Responda APENAS com um JSON válido com as chaves:',
    'statusGeral ("Seguro" | "Atenção" | "Crítico"), pontuacaoSeguranca (0-100), resumoRelatorio (string), rotinaHabitual (string), horariosIncomuns (string[]), alertasPreventivos (string[]), padroesIdentificados (string[]), recomendacoes (string[]).',
  ].join(' ');

  for (const modelo of GROQ_MODELS) {
    try {
      const res = await fetchComTimeout(
        GROQ_CHAT_URL,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: modelo,
            temperature: 0.2,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: promptJson },
              { role: 'user', content: JSON.stringify(resumoAnonimo) },
            ],
          }),
        },
        TIMEOUT_POR_TENTATIVA_MS
      );

      if (res.ok) {
        const data = await res.json();
        const textoJson = data?.choices?.[0]?.message?.content;
        if (textoJson) {
          const parsed = JSON.parse(textoJson);
          return normalizarResultadoIA(parsed, metricas, TXT_IA[idioma].motorLlama, idioma);
        }
      }
    } catch {
      // Passa para o próximo modelo ou camada local
    }
  }

  return null;
}

function gerarAnaliseLocalFallback(
  entrada: EntradaAnaliseIA,
  metricas: MetricasGraficoIA
): ResultadoAnaliseIA {
  const idioma: IdiomaIA = entrada.idioma ?? 'pt';
  const X = TXT_IA[idioma];
  const analiseRotina = analisarRotinaEHorariosIncomuns(
    entrada.eventos || [],
    metricas.tempoMedioPermanenciaMin,
    idioma
  );

  const temAlertaTermico =
    metricas.totalAlertasTermicos > 0 ||
    (metricas.maximaTemperatura !== null && metricas.maximaTemperatura >= LIMITE_TERMICO_FIRMWARE_C);

  const temDesvios = analiseRotina.desviosDetectados.length > 0;

  let statusGeral: StatusSegurancaIA = 'Seguro';
  let pontuacaoSeguranca = 95;

  if (temAlertaTermico) {
    statusGeral = 'Crítico';
    pontuacaoSeguranca = 58;
  } else if (temDesvios || metricas.totalAlertas > 0) {
    statusGeral = 'Atenção';
    pontuacaoSeguranca = 82;
  } else if (metricas.totalEventosPresenca === 0) {
    statusGeral = 'Seguro';
    pontuacaoSeguranca = 90;
  }

  const resumoTermico =
    metricas.totalAlertasTermicos > 0
      ? X.termicos(metricas.totalAlertasTermicos, metricas.maximaTemperatura)
      : X.semTermicos;

  const resumoTempo =
    metricas.tempoMedioPermanenciaMin !== null
      ? X.tempoMedio(metricas.tempoMedioPermanenciaMin)
      : '';

  const periodoTxt = entrada.periodoLabel ?? X.periodoCurto;

  const resumoRelatorio =
    metricas.totalEventosPresenca > 0
      ? X.resumoComDados(periodoTxt, metricas.totalEventosPresenca, resumoTermico, resumoTempo)
      : X.resumoSemDados(periodoTxt, resumoTermico);

  const rotinaHabitual =
    analiseRotina.faixasHabituais.length > 0
      ? X.rotinaComFaixas(analiseRotina.faixasHabituais.join(', '), analiseRotina.proporcaoDiasUteisPct)
      : X.rotinaEmFormacao;

  const horariosIncomuns = analiseRotina.desviosDetectados.map(
    (d) => X.incomum(d.diaSemana, d.horario, d.motivo)
  );

  const alertasPreventivos: string[] = [];
  if (temAlertaTermico) {
    alertasPreventivos.push(X.prevTermico(metricas.maximaTemperatura, LIMITE_TERMICO_FIRMWARE_C));
  }
  if (temDesvios) {
    alertasPreventivos.push(X.prevDesvio);
  }
  alertasPreventivos.push(X.prevBluetooth);

  const padroesIdentificados: string[] = [X.padraoCiclos(metricas.totalEventosPresenca)];
  if (analiseRotina.faixasHabituais.length > 0) {
    padroesIdentificados.push(X.padraoPico(analiseRotina.faixasHabituais.join(', ')));
  }
  if (metricas.tempoMedioPermanenciaMin !== null) {
    padroesIdentificados.push(X.padraoDuracao(metricas.tempoMedioPermanenciaMin));
  }

  const recomendacoes = [X.rec1, X.rec2];

  return normalizarResultadoIA(
    {
      statusGeral,
      pontuacaoSeguranca,
      resumoRelatorio,
      rotinaHabitual,
      horariosIncomuns,
      alertasPreventivos,
      padroesIdentificados,
      recomendacoes,
    },
    metricas,
    X.motorLocal,
    idioma
  );
}

export async function gerarAnaliseHistoricoIA(entrada: EntradaAnaliseIA): Promise<ResultadoAnaliseIA> {
  const metricas = calcularMetricasLocais(entrada);
  const idioma: IdiomaIA = entrada.idioma ?? 'pt';
  const resumoAnonimo = resumirDadosAnonimizados(entrada, metricas);

  const promptSistema = [
    'Você é a IA de segurança infantil do InfasCare IoT (cadeirinha automotiva).',
    `O ESP32 dispara alerta térmico crítico a partir de ${LIMITE_TERMICO_FIRMWARE_C} °C.`,
    `Responda de forma breve (1 frase por item) em ${NOME_IDIOMA_PROMPT[idioma]} com: rotina habitual, horários incomuns de rotinaEHorarios.desviosDetectados e alertas preventivos para evitar esquecimento infantil.`,
    `IMPORTANTE: escreva TODOS os textos do JSON em ${NOME_IDIOMA_PROMPT[idioma]} (os valores de statusGeral continuam exatamente "Seguro", "Atenção" ou "Crítico").`,
    'Se totalAlertasTermicos for 0, informe que não houve ocorrências térmicas no período (nunca cite 0 °C).',
  ].join(' ');

  const geminiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const resultadoGemini = await tentarGemini(
      geminiKey,
      promptSistema,
      resumoAnonimo,
      metricas,
      idioma
    );
    if (resultadoGemini) return resultadoGemini;
  }

  const groqKey = process.env.EXPO_PUBLIC_GROQ_API_KEY?.trim();
  if (groqKey) {
    const resultadoGroq = await tentarGroq(
      groqKey,
      promptSistema,
      resumoAnonimo,
      metricas,
      idioma
    );
    if (resultadoGroq) return resultadoGroq;
  }

  // Fallback local automático: garante que o card sempre entregue o relatório completo sem erro
  return gerarAnaliseLocalFallback(entrada, metricas);
}