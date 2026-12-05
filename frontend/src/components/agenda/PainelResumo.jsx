import { detalhesTarefa, rotuloPrazo } from '../../utils/agenda.js';

function Razao({ rotulo, feitas, total }) {
  const pct = total ? Math.round(100 * feitas / total) : 0;
  return (
    <div className="ratio">
      <div className="ratio-labels">
        <span>{rotulo}</span>
        <span className="num">{feitas} de {total} <small>({pct}%)</small></span>
      </div>
      <progress max={total || 1} value={feitas} aria-label={`${rotulo}: ${feitas} de ${total} concluídas`} />
    </div>
  );
}

const atalhos = [
  ['N', 'Nova tarefa'], ['/', 'Buscar'], ['Enter', 'Adicionar pela barra rápida'],
  ['Ctrl + Enter', 'Salvar o formulário'], ['Esc', 'Fechar ou limpar a busca'],
];

/** Coluna de resumo, visível em telas largas. */
export function PainelResumo({ doDia, contagens, emAndamento, hoje, aoAbrir, aoVerTodas }) {
  const visiveis = emAndamento.slice(0, 5);
  return (
    <aside className="summary" aria-label="Resumo">
      <section className="summary-block" aria-labelledby="resumo-progresso">
        <h2 id="resumo-progresso">Progresso</h2>
        <Razao rotulo="Para hoje" feitas={doDia.feitas} total={doDia.total} />
        <Razao rotulo="Todas as tarefas" feitas={contagens.concluido} total={contagens.total} />
      </section>
      <section className="summary-block" aria-labelledby="resumo-andamento">
        <h2 id="resumo-andamento">Em andamento <span className="num">{emAndamento.length}</span></h2>
        {visiveis.length ? <ul className="summary-list">
          {visiveis.map(tarefa => {
            const { tituloLimpo, hora } = detalhesTarefa(tarefa);
            return (
              <li key={tarefa.id}>
                <button type="button" onClick={() => aoAbrir(tarefa)}>
                  <span>{tituloLimpo}</span>
                  <small className="num">{rotuloPrazo(tarefa.data_termi, hora, hoje).curto}</small>
                </button>
              </li>
            );
          })}
        </ul> : <p className="summary-empty">Nada iniciado. Use “Iniciar” no menu de uma tarefa.</p>}
        {emAndamento.length > visiveis.length && <button type="button" className="text-button" onClick={aoVerTodas}>
          Ver as {emAndamento.length}
        </button>}
      </section>
      <section className="summary-block summary-shortcuts" aria-labelledby="resumo-atalhos">
        <h2 id="resumo-atalhos">Atalhos</h2>
        <dl className="shortcut-list">
          {atalhos.map(([tecla, acao]) => <div key={tecla}><dt><kbd>{tecla}</kbd></dt><dd>{acao}</dd></div>)}
        </dl>
      </section>
    </aside>
  );
}
