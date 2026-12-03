import { montarTarefaNome, parseTarefaNome } from './tarefaNome.js';

export function proximaOcorrencia(tarefa, anterior) {
  const campos = parseTarefaNome(tarefa.nome);
  const { recorrencia } = campos;
  if (!['daily', 'weekly', 'monthly'].includes(recorrencia)) return null;

  const diaAtual = Number(tarefa.data_termi.slice(8, 10));
  const manterReferencia = tarefa.data_termi === anterior.data_termi
    && parseTarefaNome(anterior.nome).recorrencia === recorrencia;
  const referencia = recorrencia === 'monthly'
    ? (manterReferencia ? anterior.recurrence_day ?? diaAtual : diaAtual)
    : null;
  const proxima = new Date(`${tarefa.data_termi}T00:00:00Z`);
  if (referencia) {
    proxima.setUTCDate(1);
    proxima.setUTCMonth(proxima.getUTCMonth() + 1);
    const fim = new Date(proxima);
    fim.setUTCMonth(fim.getUTCMonth() + 1, 0);
    proxima.setUTCDate(Math.min(referencia, fim.getUTCDate()));
  } else {
    proxima.setUTCDate(proxima.getUTCDate() + (recorrencia === 'weekly' ? 7 : 1));
  }

  return {
    nome: montarTarefaNome({
      ...campos,
      titulo: campos.tituloLimpo,
      subtarefas: campos.subtarefas.map(etapa => ({ ...etapa, feito: false })),
    }),
    data: proxima.toISOString().slice(0, 10),
    referencia,
  };
}
