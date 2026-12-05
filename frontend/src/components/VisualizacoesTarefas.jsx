import { memo, useState } from 'react';
import {
  ArrowLeft, ArrowRight, CalendarArrowUp, CalendarClock, Check, ChevronDown, ChevronRight, CircleDot, Ellipsis, ExternalLink, ListChecks,
  Plus, Repeat2, RotateCcw, SquarePen, Timer, Trash2,
} from 'lucide-react';
import { detalhesTarefa, ordenarTarefas, rotuloPrazo, statusTarefa } from '../utils/agenda.js';
import { extrairLinksDeTexto, RECORRENCIA_OPCOES } from '../utils/tarefaParser.js';
import { Menu } from './ui/Menu.jsx';

const transicoes = {
  pendente: [['em_andamento', 'Iniciar', ArrowRight], ['concluido', 'Concluir', Check]],
  em_andamento: [['concluido', 'Concluir', Check], ['pendente', 'Voltar para pendente', ArrowLeft]],
  concluido: [['pendente', 'Reabrir', RotateCcw]],
};

function Conclusao({ tarefa, titulo, prioridade, ocupada, mover }) {
  // Ao concluir, o círculo se preenche e o ✓ é traçado na hora; a linha só muda de grupo depois da gravação.
  const [marcando, setMarcando] = useState(false);
  const concluida = tarefa.status === 'concluido';
  const marcada = concluida || marcando;
  const acao = concluida ? 'Desmarcar como concluída' : 'Marcar como concluída';
  async function alternar() {
    if (concluida) return mover(tarefa, 'pendente');
    setMarcando(true);
    const resposta = await mover(tarefa, 'concluido');
    if (!resposta) setMarcando(false);
  }
  return (
    <button type="button" className="task-check" data-priority={prioridade} data-marcando={marcando || undefined} title={acao}
      aria-label={`${acao}: ${titulo}`} disabled={ocupada} aria-pressed={marcada} onClick={alternar}>
      <span>{marcada && <Check size={12} strokeWidth={3} aria-hidden="true" />}</span>
    </button>
  );
}

function Detalhes({ tarefa, dados, ocupada, acoes, expandida, setExpandida }) {
  const { tituloLimpo, prioridade, tags, recorrencia, subtarefas, notas } = dados;
  // A etapa marcada aparece na hora; se o servidor recusar, volta ao valor salvo.
  const [etapaOtimista, setEtapaOtimista] = useState(null);
  const marcarEtapa = (etapa, index) => {
    setEtapaOtimista({ index, feito: !etapa.feito });
    Promise.resolve(acoes.etapa(tarefa, index)).catch(() => {}).finally(() => setEtapaOtimista(null));
  };
  const { links, textoObservacao } = extrairLinksDeTexto(notas);
  const feitas = subtarefas.filter((etapa, index) => (etapaOtimista?.index === index ? etapaOtimista.feito : etapa.feito)).length;
  const repeticao = RECORRENCIA_OPCOES.find(item => item.id === recorrencia && item.id !== 'never');
  const temMeta = prioridade !== 'p4' || tags.length || links.length || repeticao || subtarefas.length;
  return (
    <>
      {!!temMeta && (
        <div className="task-meta">
          {prioridade !== 'p4' && <span className="task-priority" data-priority={prioridade}>
            <span className="sr-only">Prioridade </span>{prioridade.toUpperCase()}
          </span>}
          {tags.map(tag => <button type="button" className="task-tag" key={tag} title={`Mostrar tarefas com #${tag}`}
            onClick={() => acoes.filtrarTag(tag)}>#{tag}</button>)}
          {subtarefas.length > 0 && <button type="button" className="task-chip" aria-expanded={expandida}
            aria-label={`Etapas: ${feitas} de ${subtarefas.length} concluídas. ${expandida ? 'Ocultar' : 'Mostrar'} etapas`}
            onClick={() => setExpandida(valor => !valor)}>
            <ListChecks size={13} aria-hidden="true" /><span className="num">{feitas}/{subtarefas.length}</span>
            <ChevronDown size={12} aria-hidden="true" className="chip-chevron" />
          </button>}
          {repeticao && <span className="task-chip" title="Recorrência"><Repeat2 size={13} aria-hidden="true" />{repeticao.label}</span>}
          {[...new Set(links)].map(url => <a className="task-chip task-link" href={url} key={url} title={url}
            target="_blank" rel="noopener noreferrer"><ExternalLink size={12} aria-hidden="true" />{new URL(url).hostname.replace(/^www\./, '')}
            <span className="sr-only"> (abre em nova aba)</span></a>)}
        </div>
      )}
      {textoObservacao && <p className="task-note">{textoObservacao}</p>}
      {expandida && (
        <ul className="task-steps" aria-label={`Etapas de ${tituloLimpo}`}>
          {subtarefas.map((etapa, index) => (
            <li key={index}><label>
              <input type="checkbox" checked={etapaOtimista?.index === index ? etapaOtimista.feito : etapa.feito}
                disabled={ocupada} onChange={() => marcarEtapa(etapa, index)} />
              <span>{etapa.texto}</span>
            </label></li>
          ))}
        </ul>
      )}
    </>
  );
}

function Prazo({ tarefa, hora, prazo, hoje }) {
  const { curto, completo } = rotuloPrazo(tarefa.data_termi, hora, hoje);
  return (
    <time className="task-due" dateTime={tarefa.data_termi} data-due={prazo ?? undefined} title={completo}>
      <span className="sr-only">{completo}{prazo === 'atrasada' ? ', atrasada' : prazo === 'passou' ? ', horário já passou' : ''}</span>
      <span aria-hidden="true">{curto}</span>
    </time>
  );
}

/** Atalhos de prazo para tarefas abertas que vencem hoje ou já venceram. */
function prazoRapido(tarefa, ocupada, { hoje, paraHoje, paraAmanha }) {
  const dia = (tarefa.data_termi || '').slice(0, 10);
  if (tarefa.status === 'concluido' || dia > hoje) return [];
  return [
    ...(dia < hoje ? [{ id: 'para-hoje', rotulo: 'Mover para hoje', icone: CalendarClock, desabilitado: ocupada, aoSelecionar: () => paraHoje(tarefa) }] : []),
    { id: 'para-amanha', rotulo: 'Adiar para amanhã', icone: CalendarArrowUp, desabilitado: ocupada, aoSelecionar: () => paraAmanha(tarefa) },
  ];
}

function Acoes({ tarefa, titulo, ocupada, acoes }) {
  const itens = [
    ...transicoes[tarefa.status].map(([status, rotulo, icone]) => ({
      id: status, rotulo, icone, desabilitado: ocupada, aoSelecionar: () => acoes.mover(tarefa, status),
    })),
    ...prazoRapido(tarefa, ocupada, acoes),
    { id: 'foco', rotulo: 'Focar com Pomodoro', icone: Timer, aoSelecionar: () => acoes.focar(tarefa.id) },
    { id: 'editar', rotulo: 'Editar', icone: SquarePen, desabilitado: ocupada, aoSelecionar: () => acoes.editar(tarefa) },
    { separador: true },
    { id: 'excluir', rotulo: 'Excluir', icone: Trash2, perigo: true, desabilitado: ocupada, aoSelecionar: () => acoes.excluir(tarefa) },
  ];
  return (
    <div className="task-actions">
      {tarefa.status !== 'concluido' && <button type="button" className="icon-button task-hover-action" title="Focar com Pomodoro"
        aria-label={`Focar: ${titulo}`} onClick={() => acoes.focar(tarefa.id)}><Timer size={16} aria-hidden="true" /></button>}
      <Menu rotulo={`Mais ações: ${titulo}`} titulo="Mais ações" conteudo={<Ellipsis size={17} aria-hidden="true" />} itens={itens} />
    </div>
  );
}

const Linha = memo(function Linha({ tarefa, ocupada, acoes, prazo, hoje }) {
  const [expandida, setExpandida] = useState(false);
  const dados = detalhesTarefa(tarefa);
  return (
    <li className="task-row" data-completed={tarefa.status === 'concluido'} aria-busy={ocupada} style={{ '--vt-nome': `tarefa-${tarefa.id}` }}>
      <Conclusao tarefa={tarefa} titulo={dados.tituloLimpo} prioridade={dados.prioridade} ocupada={ocupada} mover={acoes.mover} />
      <div className="task-main">
        <div className="task-title-line">
          <button type="button" className="task-title" disabled={ocupada} onClick={() => acoes.editar(tarefa)}>{dados.tituloLimpo}</button>
          {tarefa.status === 'em_andamento' && <span className="status-pill"><CircleDot size={11} aria-hidden="true" />Em andamento</span>}
        </div>
        <Detalhes tarefa={tarefa} dados={dados} ocupada={ocupada} acoes={acoes} expandida={expandida} setExpandida={setExpandida} />
      </div>
      <Acoes tarefa={tarefa} titulo={dados.tituloLimpo} ocupada={ocupada} acoes={acoes} />
      <Prazo tarefa={tarefa} hora={dados.hora} prazo={prazo} hoje={hoje} />
    </li>
  );
});

export const ListaAgrupada = memo(function ListaAgrupada({ grupos, recolhidos, alternarGrupo, ocupadas, acoes, prazos, hoje }) {
  return (
    <div className="task-groups">
      {grupos.map(grupo => {
        const aberto = !recolhidos.has(grupo.id);
        return (
          <section key={grupo.id} className="task-group" data-grupo={grupo.id} aria-labelledby={`grupo-${grupo.id}`}>
            <h3 className="group-heading" id={`grupo-${grupo.id}`} style={{ '--vt-nome': `grupo-${grupo.id}` }}>
              <button type="button" aria-expanded={aberto} onClick={() => alternarGrupo(grupo.id)}>
                <ChevronRight size={15} aria-hidden="true" className="group-chevron" />
                <span>{grupo.titulo}</span>
                <span className="group-count num">{grupo.tarefas.length}</span>
              </button>
            </h3>
            {aberto && <ul className="task-list">
              {grupo.tarefas.map(tarefa => <Linha key={tarefa.id} tarefa={tarefa} ocupada={ocupadas.has(tarefa.id)} acoes={acoes}
                prazo={prazos.get(tarefa.id)} hoje={hoje} />)}
            </ul>}
          </section>
        );
      })}
    </div>
  );
});

const Cartao = memo(function Cartao({ tarefa, acoes, ocupada, prazo, hoje }) {
  const [expandida, setExpandida] = useState(false);
  const dados = detalhesTarefa(tarefa);
  return (
    <article className="board-card" data-completed={tarefa.status === 'concluido'} aria-busy={ocupada}
      style={{ '--vt-nome': `tarefa-${tarefa.id}` }}
      draggable={!ocupada} onDragStart={event => {
        event.dataTransfer.setData('text/plain', String(tarefa.id));
        event.dataTransfer.effectAllowed = 'move';
      }}>
      <div className="board-card-top">
        <Conclusao tarefa={tarefa} titulo={dados.tituloLimpo} prioridade={dados.prioridade} ocupada={ocupada} mover={acoes.mover} />
        <button type="button" className="task-title" disabled={ocupada} onClick={() => acoes.editar(tarefa)}>{dados.tituloLimpo}</button>
      </div>
      <div className="board-card-body">
        <Detalhes tarefa={tarefa} dados={dados} ocupada={ocupada} acoes={acoes} expandida={expandida} setExpandida={setExpandida} />
      </div>
      <div className="board-card-foot">
        <Prazo tarefa={tarefa} hora={dados.hora} prazo={prazo} hoje={hoje} />
        <Acoes tarefa={tarefa} titulo={dados.tituloLimpo} ocupada={ocupada} acoes={acoes} />
      </div>
    </article>
  );
});

export const QuadroTarefas = memo(function QuadroTarefas({ tarefas, ordenacao, acoes, ocupadas, prazos, onDropTask, hoje }) {
  const [alvo, setAlvo] = useState(null);
  const colunas = { pendente: [], em_andamento: [], concluido: [] };
  // Cada coluna segue a mesma ordenação escolhida na barra da lista.
  for (const tarefa of ordenarTarefas(tarefas, ordenacao)) colunas[tarefa.status].push(tarefa);
  return (
    <div className="board" role="region" onDragEnd={() => setAlvo(null)} aria-label="Quadro por status">
      {Object.entries(colunas).map(([status, itens]) => (
        <section key={status} className="board-column" aria-labelledby={`coluna-${status}`} data-target={alvo === status}
          style={{ '--vt-nome': `coluna-${status}` }}
          data-status={status}
          onDragOver={event => {
            if (event.dataTransfer.effectAllowed !== 'move') return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            setAlvo(status);
          }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setAlvo(null); }}
          onDrop={event => {
            event.preventDefault();
            setAlvo(null);
            onDropTask(Number(event.dataTransfer.getData('text/plain')), status);
          }}>
          <header className="board-column-heading">
            <h3 id={`coluna-${status}`}><i aria-hidden="true" />{statusTarefa[status]} <span className="num">{itens.length}</span></h3>
            {status !== 'concluido' && <button type="button" className="icon-button" title={`Adicionar tarefa em ${statusTarefa[status]}`}
              aria-label={`Adicionar tarefa em ${statusTarefa[status]}`} onClick={() => acoes.nova(status)}>
              <Plus size={16} aria-hidden="true" />
            </button>}
          </header>
          <div className="board-column-tasks">
            {itens.length ? itens.map(tarefa => <Cartao key={tarefa.id} tarefa={tarefa} acoes={acoes} ocupada={ocupadas.has(tarefa.id)}
              prazo={prazos.get(tarefa.id)} hoje={hoje} />)
              : <p className="board-empty">{status === 'concluido' ? 'Arraste para cá o que terminar.' : 'Nenhuma tarefa nesta visão.'}</p>}
          </div>
        </section>
      ))}
    </div>
  );
});
