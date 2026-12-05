import { useCallback, useRef, useState } from 'react';
import { atualizarStatusApi, atualizarTarefaApi, criarTarefaApi, excluirTarefaApi, importarTarefasApi } from '../services/api.js';
import { detalhesTarefa } from '../utils/agenda.js';
import { montarTarefaNome } from '../utils/tarefaParser.js';

function celebrar() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  void import('canvas-confetti').then(({ default: confetti }) => confetti({
    particleCount: 9, spread: 43, startVelocity: 16, decay: 0.8, ticks: 42,
    origin: { x: 0.5, y: 0.65 }, colors: ['#6a2bd8', '#b08cf7', '#1e7a4c'],
    disableForReducedMotion: true,
  })).catch(() => {});
}

/** Operações de gravação da agenda sobre o estado de useTarefas. */
export function useOperacoesAgenda({ tarefas, porId, salvar, setAviso, atualizarLista }) {
  const criacoes = useRef(new Map());
  const [importando, setImportando] = useState(false);
  const [exportando, setExportando] = useState(false);

  // A mesma chave de requisição é reaproveitada quando o mesmo conteúdo é reenviado após uma falha.
  const criar = useCallback(async (canal, dados, propagar = false) => {
    const conteudo = JSON.stringify(dados);
    const anterior = criacoes.current.get(canal);
    const requestKey = anterior?.conteudo === conteudo ? anterior.requestKey : crypto.randomUUID();
    criacoes.current.set(canal, { conteudo, requestKey });
    const resposta = await salvar(canal, () => criarTarefaApi({ ...dados, requestKey }), 'Tarefa criada.', propagar);
    if (resposta) criacoes.current.delete(canal);
    return resposta;
  }, [salvar]);

  const mover = useCallback(async (tarefa, status) => {
    if (tarefa.status === status) return null;
    const resposta = await salvar(tarefa.id, () => atualizarStatusApi(tarefa.id, status, tarefa.version),
      status === 'concluido' ? 'Tarefa concluída.' : status === 'em_andamento' ? 'Tarefa iniciada.' : 'Tarefa reaberta.');
    if (resposta?.proxima) setAviso({ texto: 'Tarefa concluída. A próxima ocorrência foi agendada.' });
    if (resposta && status === 'concluido') celebrar();
    return resposta;
  }, [salvar, setAviso]);

  const soltar = useCallback((id, status) => {
    const tarefa = porId.get(id);
    if (tarefa) void mover(tarefa, status);
  }, [mover, porId]);

  const alternarEtapa = useCallback((tarefa, indice) => {
    const dados = detalhesTarefa(tarefa);
    const subtarefas = dados.subtarefas.map((etapa, index) => index === indice ? { ...etapa, feito: !etapa.feito } : etapa);
    const nome = montarTarefaNome({ ...dados, titulo: dados.tituloLimpo, subtarefas });
    return salvar(tarefa.id, () => atualizarTarefaApi(tarefa.id, { nome, version: tarefa.version }));
  }, [salvar]);

  const salvarEdicao = useCallback(async (tarefa, dados) => {
    const resposta = await salvar(tarefa.id, () => atualizarTarefaApi(tarefa.id, { ...dados, version: tarefa.version }), 'Tarefa atualizada.', true);
    if (resposta.proxima) setAviso({ texto: 'Tarefa concluída. A próxima ocorrência foi agendada.' });
  }, [salvar, setAviso]);

  /** Move só o prazo (e o início, se ficasse depois do novo prazo). Mantém título, etapas e metadados. */
  const mudarPrazo = useCallback((tarefa, dia, mensagem) => {
    const dados = { data_termi: dia, version: tarefa.version };
    if ((tarefa.data_come || '').slice(0, 10) > dia) dados.data_come = dia;
    return salvar(tarefa.id, () => atualizarTarefaApi(tarefa.id, dados), mensagem);
  }, [salvar]);

  const excluir = useCallback(tarefa => salvar(tarefa.id, () => excluirTarefaApi(tarefa.id, tarefa.version), 'Tarefa excluída.'), [salvar]);

  function baixarBackup(hoje) {
    const blob = new Blob([JSON.stringify({ formato: 'organizador-tarefas-v1', tarefas }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarefas-${hoje}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setAviso({ texto: `Backup salvo com ${tarefas.length} ${tarefas.length === 1 ? 'tarefa' : 'tarefas'}.` });
  }

  async function importar(arquivo) {
    if (!arquivo || importando) return;
    setImportando(true);
    setAviso(null);
    let importadas = 0;
    let ignoradas = 0;
    try {
      if (arquivo.size > 2_000_000) throw new Error('O backup deve ter até 2 MB.');
      const backup = JSON.parse(await arquivo.text());
      if (!Array.isArray(backup?.tarefas)) throw new Error('Escolha um backup JSON de tarefas.');
      for (let i = 0; i < backup.tarefas.length; i += 500) {
        const resultado = await importarTarefasApi(backup.tarefas.slice(i, i + 500));
        importadas += resultado.importadas;
        ignoradas += resultado.ignoradas;
      }
      setAviso({ texto: `Backup importado: ${importadas} ${importadas === 1 ? 'tarefa nova' : 'tarefas novas'}, ${ignoradas} já ${ignoradas === 1 ? 'existia' : 'existiam'}.` });
    } catch (error) {
      const mensagem = error instanceof SyntaxError ? 'Escolha um backup JSON válido.' : error.message;
      setAviso({ texto: `Importação interrompida após ${importadas} ${importadas === 1 ? 'tarefa' : 'tarefas'}. ${mensagem}`, erro: true });
    } finally {
      try { await atualizarLista(); }
      catch (error) { setAviso({ texto: error.message, erro: true, recarregar: true }); }
      setImportando(false);
    }
  }

  async function exportar(formato, lista, usuario, progresso) {
    if (!lista.length || exportando) return;
    setExportando(true);
    setAviso(null);
    try {
      const { exportarExcel, exportarPdf } = await import('../services/relatorios.js');
      await (formato === 'excel' ? exportarExcel(lista, usuario, progresso) : exportarPdf(lista, usuario));
      setAviso({ texto: formato === 'excel' ? 'Planilha Excel gerada.' : 'Relatório PDF gerado.' });
    } catch {
      setAviso({ texto: 'Não foi possível gerar o relatório. Tente novamente.', erro: true });
    } finally {
      setExportando(false);
    }
  }

  return { criar, mover, soltar, alternarEtapa, mudarPrazo, salvarEdicao, excluir, baixarBackup, importar, exportar, importando, exportando };
}
