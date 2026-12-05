import { dataLocalIso } from './datas.js';
import { interpretarPrazo } from './prazoRapido.js';
export { parseTarefaNome, montarTarefaNome } from '../../../shared/tarefaNome.js';

/**
 * ============================================================================
 * UTILITÁRIO DE PARSER DE TAREFAS (TODOIST INLINE TAGS, HORÁRIOS, PRIORIDADES,
 * SUBTAREFAS, RECORRÊNCIA & QUICK ADD)
 * ============================================================================
 * Permite interpretar e compor prioridades (P1-P4), horários de conclusão (@18:30),
 * tags (#Faculdade), etapas/subtarefas (||[{t, d}]) e regras de recorrência (~~daily~~)
 * diretamente a partir do título da tarefa, com 100% de compatibilidade retroativa
 * com o banco Supabase/PostgreSQL sem requerer migrações no banco.
 */

export const PRIORIDADES = {
  p1: { id: 'p1', rotulo: 'P1', nome: 'Alta' },
  p2: { id: 'p2', rotulo: 'P2', nome: 'Média' },
  p3: { id: 'p3', rotulo: 'P3', nome: 'Baixa' },
  p4: { id: 'p4', rotulo: 'P4', nome: 'Sem prioridade' },
};

export const TAGS_SUGERIDAS = [
  'Faculdade',
  'Trabalho',
  'Pessoal',
  'Estudos',
  'Saúde',
  'Finanças'
];

export const RECORRENCIA_OPCOES = [
  { id: 'never', label: 'Não repetir' },
  { id: 'daily', label: 'Diariamente' },
  { id: 'weekly', label: 'Semanalmente' },
  { id: 'monthly', label: 'Mensalmente' },
];

/**
 * Extrai URLs clicáveis e texto limpo de um campo de notas.
 */
export function extrairLinksDeTexto(notas = '') {
  if (!notas) return { links: [], textoObservacao: '' };
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const links = (notas.match(urlRegex) || []).filter(url => {
    try { return !!new URL(url).hostname; } catch { return false; }
  });
  const textoObservacao = notas.replace(urlRegex, '').replace(/\s+/g, ' ').trim();
  return { links, textoObservacao };
}

/**
 * Emite um aviso sonoro suave usando Web Audio API (sem necessidade de arquivos MP3 externos).
 */
export function tocarSomAlerta(tipo = 'notificacao') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notasSom = tipo === 'pomodoro' ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];

    notasSom.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.35);
      if (idx === notasSom.length - 1) osc.onended = () => { void ctx.close().catch(() => {}); };
    });
  } catch {
    // Ignora caso o navegador bloqueie áudio sem interação
  }
}

/**
 * Calcula o progresso de uma lista de subtarefas.
 */
export function calcularProgressoSubtarefas(subtarefas = []) {
  if (!subtarefas || subtarefas.length === 0) {
    return { total: 0, feitas: 0, porcentagem: 0 };
  }
  const total = subtarefas.length;
  const feitas = subtarefas.filter((s) => s.feito).length;
  const porcentagem = Math.round((feitas / total) * 100);
  return { total, feitas, porcentagem };
}

/**
 * Parser de Criação Rápida (Quick Add em linguagem natural).
 * Interpreta títulos como:
 * "Entregar relatório amanhã @15:00 #Faculdade p1"
 * "Reunião com equipe sexta @09:30 #Trabalho"
 */
export function parseQuickAdd(textoLivre = '', hoje = new Date()) {
  let texto = (textoLivre || '').trim();
  let prioridade = 'p4';
  let hora = '';
  const tags = [];

  // 1. Prioridades: p1, p2, p3, p4
  const matchP = texto.match(/(?:^|\s)(?:!|p|P)([1-4])(?:\s|$)/);
  if (matchP) {
    prioridade = 'p' + matchP[1];
    texto = texto.replace(/(?:^|\s)(?:!|p|P)[1-4](?:\s|$)/g, ' ');
  }

  // 2. Horário: @14:30 ou @9:00
  const matchHora = texto.match(/(?:^|\s)@((?:[01]?\d|2[0-3]):[0-5]\d)(?:\s|$)/);
  if (matchHora) {
    let h = matchHora[1];
    if (h.length === 4) h = '0' + h;
    hora = h;
    texto = texto.replace(/(?:^|\s)@(?:[01]?\d|2[0-3]):[0-5]\d(?:\s|$)/g, ' ');
  }

  // 3. Tags: #Faculdade
  const tagMatches = texto.match(/#([\wÀ-ÿ-]+)/g);
  if (tagMatches) {
    tagMatches.forEach((t) => {
      const limpa = t.replace('#', '').trim();
      if (limpa && !tags.includes(limpa)) {
        tags.push(limpa);
      }
    });
    texto = texto.replace(/#([\wÀ-ÿ-]+)/g, ' ');
  }

  const prazo = interpretarPrazo(texto, hoje);
  const tituloLimpo = prazo.texto.replace(/\s+/g, ' ').trim();
  return {
    titulo: tituloLimpo,
    prioridade,
    hora,
    tags,
    dataCome: dataLocalIso(hoje),
    dataTermi: prazo.data,
    expressao: prazo.expressao,
    erroData: prazo.erro,
  };
}

/**
 * Alerta inteligente de prazo levando em conta a data e o horário limite configurado.
 */
export function verificarPrazoInteligente(dataTerminoStr, status, horaStr = '', agora = new Date(), hoje = dataLocalIso(agora)) {
  if (!dataTerminoStr || status === 'concluido') return null;
  const data = dataTerminoStr.slice(0, 10);
  if (data < hoje) return 'atrasada';
  if (data > hoje) return 'ok';
  if (!horaStr) return 'hoje';
  const [hora, minuto] = horaStr.split(':').map(Number);
  const prazo = new Date(agora);
  prazo.setHours(hora, minuto, 0, 0);
  // Mesmo dia com horário vencido não é atraso: a tarefa continua em Hoje, marcada como "passou".
  return prazo < agora ? 'passou' : 'hoje';
}

