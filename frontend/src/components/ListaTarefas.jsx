import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Bell, Check, ChevronDown, Download, Ellipsis, FileDown, Kanban, LayoutList, LogOut, Plus, Search, Settings, X } from 'lucide-react';
import { useAlertasTarefas } from '../hooks/useAlertasTarefas.js';
import { useTarefas } from '../hooks/useTarefas.js';
import { atualizarStatusApi, atualizarTarefaApi, criarTarefaApi, excluirTarefaApi, importarTarefasApi } from '../services/api.js';
import { detalhesTarefa, filtrarAgenda, resumirAgenda, statusTarefa } from '../utils/agenda.js';
import { dataLocalIso } from '../utils/datas.js';
import { montarTarefaNome, verificarPrazoInteligente } from '../utils/tarefaParser.js';
import { ConfirmarExclusao } from './ConfirmarExclusao.jsx';
import { CriacaoRapida } from './CriacaoRapida.jsx';
import { Marca } from './Marca.jsx';
import { SeletorTema } from './SeletorTema.jsx';
import { Tecla } from './Tecla.jsx';
import { QuadroTarefas, TabelaTarefas } from './VisualizacoesTarefas.jsx';

const ModalTarefa = lazy(() => import('./ModalTarefa.jsx').then(modulo => ({ default: modulo.ModalTarefa })));
const ModalEstatisticas = lazy(() => import('./ModalEstatisticas.jsx').then(modulo => ({ default: modulo.ModalEstatisticas })));
const WidgetPomodoro = lazy(() => import('./WidgetPomodoro.jsx').then(modulo => ({ default: modulo.WidgetPomodoro })));

const periodos = [['todos', 'Todas'], ['hoje', 'Hoje'], ['7dias', 'Próximos 7 dias']];
const ordemOpcoes = [
  ['padrao', 'Padrão'], ['prioridade', 'Prioridade'], ['prazo', 'Prazo'],
  ['alfabetica', 'Título A–Z'], ['recentes', 'Mais recentes'],
];
const visualizacoes = [
  { id: 'tabela', nome: 'Lista', titulo: 'Visualização em Lista / Tabela', Icone: LayoutList },
  { id: 'kanban', nome: 'Quadro', titulo: 'Visualização em Quadro Kanban', Icone: Kanban },
];
const formatarHoje = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function celebrar() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  void import('canvas-confetti').then(({ default: confetti }) => confetti({
    particleCount: 9, spread: 43, startVelocity: 16, decay: 0.8, ticks: 42,
    origin: { x: 0.5, y: 0.65 }, colors: ['#8a51db', '#bba5ef', '#4ea880'],
    disableForReducedMotion: true,
  })).catch(() => {});
}

export function ListaTarefas({ usuario, aoDeslogar, aoAbrirConta }) {
  const { tarefas, porId, carregando, aviso, setAviso, ocupadas, atualizarLista, recarregar, salvar } = useTarefas();
  const [modo, setModo] = useState(() => localStorage.getItem('gerenciador_modo_visualizacao') === 'kanban' ? 'kanban' : 'tabela');
  const [ordenacao, setOrdenacao] = useState(() => localStorage.getItem('gerenciador_ordenacao') || 'padrao');
  const [filtro, setFiltro] = useState('todos');
  const [busca, setBusca] = useState('');
  const buscaAdiada = useDeferredValue(busca);
  const [agora, setAgora] = useState(() => new Date());
  const [editor, setEditor] = useState(null);
  const [confirmacao, setConfirmacao] = useState(null);
  const [estatisticas, setEstatisticas] = useState(false);
  const [focoId, setFocoId] = useState(null);
  const [importando, setImportando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const inputBusca = useRef(null);
  const inputBackup = useRef(null);
  const menuRef = useRef(null);
  const criacoes = useRef(new Map());
  const alertas = useAlertasTarefas(tarefas, setAviso);
  const hoje = dataLocalIso(agora);
  const { contagens, atencao, ultimoDia } = useMemo(() => resumirAgenda(tarefas, hoje), [tarefas, hoje]);
  const filtradas = useMemo(() => filtrarAgenda(tarefas, filtro, buscaAdiada, ordenacao, hoje, ultimoDia),
    [tarefas, filtro, buscaAdiada, ordenacao, hoje, ultimoDia]);
  const prazos = useMemo(() => new Map(tarefas.map(tarefa => [
    tarefa.id, verificarPrazoInteligente(tarefa.data_termi, tarefa.status, detalhesTarefa(tarefa).hora, agora, hoje),
  ])), [tarefas, agora, hoje]);
  const progresso = contagens.todos ? Math.round(100 * contagens.concluido / contagens.todos) : 0;
  const foco = porId.get(focoId);

  const nova = useCallback((status = 'pendente') => setEditor({ status }), []);
  const fecharEditor = useCallback(() => setEditor(null), []);
  const fecharConfirmacao = useCallback(() => setConfirmacao(null), []);
  const fecharEstatisticas = useCallback(() => setEstatisticas(false), []);
  const fecharFoco = useCallback(() => setFocoId(null), []);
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
    if (tarefa.status === status) return;
    const resposta = await salvar(tarefa.id, () => atualizarStatusApi(tarefa.id, status, tarefa.version),
      status === 'concluido' ? 'Tarefa concluída.' : undefined);
    if (resposta?.proxima) setAviso({ texto: 'Tarefa concluída. A próxima ocorrência foi agendada.' });
    if (resposta && status === 'concluido') celebrar();
  }, [salvar, setAviso]);
  const soltar = useCallback((id, status) => {
    const tarefa = porId.get(id);
    if (tarefa) void mover(tarefa, status);
  }, [mover, porId]);

  const acoes = useMemo(() => ({
    mover,
    nova,
    editar: tarefa => setEditor({ tarefa }),
    excluir: setConfirmacao,
    focar: setFocoId,
    filtrarTag: tag => setBusca(`#${tag}`),
    etapa: (tarefa, indice) => {
      const dados = detalhesTarefa(tarefa);
      const subtarefas = dados.subtarefas.map((etapa, index) => index === indice ? { ...etapa, feito: !etapa.feito } : etapa);
      const nome = montarTarefaNome({ ...dados, titulo: dados.tituloLimpo, subtarefas });
      return salvar(tarefa.id, () => atualizarTarefaApi(tarefa.id, { nome, version: tarefa.version }));
    },
  }), [mover, nova, salvar]);

  useEffect(() => {
    const timer = setInterval(() => setAgora(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!aviso || aviso.erro) return;
    const timer = setTimeout(() => setAviso(null), 4200);
    return () => clearTimeout(timer);
  }, [aviso, setAviso]);

  useEffect(() => {
    function teclado(event) {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.repeat
        || document.querySelector('.dialog-surface')) return;
      if (event.key === 'Escape') {
        if (menuRef.current?.open) {
          menuRef.current.open = false;
          menuRef.current.querySelector('summary')?.focus();
        } else {
          setBusca('');
        }
      }
      if (event.target.closest?.('input,textarea,select,[contenteditable]')) return;
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        nova();
      } else if (event.key === '/') {
        event.preventDefault();
        inputBusca.current?.focus();
      }
    }
    function cliqueFora(event) {
      if (menuRef.current?.open && !menuRef.current.contains(event.target)) menuRef.current.open = false;
    }
    window.addEventListener('keydown', teclado);
    document.addEventListener('pointerdown', cliqueFora);
    return () => {
      window.removeEventListener('keydown', teclado);
      document.removeEventListener('pointerdown', cliqueFora);
    };
  }, [nova]);

  async function salvarEditor(dados) {
    if (editor?.tarefa) {
      const { id, version } = editor.tarefa;
      const resposta = await salvar(id, () => atualizarTarefaApi(id, { ...dados, version }), 'Tarefa atualizada.', true);
      if (resposta.proxima) setAviso({ texto: 'Tarefa concluída. A próxima ocorrência foi agendada.' });
    } else {
      await criar('criar-modal', dados, true);
    }
  }

  async function remover() {
    await salvar(confirmacao.id, () => excluirTarefaApi(confirmacao.id, confirmacao.version), 'Tarefa excluída.');
    fecharConfirmacao();
  }

  function baixarBackup() {
    const blob = new Blob([JSON.stringify({ formato: 'organizador-tarefas-v1', tarefas }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarefas-${hoje}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importar(event) {
    const arquivo = event.target.files?.[0];
    event.target.value = '';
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
      setAviso({ texto: `Importadas: ${importadas}. Já presentes: ${ignoradas}.` });
    } catch (error) {
      const mensagem = error instanceof SyntaxError ? 'Escolha um backup JSON válido.' : error.message;
      setAviso({ texto: `Importação interrompida após ${importadas} tarefa(s). ${mensagem}`, erro: true });
    } finally {
      try { await atualizarLista(); }
      catch (error) { setAviso({ texto: error.message, erro: true, recarregar: true }); }
      setImportando(false);
    }
  }

  async function exportar(formato) {
    if (!filtradas.length || exportando) return;
    setExportando(true);
    setAviso(null);
    try {
      const { exportarExcel, exportarPdf } = await import('../services/relatorios.js');
      await (formato === 'excel' ? exportarExcel(filtradas, usuario, progresso) : exportarPdf(filtradas, usuario));
      setAviso({ texto: 'Relatório gerado.' });
    } catch {
      setAviso({ texto: 'Não foi possível gerar o relatório. Tente novamente.', erro: true });
    } finally {
      setExportando(false);
    }
  }

  function menuAcao(acao) {
    menuRef.current.open = false;
    menuRef.current.querySelector('summary')?.focus();
    acao();
  }

  function limparFiltros() {
    setBusca('');
    setFiltro('todos');
  }

  return (
    <div className="agenda">
      <header className="agenda-topbar">
        <div className="agenda-width agenda-topbar-inner">
          <Marca escopo="Agenda pessoal" />
          <div className="agenda-topbar-actions">
            <SeletorTema mostrarTexto={false} />
            <button type="button" className="icon-action agenda-account" aria-label="Minha conta"
              title="Clique para gerenciar sua conta" onClick={() => aoAbrirConta('perfil')}>
              <Settings size={17} aria-hidden="true" /><span>{usuario.nome?.split(' ')[0] || 'Conta'}</span>
            </button>
            <details className="agenda-menu" ref={menuRef}>
              <summary className="icon-action" aria-label="Opções da agenda" title="Opções da agenda">
                <Ellipsis size={20} aria-hidden="true" />
              </summary>
              <div className="agenda-menu-panel">
                <button type="button" onClick={() => menuAcao(() => setEstatisticas(true))}><BarChart3 size={16} />Estatísticas</button>
                <button type="button" aria-pressed={alertas.ativos} onClick={() => menuAcao(alertas.alternar)}>
                  <Bell size={16} />{alertas.ativos ? 'Desativar alertas' : 'Ativar alertas'}
                </button>
                <hr />
                <button type="button" disabled={exportando || !filtradas.length} onClick={() => menuAcao(() => exportar('excel'))}>
                  <Download size={16} />Exportar Excel
                </button>
                <button type="button" disabled={exportando || !filtradas.length} onClick={() => menuAcao(() => exportar('pdf'))}>
                  <Download size={16} />Exportar PDF
                </button>
                <button type="button" disabled={carregando} onClick={() => menuAcao(baixarBackup)}><FileDown size={16} />Salvar backup JSON</button>
                <button type="button" disabled={importando} onClick={() => menuAcao(() => inputBackup.current?.click())}>
                  <FileDown size={16} />Importar backup JSON
                </button>
                <hr />
                <button type="button" onClick={() => menuAcao(aoDeslogar)}><LogOut size={16} />Sair</button>
              </div>
            </details>
            <input ref={inputBackup} type="file" accept=".json,application/json" onChange={importar} hidden aria-label="Arquivo de backup de tarefas" />
          </div>
        </div>
      </header>

      <div className="agenda-width agenda-content">
        <header className="agenda-heading">
          <div>
            <time dateTime={hoje}>{formatarHoje.format(agora)}</time>
            <h1>Sua agenda</h1>
            <p>{carregando ? 'Carregando tarefas…' : atencao
              ? `${atencao} ${atencao === 1 ? 'tarefa requer' : 'tarefas requerem'} sua atenção hoje.`
              : 'Nenhuma tarefa pendente para hoje.'}</p>
          </div>
          <div className="agenda-heading-actions">
            <button type="button" className="subtle-button agenda-stats" onClick={() => setEstatisticas(true)}>
              <BarChart3 size={16} aria-hidden="true" />Estatísticas
            </button>
            <button type="button" className="ui-button ui-primary primary-button" title="Cadastrar nova tarefa (Atalho: N)"
              aria-keyshortcuts="N" onClick={() => nova()}><Plus size={17} aria-hidden="true" />Nova tarefa <Tecla>N</Tecla></button>
          </div>
        </header>

        <CriacaoRapida disabled={ocupadas.has('criar-rapida')} hoje={hoje}
          onCreate={dados => criar('criar-rapida', dados)} />

        {aviso && (
          <div className="agenda-notice" data-error={!!aviso.erro} role={aviso.erro ? 'alert' : 'status'}>
            {!aviso.erro && <Check size={15} aria-hidden="true" />}
            <p>{aviso.texto}</p>
            {aviso.recarregar && <button type="button" className="subtle-button" onClick={recarregar}>Tentar novamente</button>}
            <button type="button" className="icon-action" aria-label="Dispensar mensagem" onClick={() => setAviso(null)}><X size={16} /></button>
          </div>
        )}
        {(importando || exportando) && <p className="agenda-working" role="status">{importando ? 'Importando backup…' : 'Gerando relatório…'}</p>}

        <section className="agenda-section" aria-label="Suas tarefas" aria-busy={carregando || busca !== buscaAdiada}>
          <div className="agenda-filters">
            <div className="agenda-periods" role="group" aria-label="Período">
              {periodos.map(([valor, rotulo]) => (
                <button type="button" key={valor} aria-pressed={filtro === valor}
                  aria-label={`${rotulo} (${contagens[valor]})`} onClick={() => setFiltro(valor)}>
                  {valor === '7dias' ? <><span className="period-full">{rotulo}</span><span className="period-short">7 dias</span></> : rotulo}
                  <span className="period-count">{contagens[valor]}</span>
                </button>
              ))}
            </div>
            <div className="agenda-filter-tools">
              <div className="agenda-select agenda-status">
                <select aria-label="Filtrar por status" value={filtro in statusTarefa ? filtro : ''}
                  onChange={event => setFiltro(event.target.value || 'todos')}>
                  <option value="">Status</option>
                  {Object.entries(statusTarefa).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>{rotulo} ({contagens[valor]})</option>
                  ))}
                </select><ChevronDown size={13} aria-hidden="true" />
              </div>
              <div className="agenda-search">
                <Search size={16} aria-hidden="true" />
                <label className="sr-only" htmlFor="agenda-busca">Buscar tarefas, tags e horários</label>
                <input id="agenda-busca" ref={inputBusca} type="search" value={busca} placeholder="Buscar"
                  onChange={event => setBusca(event.target.value)} />
                {busca ? <button type="button" className="icon-action" aria-label="Limpar busca" onClick={() => {
                  setBusca('');
                  inputBusca.current.focus();
                }}><X size={15} /></button>
                  : <button type="button" className="search-key" aria-label="Focar busca" aria-keyshortcuts="/"
                    onClick={() => inputBusca.current?.focus()}><Tecla>/</Tecla></button>}
              </div>
              <div className="agenda-select agenda-sort">
                <select aria-label="Ordenar tarefas" value={ordenacao} onChange={event => {
                  setOrdenacao(event.target.value);
                  localStorage.setItem('gerenciador_ordenacao', event.target.value);
                }}>
                  {ordemOpcoes.map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
                </select><ChevronDown size={13} aria-hidden="true" />
              </div>
              <div className="agenda-view" role="group" aria-label="Visualização">
                {visualizacoes.map(({ id, nome, titulo, Icone }) => (
                  <button type="button" key={id} title={titulo} aria-label={nome} aria-pressed={modo === id} onClick={() => {
                    setModo(id);
                    localStorage.setItem('gerenciador_modo_visualizacao', id);
                  }}><Icone size={16} aria-hidden="true" /><span>{nome}</span></button>
                ))}
              </div>
            </div>
          </div>

          {carregando ? <p className="agenda-empty" role="status">Buscando suas tarefas…</p>
            : aviso?.recarregar && !tarefas.length ? <p className="agenda-empty">A lista está temporariamente indisponível.</p>
              : modo === 'kanban' ? <QuadroTarefas tarefas={filtradas} ocupadas={ocupadas} acoes={acoes} prazos={prazos} onDropTask={soltar} />
                : filtradas.length ? <TabelaTarefas tarefas={filtradas} ocupadas={ocupadas} acoes={acoes} prazos={prazos} />
                  : <div className="agenda-empty">
                    <h2>{tarefas.length ? 'Nenhuma tarefa nesta visão' : 'Sua agenda começa aqui'}</h2>
                    <p>{tarefas.length ? 'Ajuste a busca ou limpe os filtros.' : 'Adicione uma tarefa na barra acima ou abra o formulário completo.'}</p>
                    {tarefas.length ? <button type="button" className="ui-button" onClick={limparFiltros}>Limpar filtros</button>
                      : <button type="button" className="ui-button" onClick={() => nova()}>Criar primeira tarefa</button>}
                  </div>}

          <footer className="agenda-progress">
            <span>{contagens.concluido} de {contagens.todos} concluídas</span>
            <progress aria-label="Progresso geral" max={100} value={progresso} />
            <span>{progresso}%</span>
          </footer>
        </section>
      </div>

      <Suspense fallback={<span className="sr-only" role="status">Abrindo…</span>}>
        {editor && <ModalTarefa key={editor.tarefa?.id ?? editor.status} tarefaParaEditar={editor.tarefa}
          statusInicial={editor.status} aoSalvar={salvarEditor} aoFechar={fecharEditor} />}
        {estatisticas && <ModalEstatisticas tarefas={tarefas} aoFechar={fecharEstatisticas} />}
        {foco && <WidgetPomodoro key={foco.id} tarefaAtiva={foco} aoFechar={fecharFoco}
          aoConcluirTarefa={tarefa => mover(tarefa, 'concluido')} />}
      </Suspense>
      {confirmacao && <ConfirmarExclusao tarefa={confirmacao} onCancel={fecharConfirmacao}
        onConfirm={remover} ocupada={ocupadas.has(confirmacao.id)} />}
    </div>
  );
}
