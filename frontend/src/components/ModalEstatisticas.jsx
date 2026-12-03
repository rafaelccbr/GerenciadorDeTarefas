import { X } from 'lucide-react';
import { useDialogShortcuts } from '../hooks/useDialogShortcuts.js';
import { detalhesTarefa, statusTarefa } from '../utils/agenda.js';
import { PRIORIDADES, verificarPrazoInteligente } from '../utils/tarefaParser.js';

function resumir(tarefas) {
  const status = { pendente: 0, em_andamento: 0, concluido: 0 };
  const prioridades = Object.fromEntries(Object.keys(PRIORIDADES).map(id => [id, { total: 0, feitas: 0 }]));
  const tags = new Map();
  let paraHoje = 0;
  let atrasadas = 0;
  for (const tarefa of tarefas) {
    const dados = detalhesTarefa(tarefa);
    const prazo = verificarPrazoInteligente(tarefa.data_termi, tarefa.status, dados.hora);
    if (prazo === 'atrasada') atrasadas += 1;
    if (prazo === 'hoje') paraHoje += 1;
    status[tarefa.status] += 1;
    const feita = tarefa.status === 'concluido' ? 1 : 0;
    const prioridade = prioridades[dados.prioridade] ?? prioridades.p4;
    prioridade.total += 1;
    prioridade.feitas += feita;
    for (const tag of dados.tags.length ? dados.tags : [null]) {
      const cad = tags.get(tag) ?? { total: 0, feitas: 0 };
      cad.total += 1;
      cad.feitas += feita;
      tags.set(tag, cad);
    }
  }
  return { status, prioridades, tags: [...tags.entries()].sort((a, b) => b[1].total - a[1].total), paraHoje, atrasadas };
}

export function ModalEstatisticas({ tarefas, aoFechar }) {
  const ref = useDialogShortcuts(aoFechar);
  const { status, prioridades, tags, paraHoje, atrasadas } = resumir(tarefas);
  const total = tarefas.length;
  const percentual = valor => total ? Math.round(valor / total * 100) : 0;
  return (
    <div className="dialog-overlay">
      <section className="dialog-surface stats-dialog" ref={ref} role="dialog" aria-modal="true" aria-labelledby="titulo-estatisticas">
        <header className="dialog-heading">
          <h2 id="titulo-estatisticas">Estatísticas</h2>
          <button type="button" className="icon-action" aria-label="Fechar estatísticas" aria-keyshortcuts="Escape" onClick={aoFechar}><X size={19} /></button>
        </header>
        <div className="stats-content">
          <dl className="stats-overview">
            <div><dt>Concluídas</dt><dd>{status.concluido} <small>de {total}</small></dd></div>
            <div><dt>Vencem hoje</dt><dd>{paraHoje}</dd></div>
            <div><dt>Atrasadas</dt><dd className={atrasadas ? 'text-(--negative)' : ''}>{atrasadas}</dd></div>
          </dl>
          <h3>Distribuição por status</h3>
          {!!total && <div className="stats-bar" aria-hidden="true">
            {Object.entries(status).filter(([, quantidade]) => quantidade > 0).map(([id, quantidade]) => (
              <span key={id} data-status={id} style={{ flex: quantidade }} />
            ))}
          </div>}
          <dl className="stats-status">
            {Object.entries(status).map(([id, quantidade]) => <div key={id}>
              <dt><i data-status={id} />{statusTarefa[id]}</dt><dd>{quantidade} <small>({percentual(quantidade)}%)</small></dd>
            </div>)}
          </dl>
          <h3>Prioridades</h3>
          <dl className="stats-breakdown">
            {Object.entries(prioridades).map(([id, dados]) => <div key={id}>
              <dt>{PRIORIDADES[id].rotulo} · {PRIORIDADES[id].nome}</dt>
              <dd>{dados.total} {dados.total === 1 ? 'tarefa' : 'tarefas'} · {dados.feitas} concluídas</dd>
            </div>)}
          </dl>
          <h3>Conclusão por tag</h3>
          {tags.length ? <dl className="stats-breakdown">{tags.map(([tag, dados]) => <div key={tag ?? ''}>
            <dt>{tag ? `#${tag}` : 'Sem tag'}</dt>
            <dd>{dados.feitas}/{dados.total} <small>({Math.round(100 * dados.feitas / dados.total)}%)</small></dd>
          </div>)}</dl> : <p className="stats-empty">As categorias aparecem quando você adiciona tarefas.</p>}
        </div>
      </section>
    </div>
  );
}
