import { useEffect, useState } from 'react';
import { Check, Maximize2, Minimize2, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { notificar } from '../hooks/useAlertasTarefas.js';
import { detalhesTarefa } from '../utils/agenda.js';
import { tocarSomAlerta } from '../utils/tarefaParser.js';

const modos = {
  foco: { nome: 'Foco', minutos: 25 },
  curta: { nome: 'Pausa', minutos: 5 },
  longa: { nome: 'Descanso', minutos: 15 },
};

const segundosModo = id => modos[id].minutos * 60;
const RAIO = 62;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;
const restante = fim => Math.max(0, Math.ceil((fim - Date.now()) / 1000));

export function WidgetPomodoro({ tarefaAtiva, aoFechar, aoConcluirTarefa }) {
  const [modo, setModo] = useState('foco');
  const [total, setTotal] = useState(segundosModo('foco'));
  const [segundos, setSegundos] = useState(segundosModo('foco'));
  const [fim, setFim] = useState(() => Date.now() + segundosModo('foco') * 1000);
  // No celular o relógio começa como barra compacta para não cobrir a lista; um toque expande.
  const [minimizado, setMinimizado] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const [ciclos, setCiclos] = useState(0);
  // Conta os fins de ciclo; a chave do anel muda e a animação de pulso toca uma vez.
  const [fins, setFins] = useState(0);
  const { tituloLimpo } = detalhesTarefa(tarefaAtiva);
  const rodando = fim !== null;

  useEffect(() => {
    if (fim === null) return;
    let terminou = false;
    function atualizar() {
      if (terminou) return;
      const valor = restante(fim);
      setSegundos(valor);
      if (valor) return;
      terminou = true;
      setFim(null);
      if (modo === 'foco') setCiclos(atual => atual + 1);
      setFins(atual => atual + 1);
      tocarSomAlerta('pomodoro');
      notificar(modo === 'foco' ? 'Sessão de foco concluída' : 'Pausa concluída', tituloLimpo);
    }
    const timer = setInterval(atualizar, 1000);
    document.addEventListener('visibilitychange', atualizar);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', atualizar);
    };
  }, [fim, modo, tituloLimpo]);

  function resetar(novoModo = modo) {
    setModo(novoModo);
    setFim(null);
    setTotal(segundosModo(novoModo));
    setSegundos(segundosModo(novoModo));
  }

  function alternar() {
    if (rodando) {
      setSegundos(restante(fim));
      setFim(null);
    } else {
      const duracao = segundos || total;
      setSegundos(duracao);
      setFim(Date.now() + duracao * 1000);
    }
  }

  function adicionarTempo() {
    const duracao = rodando ? restante(fim) : segundos;
    setTotal(total + 300);
    setSegundos(duracao + 300);
    if (rodando) setFim(fim + 300000);
  }

  const tempo = `${String(Math.floor(segundos / 60)).padStart(2, '0')}:${String(segundos % 60).padStart(2, '0')}`;
  const Icone = rodando ? Pause : Play;

  if (minimizado) return (
    <section className="focus-widget focus-minimized" aria-label="Pomodoro minimizado">
      <Timer size={17} aria-hidden="true" />
      <span className="focus-time">{tempo}</span>
      <span className="focus-mini-title">{tituloLimpo}</span>
      <button type="button" className="icon-button" onClick={alternar} title={rodando ? 'Pausar' : 'Continuar'}
        aria-label={rodando ? 'Pausar' : 'Continuar'}><Icone size={16} aria-hidden="true" /></button>
      <button type="button" className="icon-button" onClick={() => setMinimizado(false)} title="Expandir Pomodoro"
        aria-label="Expandir Pomodoro"><Maximize2 size={16} aria-hidden="true" /></button>
    </section>
  );

  return (
    <section className="focus-widget" aria-label="Pomodoro">
      <header className="focus-heading">
        <h2><Timer size={18} aria-hidden="true" />Pomodoro</h2>
        <div>
          <button type="button" className="icon-button" title="Minimizar" aria-label="Minimizar Pomodoro"
            onClick={() => setMinimizado(true)}><Minimize2 size={16} aria-hidden="true" /></button>
          <button type="button" className="icon-button" title="Fechar Pomodoro" aria-label="Fechar Pomodoro"
            onClick={aoFechar}><X size={19} aria-hidden="true" /></button>
        </div>
      </header>
      <div className="focus-task"><span>{tituloLimpo}</span>
        {tarefaAtiva.status !== 'concluido' && <button type="button" className="text-button"
          onClick={() => aoConcluirTarefa(tarefaAtiva)}><Check size={15} aria-hidden="true" />Concluir tarefa</button>}
      </div>
      <div className="focus-modes" role="group" aria-label="Modo do temporizador">
        {Object.entries(modos).map(([id, dados]) => (
          <button type="button" key={id} aria-pressed={modo === id} onClick={() => resetar(id)}>
            {dados.nome}<span>{dados.minutos} min</span>
          </button>
        ))}
      </div>
      <div className="focus-clock">
        <div className="focus-ring" key={fins} data-fim={fins > 0 && !rodando && segundos === 0 ? true : undefined}>
          {/* O anel se fecha conforme o tempo passa. A barra <progress> continua para leitores de tela. */}
          <svg viewBox="0 0 140 140" aria-hidden="true">
            <circle className="focus-ring-track" cx="70" cy="70" r={RAIO} />
            <circle className="focus-ring-value" cx="70" cy="70" r={RAIO} strokeDasharray={CIRCUNFERENCIA}
              strokeDashoffset={CIRCUNFERENCIA * (segundos / (total || 1))} />
          </svg>
          <span className="focus-time" role="timer">{tempo}</span>
        </div>
        <progress className="sr-only" aria-label="Tempo decorrido" max={total} value={Math.max(0, total - segundos)} />
        {ciclos > 0 && <span className="focus-cycles">{ciclos} {ciclos === 1 ? 'ciclo concluído' : 'ciclos concluídos'}</span>}
      </div>
      <div className="focus-actions">
        <button type="button" className="button button-primary" onClick={alternar}>
          <Icone size={17} aria-hidden="true" />{rodando ? 'Pausar' : 'Iniciar'}
        </button>
        <button type="button" className="button" title="Adicionar +5 minutos" onClick={adicionarTempo}>+5 min</button>
        <button type="button" className="button" title="Reiniciar cronômetro" aria-label="Reiniciar cronômetro"
          onClick={() => resetar()}><RotateCcw size={16} aria-hidden="true" /></button>
      </div>
    </section>
  );
}
