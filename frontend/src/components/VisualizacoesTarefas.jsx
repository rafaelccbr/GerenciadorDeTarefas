import { memo, useState } from 'react';
import { ArrowDownRight, ArrowLeft, ArrowRight, Check, ChevronDown, Clock3, ExternalLink, Flame, GripVertical, Plus, Repeat2, SquarePen, Trash2 } from 'lucide-react';
import { detalhesTarefa, proximoStatus, statusTarefa } from '../utils/agenda.js';
import { formatarData } from '../utils/datas.js';
import { extrairLinksDeTexto, RECORRENCIA_OPCOES } from '../utils/tarefaParser.js';

function Conclusao({ tarefa, titulo, ocupada, mover }) {
  const concluida = tarefa.status === 'concluido';
  const acao = concluida ? 'Desmarcar como concluída' : 'Marcar como concluída';
  return (
    <button type="button" className="task-check" title={acao} aria-label={`${acao}: ${titulo}`}
      disabled={ocupada} aria-pressed={concluida} onClick={() => mover(tarefa, concluida ? 'pendente' : 'concluido')}>
      <span>{concluida && <Check size={13} strokeWidth={2.5} aria-hidden="true" />}</span>
    </button>
  );
}

function Identificacao({ tarefa, dados, ocupada, acoes }) {
  const [expandida, setExpandida] = useState(false);
  const { tituloLimpo, prioridade, tags, recorrencia, subtarefas, notas } = dados;
  const { links, textoObservacao } = extrairLinksDeTexto(notas);
  const feitas = subtarefas.filter(etapa => etapa.feito).length;
  const repeticao = RECORRENCIA_OPCOES.find(item => item.id === recorrencia && item.id !== 'never');
  const detalhes = tags.length > 0 || links.length > 0 || textoObservacao || repeticao || subtarefas.length > 0;
  return (
    <div className="task-identity">
      <Conclusao tarefa={tarefa} titulo={tituloLimpo} ocupada={ocupada} mover={acoes.mover} />
      <div className="task-text">
        <div className="task-title-line">
          <span className="task-title">{tituloLimpo}</span>
          {prioridade !== 'p4' && <span className="task-priority" data-priority={prioridade} title="Prioridade">{prioridade.toUpperCase()}</span>}
        </div>
        {detalhes && (
          <div className="task-metadata">
            {tags.map(tag => <button type="button" className="task-tag" key={tag}
              title={`Filtrar por #${tag}`} onClick={() => acoes.filtrarTag(tag)}>#{tag}</button>)}
            {repeticao && <span className="task-meta"><Repeat2 size={13} aria-hidden="true" />{repeticao.label}</span>}
            {subtarefas.length > 0 && <button type="button" className="task-tag" aria-expanded={expandida}
              title="Clique para ver ou ocultar etapas" onClick={() => setExpandida(valor => !valor)}>
              {feitas}/{subtarefas.length} etapas <ChevronDown size={13} aria-hidden="true" />
            </button>}
            {[...new Set(links)].map(url => <a className="task-tag" href={url} key={url} title={url}
              target="_blank" rel="noopener noreferrer"><ExternalLink size={12} aria-hidden="true" />{new URL(url).hostname}</a>)}
            {textoObservacao && <p className="task-note">{textoObservacao}</p>}
          </div>
        )}
        {expandida && (
          <ul className="task-steps" aria-label={`Etapas de ${tituloLimpo}`}>
            {subtarefas.map((etapa, index) => (
              <li key={index}><label>
                <input type="checkbox" checked={etapa.feito} disabled={ocupada} onChange={() => acoes.etapa(tarefa, index)} />
                <span>{etapa.texto}</span>
              </label></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Prazo({ tarefa, hora, prazo, compacto = false }) {
  return (
    <div className="task-due">
      {compacto && <Clock3 size={14} aria-hidden="true" />}
      <time dateTime={tarefa.data_termi}>{formatarData(tarefa.data_termi)}{hora && ` às ${hora}`}</time>
      {prazo === 'hoje' && <span data-due="hoje">Hoje</span>}
      {prazo === 'atrasada' && <span data-due="atrasada">Atrasada</span>}
    </div>
  );
}

function Acoes({ tarefa, titulo, ocupada, acoes }) {
  return (
    <div className="task-actions">
      <button type="button" className="icon-action" title="Iniciar Foco Pomodoro nesta tarefa" aria-label={`Focar: ${titulo}`}
        onClick={() => acoes.focar(tarefa.id)}><Flame size={16} aria-hidden="true" /><span>Foco</span></button>
      <button type="button" className="icon-action" title="Editar tarefa" aria-label={`Editar: ${titulo}`} disabled={ocupada}
        onClick={() => acoes.editar(tarefa)}><SquarePen size={16} aria-hidden="true" /><span>Editar</span></button>
      <button type="button" className="icon-action destructive-action" title="Excluir tarefa" aria-label={`Excluir: ${titulo}`} disabled={ocupada}
        onClick={() => acoes.excluir(tarefa)}><Trash2 size={16} aria-hidden="true" /><span>Excluir</span></button>
    </div>
  );
}

const Linha = memo(function Linha({ tarefa, ocupada, acoes, prazo }) {
  const dados = detalhesTarefa(tarefa);
  const avancar = proximoStatus[tarefa.status];
  return (
    <tr role="row" data-completed={tarefa.status === 'concluido'} aria-busy={ocupada}>
      <td role="cell" className="task-cell"><Identificacao tarefa={tarefa} dados={dados} ocupada={ocupada} acoes={acoes} /></td>
      <td role="cell" className="task-start"><span>Início</span><time dateTime={tarefa.data_come}>{formatarData(tarefa.data_come)}</time></td>
      <td role="cell" className="task-end"><span>Prazo</span><Prazo tarefa={tarefa} hora={dados.hora} prazo={prazo} /></td>
      <td role="cell" className="task-state">
        <button type="button" className="status-tag" data-status={tarefa.status} disabled={ocupada}
          aria-label={`${statusTarefa[tarefa.status]}. Mudar para ${statusTarefa[avancar]}: ${dados.tituloLimpo}`}
          title="Clique para alternar o status" onClick={() => acoes.mover(tarefa, avancar)}>
          {statusTarefa[tarefa.status]}<ChevronDown size={12} aria-hidden="true" />
        </button>
      </td>
      <td role="cell" className="task-options"><Acoes tarefa={tarefa} titulo={dados.tituloLimpo} ocupada={ocupada} acoes={acoes} /></td>
    </tr>
  );
});

export const TabelaTarefas = memo(function TabelaTarefas({ tarefas, ocupadas, acoes, prazos }) {
  return (
    <table className="agenda-table" aria-label="Lista de tarefas" role="table">
      <thead role="rowgroup"><tr role="row">
        <th scope="col" role="columnheader">Tarefa</th>
        <th scope="col" role="columnheader">Início</th>
        <th scope="col" role="columnheader">Prazo</th>
        <th scope="col" role="columnheader">Status</th>
        <th scope="col" role="columnheader"><span className="sr-only">Ações</span></th>
      </tr></thead>
      <tbody role="rowgroup">
        {tarefas.map(tarefa => <Linha key={tarefa.id} tarefa={tarefa} ocupada={ocupadas.has(tarefa.id)} acoes={acoes} prazo={prazos.get(tarefa.id)} />)}
      </tbody>
    </table>
  );
});

const Cartao = memo(function Cartao({ tarefa, acoes, ocupada, prazo }) {
  const dados = detalhesTarefa(tarefa);
  return (
    <article className="board-task" data-completed={tarefa.status === 'concluido'} aria-busy={ocupada}
      draggable={!ocupada} onDragStart={event => {
        event.dataTransfer.setData('text/plain', String(tarefa.id));
        event.dataTransfer.effectAllowed = 'move';
      }}>
      <GripVertical className="board-grip" size={14} aria-hidden="true" />
      <Identificacao tarefa={tarefa} dados={dados} ocupada={ocupada} acoes={acoes} />
      <div className="board-task-foot">
        <Prazo tarefa={tarefa} hora={dados.hora} prazo={prazo} compacto />
        <Acoes tarefa={tarefa} titulo={dados.tituloLimpo} ocupada={ocupada} acoes={acoes} />
      </div>
      <div className="board-transitions">
        {tarefa.status === 'em_andamento' && (
          <button type="button" className="subtle-button" disabled={ocupada} onClick={() => acoes.mover(tarefa, 'pendente')}>
            <ArrowLeft size={14} aria-hidden="true" />Voltar
          </button>
        )}
        <button type="button" className="subtle-button" disabled={ocupada} onClick={() => acoes.mover(tarefa, proximoStatus[tarefa.status])}>
          {tarefa.status === 'pendente' ? 'Iniciar' : tarefa.status === 'em_andamento' ? 'Concluir' : 'Reabrir tarefa'}
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
});

export const QuadroTarefas = memo(function QuadroTarefas({ tarefas, acoes, ocupadas, prazos, onDropTask }) {
  const [alvo, setAlvo] = useState(null);
  const colunas = { pendente: [], em_andamento: [], concluido: [] };
  for (const tarefa of tarefas) colunas[tarefa.status].push(tarefa);
  return (
    <div className="kanban-board" onDragEnd={() => setAlvo(null)} aria-label="Quadro Kanban">
      {Object.entries(colunas).map(([status, itens]) => (
        <section key={status} className="board-column" aria-labelledby={`coluna-${status}`} data-target={alvo === status}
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
          <header className="board-column-heading" data-status={status}>
            <h3 id={`coluna-${status}`}><i />{statusTarefa[status]} <span>{itens.length}</span></h3>
            <button type="button" className="icon-action" title={`Adicionar tarefa em ${statusTarefa[status]}`}
              aria-label={`Adicionar tarefa em ${statusTarefa[status]}`} onClick={() => acoes.nova(status)}>
              <Plus size={17} aria-hidden="true" />
            </button>
          </header>
          <div className="board-column-tasks">
            {itens.length ? itens.map(tarefa => <Cartao key={tarefa.id} tarefa={tarefa} acoes={acoes} ocupada={ocupadas.has(tarefa.id)} prazo={prazos.get(tarefa.id)} />)
              : <p className="board-empty"><ArrowDownRight size={15} aria-hidden="true" />Nenhuma tarefa</p>}
          </div>
        </section>
      ))}
    </div>
  );
});
