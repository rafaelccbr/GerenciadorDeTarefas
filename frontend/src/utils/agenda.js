import { dataLocalIso, formatarData } from './datas.js';
import { parseTarefaNome } from './tarefaParser.js';

export const statusTarefa = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluido: 'Concluída',
};

export const ORDENACOES = [
  ['prazo', 'Prazo'], ['prioridade', 'Prioridade'], ['alfabetica', 'Título A–Z'], ['recentes', 'Mais recentes'],
];

const metadados = new WeakMap();

export function detalhesTarefa(tarefa) {
  if (!metadados.has(tarefa)) metadados.set(tarefa, parseTarefaNome(tarefa.nome));
  return metadados.get(tarefa);
}

export function deslocarDia(iso, dias) {
  const data = new Date(`${iso}T12:00:00`);
  data.setDate(data.getDate() + dias);
  return dataLocalIso(data);
}

const diaDe = tarefa => (tarefa.data_termi || '').slice(0, 10);
const aberta = tarefa => tarefa.status !== 'concluido';

/** Contagens usadas na navegação, na faixa da semana e no resumo. Contam tarefas abertas, exceto onde indicado. */
export function resumirAgenda(tarefas, hoje) {
  const ultimoDia = deslocarDia(hoje, 6);
  const contagens = { todos: 0, hoje: 0, '7dias': 0, atrasadas: 0, pendente: 0, em_andamento: 0, concluido: 0, total: tarefas.length };
  const porDia = new Map();
  const tags = new Map();
  const doDia = { total: 0, feitas: 0 };
  for (const tarefa of tarefas) {
    const dia = diaDe(tarefa);
    contagens[tarefa.status] += 1;
    if (dia === hoje) {
      doDia.total += 1;
      if (!aberta(tarefa)) doDia.feitas += 1;
    }
    for (const tag of detalhesTarefa(tarefa).tags) {
      const item = tags.get(tag) ?? { abertas: 0, total: 0 };
      item.total += 1;
      if (aberta(tarefa)) item.abertas += 1;
      tags.set(tag, item);
    }
    if (!aberta(tarefa)) continue;
    contagens.todos += 1;
    if (dia < hoje) contagens.atrasadas += 1;
    if (dia <= hoje) contagens.hoje += 1;
    if (dia >= hoje && dia <= ultimoDia) {
      contagens['7dias'] += 1;
      porDia.set(dia, (porDia.get(dia) ?? 0) + 1);
    }
  }
  const listaTags = [...tags.entries()]
    .sort((a, b) => b[1].abertas - a[1].abertas || alfabeto.compare(a[0], b[0]));
  return { contagens, porDia, tags: listaTags, doDia, ultimoDia };
}

const normalizar = texto => texto.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
const alfabeto = new Intl.Collator('pt-BR', { sensitivity: 'base' });
const porHora = (a, b) => {
  const ha = detalhesTarefa(a).hora, hb = detalhesTarefa(b).hora;
  if (!ha !== !hb) return ha ? -1 : 1;
  return ha.localeCompare(hb);
};
const porPrioridade = (a, b) => detalhesTarefa(a).prioridade.localeCompare(detalhesTarefa(b).prioridade);
const ordenadores = {
  prazo: (a, b) => diaDe(a).localeCompare(diaDe(b)) || porHora(a, b) || porPrioridade(a, b),
  prioridade: (a, b) => porPrioridade(a, b) || diaDe(a).localeCompare(diaDe(b)) || porHora(a, b),
  alfabetica: (a, b) => alfabeto.compare(detalhesTarefa(a).tituloLimpo, detalhesTarefa(b).tituloLimpo),
  recentes: (a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '') || b.id - a.id,
};

export function normalizarOrdenacao(valor) {
  return ordenadores[valor] ? valor : 'prazo';
}

/** Visões: hoje, 7dias, todos, atrasadas, status:<id>, tag:<nome>, dia:<AAAA-MM-DD>. */
export function filtrarAgenda(tarefas, visao, busca, hoje) {
  const termo = normalizar(busca.trim());
  const ultimoDia = deslocarDia(hoje, 6);
  const [tipo, valor] = visao.includes(':') ? [visao.slice(0, visao.indexOf(':')), visao.slice(visao.indexOf(':') + 1)] : [visao, ''];
  return tarefas.filter(tarefa => {
    const dia = diaDe(tarefa);
    if (tipo === 'hoje' && !(dia === hoje || (aberta(tarefa) && dia < hoje))) return false;
    if (tipo === '7dias' && (dia < hoje || dia > ultimoDia)) return false;
    if (tipo === 'atrasadas' && !(aberta(tarefa) && dia < hoje)) return false;
    if (tipo === 'status' && tarefa.status !== valor) return false;
    if (tipo === 'dia' && dia !== valor) return false;
    if (tipo === 'tag' && !detalhesTarefa(tarefa).tags.includes(valor)) return false;
    if (!termo) return true;
    const { notas, tags, subtarefas } = detalhesTarefa(tarefa);
    return normalizar(tarefa.nome).includes(termo) || normalizar(notas).includes(termo)
      || tags.some(tag => normalizar(`#${tag}`).includes(termo))
      || subtarefas.some(({ texto }) => normalizar(texto).includes(termo))
      || formatarData(tarefa.data_come).includes(termo) || formatarData(tarefa.data_termi).includes(termo);
  });
}

const GRUPOS = [
  ['atrasadas', 'Atrasadas'], ['hoje', 'Hoje'], ['amanha', 'Amanhã'],
  ['semana', 'Próximos dias'], ['depois', 'Mais adiante'], ['concluidas', 'Concluídas'],
];

/** Agrupa por horizonte de prazo e ordena dentro de cada grupo. Grupos vazios não aparecem. */
export function agruparTarefas(tarefas, ordenacao, hoje) {
  const amanha = deslocarDia(hoje, 1);
  const limiteSemana = deslocarDia(hoje, 6);
  const grupos = Object.fromEntries(GRUPOS.map(([id]) => [id, []]));
  for (const tarefa of tarefas) {
    const dia = diaDe(tarefa);
    if (!aberta(tarefa)) grupos.concluidas.push(tarefa);
    else if (dia < hoje) grupos.atrasadas.push(tarefa);
    else if (dia === hoje) grupos.hoje.push(tarefa);
    else if (dia === amanha) grupos.amanha.push(tarefa);
    else if (dia <= limiteSemana) grupos.semana.push(tarefa);
    else grupos.depois.push(tarefa);
  }
  const ordenar = ordenadores[normalizarOrdenacao(ordenacao)];
  return GRUPOS.filter(([id]) => grupos[id].length).map(([id, titulo]) => ({
    id, titulo,
    tarefas: id === 'concluidas' && ordenacao === 'prazo'
      ? grupos[id].sort((a, b) => diaDe(b).localeCompare(diaDe(a)))
      : grupos[id].sort(ordenar),
  }));
}

export function ordenarTarefas(tarefas, ordenacao) {
  return [...tarefas].sort(ordenadores[normalizarOrdenacao(ordenacao)]);
}

const semPonto = texto => texto.replace(/\./g, '');
const fmtSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const fmtDiaMes = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
const fmtDiaMesAno = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtCompleto = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtCabecalho = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

const dataDe = iso => new Date(`${iso}T12:00:00`);
export const diaSemanaCurto = iso => semPonto(fmtSemana.format(dataDe(iso)));
export const diaMesCurto = iso => semPonto(fmtDiaMes.format(dataDe(iso)));

/** Prazo relativo para a lista ("18:00", "Amanhã", "qui, 10 dez", "3 dez") e a forma completa para leitores de tela. */
export function rotuloPrazo(iso, hora, hoje) {
  if (!iso) return { curto: 'Sem prazo', completo: 'Sem prazo' };
  const dia = iso.slice(0, 10);
  const diferenca = Math.round((dataDe(dia) - dataDe(hoje)) / 86400000);
  const sufixo = hora ? ` ${hora}` : '';
  let curto;
  if (diferenca === 0) curto = hora || 'Hoje';
  else if (diferenca === 1) curto = `Amanhã${sufixo}`;
  else if (diferenca === -1) curto = `Ontem${sufixo}`;
  else if (diferenca > 1 && diferenca < 7) curto = `${diaSemanaCurto(dia)}, ${diaMesCurto(dia)}`;
  else curto = dia.slice(0, 4) === hoje.slice(0, 4) ? diaMesCurto(dia) : semPonto(fmtDiaMesAno.format(dataDe(dia)));
  return { curto, completo: `Prazo: ${fmtCompleto.format(dataDe(dia))}${hora ? ` às ${hora}` : ''}` };
}

/**
 * Uma frase com o que pede atenção na visão atual, calculada das tarefas visíveis.
 * Usa a mesma regra dos grupos e da faixa da semana: atrasada é a tarefa aberta com prazo antes de hoje.
 */
export function resumoAtencao(tarefas, hoje, prazos) {
  let atrasadas = 0, paraHoje = 0, proxima = '';
  for (const tarefa of tarefas) {
    if (!aberta(tarefa)) continue;
    const dia = diaDe(tarefa);
    if (dia < hoje) atrasadas += 1;
    else if (dia === hoje) {
      paraHoje += 1;
      const { hora } = detalhesTarefa(tarefa);
      if (hora && prazos.get(tarefa.id) !== 'passou' && (!proxima || hora < proxima)) proxima = hora;
    }
  }
  const partes = [];
  if (atrasadas) partes.push(`${atrasadas} ${atrasadas === 1 ? 'atrasada' : 'atrasadas'}`);
  if (paraHoje) partes.push(`${paraHoje} para hoje`);
  if (proxima) partes.push(`próxima às ${proxima}`);
  return { atrasadas, paraHoje, partes, texto: partes.join(', ') };
}
