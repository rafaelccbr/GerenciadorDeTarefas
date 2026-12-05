import { useMemo, useRef, useState } from 'react';
import { CalendarDays, Clock3, Flag, Hash, Plus } from 'lucide-react';
import { rotuloPrazo } from '../utils/agenda.js';
import { montarTarefaNome, parseQuickAdd } from '../utils/tarefaParser.js';
import { Tecla } from './Tecla.jsx';

/** Chips com o que o interpretador entendeu. Reutilizado na demonstração do login. */
export function LeituraTarefa({ dados, prazo, hoje, manual = false }) {
  const { curto } = rotuloPrazo(prazo, '', hoje);
  return (
    <ul className="parse-chips" aria-label="O que foi entendido">
      {/* A chave muda com a data entendida: o chip entra de novo e mostra que a leitura mudou. */}
      <li key={`prazo-${curto}`} data-tipo="prazo" data-padrao={!dados.expressao && !manual}>
        <CalendarDays size={13} aria-hidden="true" />
        <span className="sr-only">Prazo: </span>{curto === 'Hoje' ? 'Hoje' : curto}
        {dados.expressao && !manual && <small>“{dados.expressao.trim()}”</small>}
      </li>
      {dados.hora && <li key="hora" data-tipo="hora"><Clock3 size={13} aria-hidden="true" /><span className="sr-only">Horário: </span>{dados.hora}</li>}
      {dados.tags.map((tag, indice) => <li key={`tag-${indice}`} data-tipo="tag"><Hash size={13} aria-hidden="true" /><span className="sr-only">Tag: </span>{tag}</li>)}
      {dados.prioridade !== 'p4' && <li key={`prioridade-${dados.prioridade}`} data-tipo="prioridade" data-priority={dados.prioridade}>
        <Flag size={13} aria-hidden="true" /><span className="sr-only">Prioridade: </span>{dados.prioridade.toUpperCase()}
      </li>}
    </ul>
  );
}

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
    <form className="composer" onSubmit={submit} data-preenchido={preenchido} aria-busy={disabled}>
      <div className="composer-row">
        <Plus size={18} aria-hidden="true" className="composer-icon" />
        <label className="sr-only" htmlFor="quick-add">Adicionar tarefa com linguagem natural</label>
        <input id="quick-add" ref={input} value={texto} readOnly={disabled} enterKeyHint="done"
          placeholder="Adicionar tarefa: “Revisar slides sexta @14:00 #Faculdade p2”" autoComplete="off"
          aria-describedby={preenchido ? 'quick-add-leitura' : undefined}
          onChange={event => {
            setTexto(event.target.value);
            if (!event.target.value.trim()) setDataManual('');
          }} />
        <button type="submit" className="button button-primary composer-submit" aria-keyshortcuts="Enter"
          disabled={disabled || !dados.titulo || !!invalido} aria-label="Adicionar tarefa">
          <span>{disabled ? 'Salvando…' : 'Adicionar'}</span><Tecla>Enter</Tecla>
        </button>
      </div>
      {preenchido && (
        <div className="composer-read" id="quick-add-leitura">
          {invalido ? <p className="composer-error" role="alert">{invalido}</p>
            : <LeituraTarefa dados={dados} prazo={prazo} hoje={hoje} manual={!!dataManual} />}
          <div className="composer-date">
            <label htmlFor="quick-prazo">Mudar prazo</label>
            <input id="quick-prazo" type="date" value={prazo} readOnly={disabled}
              onChange={event => setDataManual(event.target.value)} />
            {dataManual && <button className="text-button" type="button" disabled={disabled}
              onClick={() => setDataManual('')}>Usar a data do texto</button>}
          </div>
        </div>
      )}
    </form>
  );
}
