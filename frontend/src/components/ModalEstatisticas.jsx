import { detalhesTarefa, statusTarefa } from '../utils/agenda.js';
import { PRIORIDADES, verificarPrazoInteligente } from '../utils/tarefaParser.js';
import { Dialogo } from './ui/Dialogo.jsx';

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
    if (prazo === 'hoje' || prazo === 'passou') paraHoje += 1;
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

const pct = (parte, total) => total ? Math.round(100 * parte / total) : 0;

function Tabela({ titulo, cabecalho, linhas }) {
  return (
    <table className="stats-table">
      <caption>{titulo}</caption>
      <thead><tr><th scope="col">{cabecalho}</th><th scope="col" className="num">Concluídas</th><th scope="col" className="num">Total</th><th scope="col" className="num">%</th></tr></thead>
      <tbody>
        {linhas.map(([rotulo, dados]) => (
          <tr key={rotulo}>
            <th scope="row">{rotulo}</th>
            <td className="num">{dados.feitas}</td>
            <td className="num">{dados.total}</td>
            <td className="num">{dados.total ? `${pct(dados.feitas, dados.total)}%` : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ModalEstatisticas({ tarefas, aoFechar }) {
  const { status, prioridades, tags, paraHoje, atrasadas } = resumir(tarefas);
  const total = tarefas.length;
  return (
    <Dialogo id="estatisticas" titulo="Estatísticas" fecharAoClicarFora className="stats-dialog" aoFechar={aoFechar} rotuloFechar="Fechar estatísticas">
      <dl className="stats-strip">
        <div><dt>Concluídas</dt><dd className="num">{status.concluido}<small> de {total}</small></dd></div>
        <div><dt>Para hoje</dt><dd className="num">{paraHoje}</dd></div>
        <div><dt>Atrasadas</dt><dd className="num" data-alerta={atrasadas > 0}>{atrasadas}</dd></div>
      </dl>

      <section className="stats-section" aria-labelledby="stats-status">
        <h3 id="stats-status">Por status</h3>
        {total > 0 ? <div className="stats-bar" aria-hidden="true">
          {Object.entries(status).filter(([, quantidade]) => quantidade > 0).map(([id, quantidade]) => (
            <span key={id} data-status={id} style={{ flexGrow: quantidade }} />
          ))}
        </div> : <div className="stats-bar" aria-hidden="true" data-vazio="true" />}
        <dl className="stats-legend">
          {Object.entries(status).map(([id, quantidade]) => <div key={id}>
            <dt><i data-status={id} aria-hidden="true" />{statusTarefa[id]}</dt>
            <dd className="num">{quantidade} <small>{pct(quantidade, total)}%</small></dd>
          </div>)}
        </dl>
      </section>

      <Tabela titulo="Por prioridade" cabecalho="Prioridade"
        linhas={Object.entries(prioridades).map(([id, dados]) => [`${PRIORIDADES[id].rotulo} ${PRIORIDADES[id].nome}`, dados])} />

      {tags.length ? <Tabela titulo="Por tag" cabecalho="Tag" linhas={tags.map(([tag, dados]) => [tag ? `#${tag}` : 'Sem tag', dados])} />
        : <p className="stats-empty">As tags aparecem aqui quando você marca tarefas com #.</p>}
    </Dialogo>
  );
}
