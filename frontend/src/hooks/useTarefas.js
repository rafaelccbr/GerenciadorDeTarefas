import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listarTarefasApi } from '../services/api.js';
import { comTransicao } from '../utils/transicao.js';

function reconciliar(atuais, alteradas) {
  const updates = new Map(alteradas.map(tarefa => [tarefa.id, tarefa]));
  const existentes = new Set(atuais.map(tarefa => tarefa.id));
  return [
    ...alteradas.filter(tarefa => !existentes.has(tarefa.id)),
    ...atuais.map(tarefa => {
      const nova = updates.get(tarefa.id);
      return nova && (nova.version ?? 0) >= (tarefa.version ?? 0) ? nova : tarefa;
    }),
  ];
}

export function useTarefas() {
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState(null);
  const [ocupadas, setOcupadas] = useState(() => new Set());
  const pendentes = useRef(new Set());
  const mudancas = useRef({ ordem: 0, porId: new Map() });

  const registrarMudanca = useCallback(ids => {
    const registro = mudancas.current;
    registro.ordem += 1;
    for (const id of ids) registro.porId.set(id, registro.ordem);
  }, []);

  const atualizarLista = useCallback(async () => {
    const { ordem } = mudancas.current;
    const lista = await listarTarefasApi();
    if (!Array.isArray(lista)) throw new Error('O servidor não retornou a lista de tarefas.');
    setTarefas(atuais => {
      const { porId } = mudancas.current;
      const mudou = id => porId.get(id) > ordem;
      const snapshot = lista.filter(tarefa => !mudou(tarefa.id));
      return reconciliar(snapshot, atuais.filter(tarefa => mudou(tarefa.id)));
    });
  }, []);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setAviso(null);
    try {
      await atualizarLista();
    } catch (error) {
      setAviso({ texto: error.message, erro: true, recarregar: true });
    } finally {
      setCarregando(false);
    }
  }, [atualizarLista]);

  useEffect(() => {
    // A execução adiada também evita repetir a requisição na montagem de desenvolvimento.
    const timer = setTimeout(recarregar, 0);
    return () => clearTimeout(timer);
  }, [recarregar]);

  const salvar = useCallback(async (id, operacao, mensagem, propagar = false) => {
    if (pendentes.current.has(id)) {
      if (propagar) throw new Error('Aguarde a alteração em andamento.');
      return null;
    }
    pendentes.current.add(id);
    setOcupadas(new Set(pendentes.current));
    setAviso(null);
    try {
      const resposta = await operacao();
      const alteradas = [resposta.proxima, resposta.tarefa].filter(Boolean);
      registrarMudanca(alteradas.length ? alteradas.map(tarefa => tarefa.id) : [id]);
      // A gravação confirmada entra com animação: a tarefa desliza até o novo lugar, entra ou sai da lista.
      if (alteradas.length) comTransicao(() => setTarefas(atuais => reconciliar(atuais, alteradas)));
      else if (typeof id === 'number') comTransicao(() => setTarefas(atuais => atuais.filter(tarefa => tarefa.id !== id)));
      if (mensagem) setAviso({ texto: mensagem });
      return resposta;
    } catch (error) {
      if (error.tarefa) {
        registrarMudanca([error.tarefa.id]);
        setTarefas(atuais => reconciliar(atuais, [error.tarefa]));
        if (error.status === 409) await atualizarLista().catch(() => {});
      } else if (!error.status || error.status === 404 || error.status >= 500) {
        // Uma resposta perdida pode ocorrer depois da gravação.
        await atualizarLista().catch(() => {});
      }
      if (propagar) throw error;
      setAviso({ texto: error.message, erro: true });
      return null;
    } finally {
      pendentes.current.delete(id);
      setOcupadas(new Set(pendentes.current));
    }
  }, [atualizarLista, registrarMudanca]);

  const porId = useMemo(() => new Map(tarefas.map(tarefa => [tarefa.id, tarefa])), [tarefas]);
  return { tarefas, porId, carregando, aviso, setAviso, ocupadas, atualizarLista, recarregar, salvar };
}
