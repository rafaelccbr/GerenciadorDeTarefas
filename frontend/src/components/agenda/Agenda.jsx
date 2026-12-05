import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, Check, CircleAlert, Kanban, LayoutList, Menu as MenuIcone, Plus, Search, X } from 'lucide-react';
import { useAlertasTarefas } from '../../hooks/useAlertasTarefas.js';
import { useOperacoesAgenda } from '../../hooks/useOperacoesAgenda.js';
import { useTarefas } from '../../hooks/useTarefas.js';
import {
  agruparTarefas, deslocarDia, detalhesTarefa, filtrarAgenda, fmtCabecalho, normalizarOrdenacao, ORDENACOES, ordenarTarefas, resumirAgenda, resumoAtencao,
} from '../../utils/agenda.js';
import { dataLocalIso } from '../../utils/datas.js';
import { aguardarTransicao, comTransicao } from '../../utils/transicao.js';
import { verificarPrazoInteligente } from '../../utils/tarefaParser.js';
import { ConfirmarExclusao } from '../ConfirmarExclusao.jsx';
import { CriacaoRapida } from '../CriacaoRapida.jsx';
import { Marca } from '../Marca.jsx';
import { Tecla } from '../Tecla.jsx';
import { ListaAgrupada, QuadroTarefas } from '../VisualizacoesTarefas.jsx';
import { Dialogo } from '../ui/Dialogo.jsx';
import { Menu } from '../ui/Menu.jsx';
import { BarraLateral } from './BarraLateral.jsx';
import { FaixaSemana } from './FaixaSemana.jsx';
import { PainelResumo } from './PainelResumo.jsx';

const ModalTarefa = lazy(() => import('../ModalTarefa.jsx').then(modulo => ({ default: modulo.ModalTarefa })));
const ModalEstatisticas = lazy(() => import('../ModalEstatisticas.jsx').then(modulo => ({ default: modulo.ModalEstatisticas })));
const WidgetPomodoro = lazy(() => import('../WidgetPomodoro.jsx').then(modulo => ({ default: modulo.WidgetPomodoro })));

const VISOES_SALVAS = new Set(['hoje', '7dias', 'todos', 'status:pendente', 'status:em_andamento', 'status:concluido']);
const titulosVisao = {
  hoje: 'Hoje', '7dias': 'Próximos 7 dias', todos: 'Todas as tarefas', atrasadas: 'Atrasadas',
  'status:pendente': 'Pendentes', 'status:em_andamento': 'Em andamento', 'status:concluido': 'Concluídas',
};
const maiuscula = texto => texto.charAt(0).toUpperCase() + texto.slice(1);

function tituloDaVisao(visao) {
  if (titulosVisao[visao]) return titulosVisao[visao];
  if (visao.startsWith('tag:')) return `#${visao.slice(4)}`;
  if (visao.startsWith('dia:')) return maiuscula(fmtCabecalho.format(new Date(`${visao.slice(4)}T12:00:00`)));
  return 'Tarefas';
}

function Carregando() {
  return (
    <div className="task-skeleton" role="status" aria-label="Carregando tarefas">
      {[68, 52, 74, 46, 60].map((largura, i) => <div key={i}><i /><span style={{ width: `${largura}%` }} /><b /></div>)}
    </div>
  );
}

export function Agenda({ usuario, aoDeslogar, aoAbrirConta }) {
  const { tarefas, porId, carregando, aviso, setAviso, ocupadas, atualizarLista, recarregar, salvar } = useTarefas();
  const ops = useOperacoesAgenda({ tarefas, porId, salvar, setAviso, atualizarLista });
  const [modo, setModo] = useState(() => localStorage.getItem('gerenciador_modo_visualizacao') === 'kanban' ? 'kanban' : 'tabela');
  const [ordenacao, setOrdenacao] = useState(() => normalizarOrdenacao(localStorage.getItem('gerenciador_ordenacao')));
  const [visao, setVisao] = useState(() => {
    const salva = localStorage.getItem('gerenciador_visao');
    return VISOES_SALVAS.has(salva) ? salva : 'hoje';
  });
  const [busca, setBusca] = useState('');
  // No celular a busca fica atrás de um ícone na barra superior; abre ao tocar ou com /.
  const [buscaAberta, setBuscaAberta] = useState(false);
  const buscaAdiada = useDeferredValue(busca);
  const [agora, setAgora] = useState(() => new Date());
  const [editor, setEditor] = useState(null);
  const [confirmacao, setConfirmacao] = useState(null);
  const [estatisticas, setEstatisticas] = useState(false);
  const [focoId, setFocoId] = useState(null);
  const [gaveta, setGaveta] = useState(false);
  const [alternados, setAlternados] = useState(() => new Set());
  const inputBusca = useRef(null);
  const inputBackup = useRef(null);
  const alertas = useAlertasTarefas(tarefas, setAviso);
  const hoje = dataLocalIso(agora);

  const resumo = useMemo(() => resumirAgenda(tarefas, hoje), [tarefas, hoje]);
  const prazos = useMemo(() => new Map(tarefas.map(tarefa => [
    tarefa.id, verificarPrazoInteligente(tarefa.data_termi, tarefa.status, detalhesTarefa(tarefa).hora, agora, hoje),
  ])), [tarefas, agora, hoje]);
  const filtradas = useMemo(() => filtrarAgenda(tarefas, visao, buscaAdiada, hoje), [tarefas, visao, buscaAdiada, hoje]);
  const grupos = useMemo(() => agruparTarefas(filtradas, ordenacao, hoje), [filtradas, ordenacao, hoje]);
  const buscando = !!buscaAdiada.trim();
  // A frase de atenção descreve a visão inteira; durante a busca o subtítulo mostra só quantas foram encontradas.
  const atencao = useMemo(() => (buscando ? { texto: '' } : resumoAtencao(filtradas, hoje, prazos)), [buscando, filtradas, hoje, prazos]);
  const emAndamento = useMemo(() => tarefas.filter(tarefa => tarefa.status === 'em_andamento'), [tarefas]);
  const recolhidos = useMemo(() => new Set(grupos.map(grupo => grupo.id).filter(id => {
    const padrao = id === 'concluidas' && visao !== 'status:concluido' && grupos.length > 1;
    return padrao !== alternados.has(id);
  })), [grupos, visao, alternados]);
  const progresso = resumo.contagens.total ? Math.round(100 * resumo.contagens.concluido / resumo.contagens.total) : 0;
  const foco = porId.get(focoId);

  const escolherVisao = useCallback(nova => {
    // Ao trocar de visão, as tarefas que continuam visíveis deslizam até o novo lugar e as outras entram ou saem.
    comTransicao(() => {
      setVisao(nova);
      setAlternados(new Set());
    }, 'visao');
    setGaveta(false);
    if (VISOES_SALVAS.has(nova)) localStorage.setItem('gerenciador_visao', nova);
  }, []);
  const nova = useCallback((status = 'pendente') => setEditor({ status }), []);
  const fecharEditor = useCallback(() => setEditor(null), []);
  const fecharConfirmacao = useCallback(() => setConfirmacao(null), []);
  const fecharEstatisticas = useCallback(() => setEstatisticas(false), []);
  const fecharFoco = useCallback(() => setFocoId(null), []);
  const alternarGrupo = useCallback(id => comTransicao(() => setAlternados(atual => {
    const proximo = new Set(atual);
    if (!proximo.delete(id)) proximo.add(id);
    return proximo;
  }), 'grupo'), []);

  const { mover, alternarEtapa, mudarPrazo, soltar } = ops;
  // Concluir, iniciar ou excluir tira a linha do lugar. O foco segue para a vizinha, para quem usa teclado não voltar ao topo.
  const comFocoVizinho = useCallback(operacao => async (tarefa, ...resto) => {
    const linha = document.activeElement?.closest?.('.task-row, .board-card');
    const vizinha = linha && (linha.nextElementSibling ?? linha.previousElementSibling);
    const destino = vizinha?.querySelector('.task-check, .task-title') ?? document.getElementById('quick-add');
    const resultado = await operacao(tarefa, ...resto);
    await aguardarTransicao();
    // Espera o React aplicar a mudança no DOM antes de ver se a linha ainda existe.
    await new Promise(pronto => requestAnimationFrame(() => setTimeout(pronto, 0)));
    if (linha && !linha.isConnected && destino?.isConnected) destino.focus();
    else if (linha?.isConnected && document.activeElement === document.body) linha.querySelector('.task-check')?.focus();
    return resultado;
  }, []);

  const acoes = useMemo(() => ({
    mover: comFocoVizinho(mover), nova,
    editar: tarefa => setEditor({ tarefa }),
    excluir: setConfirmacao,
    focar: setFocoId,
    filtrarTag: tag => escolherVisao(`tag:${tag}`),
    etapa: alternarEtapa,
    hoje,
    paraHoje: tarefa => mudarPrazo(tarefa, hoje, 'Prazo movido para hoje.'),
    paraAmanha: tarefa => mudarPrazo(tarefa, deslocarDia(hoje, 1), 'Prazo adiado para amanhã.'),
  }), [comFocoVizinho, mover, nova, alternarEtapa, mudarPrazo, escolherVisao, hoje]);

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
      if (event.key === 'Escape' && (busca || document.activeElement === inputBusca.current)) {
        setBusca('');
        setBuscaAberta(false);
        inputBusca.current?.blur();
      }
      if (event.target.closest?.('input,textarea,select,[contenteditable]')) return;
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        nova();
      } else if (event.key === '/') {
        event.preventDefault();
        setBuscaAberta(true);
        inputBusca.current?.focus();
      }
    }
    window.addEventListener('keydown', teclado);
    return () => window.removeEventListener('keydown', teclado);
  }, [nova, busca]);

  useEffect(() => { if (buscaAberta) inputBusca.current?.focus(); }, [buscaAberta]);

  async function salvarEditor(dados) {
    if (editor?.tarefa) await ops.salvarEdicao(editor.tarefa, dados);
    else await ops.criar('criar-modal', dados, true);
  }

  async function remover() {
    await ops.excluir(confirmacao);
    // O botão que abriu a confirmação sumiu com a linha; o foco vai para a criação rápida.
    document.getElementById('quick-add')?.focus();
    fecharConfirmacao();
  }

  const titulo = tituloDaVisao(visao);
  // Mesmo critério da barra lateral: abertas primeiro, concluídas à parte.
  const abertasVisao = filtradas.filter(tarefa => tarefa.status !== 'concluido').length;
  const concluidasVisao = filtradas.length - abertasVisao;
  const subtitulo = buscando ? `${filtradas.length} ${filtradas.length === 1 ? 'encontrada' : 'encontradas'}`
    : visao === 'hoje' ? maiuscula(fmtCabecalho.format(agora))
    : visao === 'status:concluido' ? `${concluidasVisao} ${concluidasVisao === 1 ? 'concluída' : 'concluídas'}`
    : `${abertasVisao} ${abertasVisao === 1 ? 'aberta' : 'abertas'}${concluidasVisao ? `, ${concluidasVisao} ${concluidasVisao === 1 ? 'concluída' : 'concluídas'}` : ''}`;
  const barraProps = {
    usuario, visao, escolher: escolherVisao, contagens: resumo.contagens, tags: resumo.tags, alertas,
    aoNova: () => { setGaveta(false); nova(); },
    aoEstatisticas: () => { setGaveta(false); setEstatisticas(true); },
    aoAbrirConta: () => { setGaveta(false); aoAbrirConta(); },
    aoDeslogar,
    aoExportar: formato => { setGaveta(false); void ops.exportar(formato, ordenarTarefas(filtradas, ordenacao), usuario, progresso); },
    aoBackup: () => { setGaveta(false); ops.baixarBackup(hoje); },
    aoImportar: () => { setGaveta(false); inputBackup.current?.click(); },
    exportacaoIndisponivel: ops.exportando || !filtradas.length,
    ocupado: carregando || ops.importando,
  };

  // Sem tarefas para mostrar, o erro de carga ocupa a área da lista e o aviso flutuante não se repete.
  const erroNaLista = !carregando && !tarefas.length && !!aviso?.recarregar;
  let conteudo;
  if (carregando && !tarefas.length) conteudo = <Carregando />;
  else if (erroNaLista) conteudo = (
    <div className="empty-state" data-erro="true" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <h2>Não foi possível carregar suas tarefas</h2>
      <p>{aviso.texto}</p>
      <button type="button" className="button" onClick={recarregar}>Tentar novamente</button>
    </div>
  );
  else if (modo === 'kanban') conteudo = <QuadroTarefas tarefas={filtradas} ordenacao={ordenacao} ocupadas={ocupadas} acoes={acoes} prazos={prazos}
    onDropTask={soltar} hoje={hoje} />;
  else if (filtradas.length) conteudo = <ListaAgrupada grupos={grupos} recolhidos={recolhidos} alternarGrupo={alternarGrupo}
    ocupadas={ocupadas} acoes={acoes} prazos={prazos} hoje={hoje} />;
  else if (!tarefas.length) conteudo = (
    <div className="empty-state">
      <h2>Sua agenda está vazia</h2>
      <p>Escreva a primeira tarefa na barra acima, por exemplo “Pagar a conta de luz amanhã”.</p>
      <button type="button" className="button" onClick={() => nova()}>Abrir o formulário completo</button>
    </div>
  );
  else if (buscaAdiada) conteudo = (
    <div className="empty-state">
      <h2>Nada encontrado para “{buscaAdiada}”</h2>
      <p>A busca considera título, tags, etapas, notas e datas{visao !== 'todos' ? ` dentro de ${titulo}` : ''}.</p>
      <div className="empty-actions">
        <button type="button" className="button" onClick={() => setBusca('')}>Limpar busca</button>
        {visao !== 'todos' && <button type="button" className="button" onClick={() => escolherVisao('todos')}>Buscar em todas</button>}
      </div>
    </div>
  );
  else conteudo = (
    <div className="empty-state">
      <h2>{visao === 'hoje' ? 'Nada com prazo para hoje' : 'Nenhuma tarefa nesta visão'}</h2>
      <p>{visao === 'hoje'
        ? resumo.contagens['7dias'] ? `Há ${resumo.contagens['7dias']} ${resumo.contagens['7dias'] === 1 ? 'tarefa' : 'tarefas'} nos próximos 7 dias.` : 'Aproveite para planejar a semana.'
        : 'Escolha outra visão ou crie uma tarefa.'}</p>
      <button type="button" className="button" onClick={() => escolherVisao(visao === 'hoje' ? '7dias' : 'todos')}>
        {visao === 'hoje' ? 'Ver próximos 7 dias' : 'Ver todas'}
      </button>
    </div>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegação"><BarraLateral {...barraProps} /></aside>

      <header className="topbar">
        <button type="button" className="icon-button" aria-label="Abrir menu" title="Menu" aria-expanded={gaveta}
          onClick={() => setGaveta(true)}><MenuIcone size={20} aria-hidden="true" /></button>
        <Marca escopo="" compacta />
        <button type="button" className="icon-button topbar-search" aria-label="Buscar" title="Buscar" aria-expanded={buscaAberta || !!busca}
          aria-controls="busca-campo" onClick={() => setBuscaAberta(true)}><Search size={20} aria-hidden="true" /></button>
        <button type="button" className="icon-button" aria-label="Nova tarefa" title="Nova tarefa" onClick={() => nova()}>
          <Plus size={20} aria-hidden="true" />
        </button>
        <button type="button" className="avatar-button" aria-label="Minha conta" title="Minha conta" onClick={aoAbrirConta}>
          <span className="avatar" aria-hidden="true">{(usuario.nome?.trim() || 'M').charAt(0).toUpperCase()}</span>
        </button>
      </header>

      <main className="workspace" aria-busy={carregando}>
        <div className="workspace-inner">
          <header className="view-header">
            <div className="view-title">
              <h1>{titulo}</h1>
              <p>
                <span>{subtitulo}</span>
                {!carregando && atencao.texto && (
                  <span className="view-finding">
                    {/* Só a parte de atraso fica em vermelho; o resto é informação. */}
                    {atencao.atrasadas > 0 && <span data-alerta="true">{atencao.partes[0]}</span>}
                    {(atencao.atrasadas > 0 ? atencao.partes.slice(1) : atencao.partes).map(parte => `, ${parte}`).join('').replace(atencao.atrasadas > 0 ? /^/ : /^, /, '')}
                  </span>
                )}
                {!carregando && !buscando && !atencao.texto && visao === 'hoje' && tarefas.length > 0 && <span className="view-finding">Nada pendente para hoje</span>}
                {(visao.startsWith('dia:') || visao === 'atrasadas') && (
                  <button type="button" className="text-button view-clear" onClick={() => escolherVisao('hoje')}>
                    <X size={14} aria-hidden="true" />Voltar para Hoje
                  </button>
                )}
              </p>
            </div>
            <div className="search-field" id="busca-campo" data-aberta={buscaAberta || !!busca}>
              <Search size={16} aria-hidden="true" />
              <label className="sr-only" htmlFor="agenda-busca">Buscar tarefas, tags, etapas e notas</label>
              <input id="agenda-busca" ref={inputBusca} type="search" value={busca} placeholder="Buscar"
                aria-keyshortcuts="/" onChange={event => setBusca(event.target.value)}
                onBlur={() => { if (!busca) setBuscaAberta(false); }} />
              {busca ? <button type="button" className="icon-button" aria-label="Limpar busca" onClick={() => {
                setBusca('');
                inputBusca.current.focus();
              }}><X size={15} aria-hidden="true" /></button> : <Tecla>/</Tecla>}
            </div>
          </header>

          <FaixaSemana hoje={hoje} porDia={resumo.porDia} atrasadas={resumo.contagens.atrasadas} visao={visao} aoEscolher={escolherVisao} />

          <CriacaoRapida disabled={ocupadas.has('criar-rapida')} hoje={hoje} onCreate={dados => ops.criar('criar-rapida', dados)} />

          <div className="list-toolbar">
            <div className="segmented" role="group" aria-label="Visualização">
              {[['tabela', 'Lista', LayoutList], ['kanban', 'Quadro', Kanban]].map(([id, nome, Icone]) => (
                <button type="button" key={id} aria-pressed={modo === id} onClick={() => {
                  if (modo !== id) comTransicao(() => setModo(id), 'modo');
                  localStorage.setItem('gerenciador_modo_visualizacao', id);
                }}><Icone size={15} aria-hidden="true" />{nome}</button>
              ))}
            </div>
            {(ops.importando || ops.exportando) && <p className="working" role="status">{ops.importando ? 'Importando backup…' : 'Gerando relatório…'}</p>}
            <Menu rotulo={`Ordenar: ${ORDENACOES.find(([id]) => id === ordenacao)[1]}`} className="button button-quiet sort-button"
              conteudo={<><ArrowDownUp size={15} aria-hidden="true" /><span className="sort-label">Ordenar:</span> {ORDENACOES.find(([id]) => id === ordenacao)[1]}</>}
              itens={ORDENACOES.map(([id, rotulo]) => ({
                id, rotulo, marcado: ordenacao === id, aoSelecionar: () => {
                  comTransicao(() => setOrdenacao(id), 'ordem');
                  localStorage.setItem('gerenciador_ordenacao', id);
                },
              }))} />
          </div>

          <section className="task-area" aria-label={`Tarefas: ${titulo}`} aria-busy={carregando || busca !== buscaAdiada}>
            {conteudo}
          </section>
        </div>
      </main>

      <PainelResumo doDia={resumo.doDia} contagens={resumo.contagens} emAndamento={emAndamento} hoje={hoje}
        aoAbrir={acoes.editar} aoVerTodas={() => escolherVisao('status:em_andamento')} />

      <input ref={inputBackup} type="file" accept=".json,application/json" hidden aria-label="Arquivo de backup de tarefas"
        onChange={event => {
          const arquivo = event.target.files?.[0];
          event.target.value = '';
          void ops.importar(arquivo);
        }} />

      {/* Região viva sempre montada: leitores de tela anunciam a troca do texto, o que não acontece de forma confiável
          quando a região nasce junto com a mensagem. Erros usam role=alert no próprio aviso. */}
      <div className="sr-only" role="status" aria-live="polite">{aviso && !aviso.erro && !erroNaLista ? aviso.texto : ''}</div>
      {aviso && !erroNaLista && (
        <div className="toast" data-error={!!aviso.erro} role={aviso.erro ? 'alert' : undefined}>
          {aviso.erro ? <CircleAlert size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
          <p>{aviso.texto}</p>
          {aviso.recarregar && <button type="button" className="text-button" onClick={recarregar}>Tentar novamente</button>}
          <button type="button" className="icon-button" aria-label="Dispensar mensagem" onClick={() => setAviso(null)}><X size={15} aria-hidden="true" /></button>
        </div>
      )}

      {gaveta && <Dialogo id="gaveta" titulo="Menu" variante="gaveta" fecharAoClicarFora aoFechar={() => setGaveta(false)} rotuloFechar="Fechar menu">
        <BarraLateral {...barraProps} />
      </Dialogo>}

      {/* Um Suspense por item: carregar o editor pela primeira vez não esconde o Pomodoro já aberto. */}
      <Suspense fallback={null}>
        {editor && <ModalTarefa key={editor.tarefa?.id ?? editor.status} tarefaParaEditar={editor.tarefa}
          statusInicial={editor.status} aoSalvar={salvarEditor} aoFechar={fecharEditor}
          aoExcluir={editor.tarefa ? () => { const alvo = editor.tarefa; fecharEditor(); setConfirmacao(alvo); } : undefined} />}
      </Suspense>
      <Suspense fallback={null}>
        {estatisticas && <ModalEstatisticas tarefas={tarefas} aoFechar={fecharEstatisticas} />}
      </Suspense>
      <Suspense fallback={null}>
        {foco && <WidgetPomodoro key={foco.id} tarefaAtiva={foco} aoFechar={fecharFoco}
          aoConcluirTarefa={tarefa => mover(tarefa, 'concluido')} />}
      </Suspense>
      {confirmacao && <ConfirmarExclusao tarefa={confirmacao} onCancel={fecharConfirmacao}
        onConfirm={remover} ocupada={ocupadas.has(confirmacao.id)} />}
    </div>
  );
}
