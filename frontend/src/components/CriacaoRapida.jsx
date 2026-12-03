import { useMemo, useRef, useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { formatarData } from '../utils/datas.js';
import { montarTarefaNome, parseQuickAdd } from '../utils/tarefaParser.js';
import { Tecla } from './Tecla.jsx';

export function CriacaoRapida({ onCreate, disabled, hoje }) {
  const [texto, setTexto] = useState('');
  const [dataManual, setDataManual] = useState('');
  const input = useRef(null);
  const preenchido = !!texto.trim();
  const dados = useMemo(() => parseQuickAdd(texto, new Date(`${hoje}T12:00:00`)), [texto, hoje]);
  const prazo = dataManual || dados.dataTermi;
  const invalido = dados.erroData && !dataManual;

  async function submit(event) {
    event.preventDefault();
    if (disabled || !dados.titulo || invalido) return;
    const gravada = await onCreate({
      nome: montarTarefaNome({ ...dados, titulo: dados.titulo }),
      data_come: prazo < hoje ? prazo : hoje,
      data_termi: prazo,
      status: 'pendente',
    });
    if (gravada) {
      setTexto('');
      setDataManual('');
      input.current?.focus();
    }
  }

  return (
    <form className="quick-composer" onSubmit={submit}>
      <div className="quick-composer-row">
        <Plus size={18} aria-hidden="true" />
        <label className="sr-only" htmlFor="quick-add">Adicionar tarefa com linguagem natural</label>
        <input id="quick-add" ref={input} value={texto} readOnly={disabled}
          placeholder="Adicionar tarefa…" autoComplete="off"
          onChange={event => {
            setTexto(event.target.value);
            if (!event.target.value.trim()) setDataManual('');
          }} />
        <button type="submit" className="ui-button ui-primary primary-button" aria-keyshortcuts="Enter"
          disabled={disabled || !dados.titulo || !!invalido} aria-label="Adicionar tarefa">
          <span>Adicionar</span><Tecla>Enter</Tecla>
        </button>
      </div>
      {preenchido && (
        <div className="quick-preview">
          <label htmlFor="quick-prazo"><CalendarDays size={15} aria-hidden="true" /> Prazo</label>
          <input id="quick-prazo" type="date" value={prazo} readOnly={disabled}
            onChange={event => setDataManual(event.target.value)} />
          {dataManual ? (
            <button className="subtle-button" type="button" disabled={disabled}
              onClick={() => setDataManual('')}>Usar data sugerida</button>
          ) : (
            <span className={invalido ? 'text-(--negative)' : ''}>
              {invalido || (dados.expressao ? `“${dados.expressao}” → ${formatarData(prazo)}` : 'Hoje por padrão')}
            </span>
          )}
        </div>
      )}
    </form>
  );
}
