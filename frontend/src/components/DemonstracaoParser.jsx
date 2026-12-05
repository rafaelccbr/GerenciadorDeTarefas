import { useMemo, useState } from 'react';
import { deslocarDia, diaSemanaCurto } from '../utils/agenda.js';
import { dataLocalIso } from '../utils/datas.js';
import { parseQuickAdd } from '../utils/tarefaParser.js';
import { LeituraTarefa } from './CriacaoRapida.jsx';

const EXEMPLO = 'Revisar slides do seminário sexta @14:00 #Faculdade p2';

/** Demonstração no login: o mesmo interpretador da criação rápida, sobre o texto que a pessoa digitar. */
export function DemonstracaoParser() {
  const [texto, setTexto] = useState(EXEMPLO);
  const hoje = dataLocalIso();
  const dados = useMemo(() => parseQuickAdd(texto, new Date(`${hoje}T12:00:00`)), [texto, hoje]);
  const dias = Array.from({ length: 7 }, (_, i) => deslocarDia(hoje, i));
  const naSemana = dias.includes(dados.dataTermi);
  return (
    <div className="demo">
      <label htmlFor="demo-texto" className="demo-label">Experimente escrever uma tarefa</label>
      <input id="demo-texto" className="demo-input" value={texto} autoComplete="off" spellCheck="false"
        onChange={event => setTexto(event.target.value)} />
      <div className="demo-result">
        <p className="demo-title">{dados.titulo || 'Escreva o que precisa ser feito'}</p>
        <LeituraTarefa dados={dados} prazo={dados.dataTermi} hoje={hoje} />
      </div>
      <ol className="demo-week" aria-hidden="true" data-fora={!naSemana || undefined}>
        {dias.map((dia, i) => (
          <li key={dia} data-alvo={dia === dados.dataTermi || undefined} data-hoje={i === 0 || undefined}>
            <span>{i === 0 ? 'Hoje' : diaSemanaCurto(dia)}</span>
            <b className="num">{Number(dia.slice(8))}</b>
          </li>
        ))}
      </ol>
      {texto !== EXEMPLO && <button type="button" className="text-button demo-reset" onClick={() => setTexto(EXEMPLO)}>Voltar ao exemplo</button>}
    </div>
  );
}
