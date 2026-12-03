import { dataLocalIso, formatarData } from './datas.js';
import { parseTarefaNome } from './tarefaParser.js';

export const statusTarefa = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluido: 'Concluída',
};

export const proximoStatus = { pendente: 'em_andamento', em_andamento: 'concluido', concluido: 'pendente' };

const metadados = new WeakMap();

export function detalhesTarefa(tarefa) {
  if (!metadados.has(tarefa)) metadados.set(tarefa, parseTarefaNome(tarefa.nome));
  return metadados.get(tarefa);
}

export function resumirAgenda(tarefas, hoje) {
  const limite = new Date(`${hoje}T12:00:00`);
  limite.setDate(limite.getDate() + 7);
  const ultimoDia = dataLocalIso(limite);
  const contagens = { todos: tarefas.length, hoje: 0, '7dias': 0, pendente: 0, em_andamento: 0, concluido: 0 };
  let atencao = 0;
  for (const tarefa of tarefas) {
    contagens[tarefa.status] += 1;
    if (tarefa.data_termi === hoje || (tarefa.status !== 'concluido' && tarefa.data_termi < hoje)) contagens.hoje += 1;
    if (tarefa.data_termi >= hoje && tarefa.data_termi <= ultimoDia) contagens['7dias'] += 1;
    if (tarefa.status !== 'concluido' && tarefa.data_termi <= hoje) atencao += 1;
  }
  return { contagens, atencao, ultimoDia };
}

const normalizar = texto => texto.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
const alfabeto = new Intl.Collator('pt-BR', { sensitivity: 'base' });
const ordenadores = {
  prioridade: (a, b) => detalhesTarefa(a).prioridade.localeCompare(detalhesTarefa(b).prioridade),
  prazo: (a, b) => a.data_termi.localeCompare(b.data_termi) || detalhesTarefa(a).hora.localeCompare(detalhesTarefa(b).hora),
  alfabetica: (a, b) => alfabeto.compare(detalhesTarefa(a).tituloLimpo, detalhesTarefa(b).tituloLimpo),
  recentes: (a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '') || b.id - a.id,
};

export function filtrarAgenda(tarefas, filtro, busca, ordenacao, hoje, ultimoDia) {
  const termo = normalizar(busca.trim());
  const resultado = tarefas.filter(tarefa => {
    if (filtro === 'hoje' && !(tarefa.data_termi === hoje || (tarefa.status !== 'concluido' && tarefa.data_termi < hoje))) return false;
    if (filtro === '7dias' && (tarefa.data_termi < hoje || tarefa.data_termi > ultimoDia)) return false;
    if (filtro in statusTarefa && tarefa.status !== filtro) return false;
    if (!termo) return true;
    const { notas, tags, subtarefas } = detalhesTarefa(tarefa);
    return normalizar(tarefa.nome).includes(termo) || normalizar(notas).includes(termo)
      || tags.some(tag => normalizar(`#${tag}`).includes(termo))
      || subtarefas.some(({ texto }) => normalizar(texto).includes(termo))
      || formatarData(tarefa.data_come).includes(termo) || formatarData(tarefa.data_termi).includes(termo);
  });
  return ordenadores[ordenacao] ? resultado.sort(ordenadores[ordenacao]) : resultado;
}
