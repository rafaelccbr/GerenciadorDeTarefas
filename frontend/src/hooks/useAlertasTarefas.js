import { useEffect, useRef, useState } from 'react';
import { detalhesTarefa } from '../utils/agenda.js';
import { dataLocalIso } from '../utils/datas.js';
import { tocarSomAlerta } from '../utils/tarefaParser.js';

export function notificar(titulo, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try { new Notification(titulo, { body }); } catch { /* Alguns navegadores só aceitam notificações por service worker. */ }
}

export function useAlertasTarefas(tarefas, setAviso) {
  const [ativos, setAtivos] = useState(() => localStorage.getItem('gerenciador_alertas_ativos') === 'true');
  const notificadas = useRef({ data: '', chaves: new Set() });

  async function alternar() {
    try {
      if (!ativos && 'Notification' in window && await Notification.requestPermission() !== 'granted') {
        setAviso({ erro: true, texto: 'Permita notificações nas configurações do navegador para usar os alertas.' });
        return;
      }
      setAtivos(!ativos);
      localStorage.setItem('gerenciador_alertas_ativos', String(!ativos));
      if (!ativos) {
        tocarSomAlerta();
        notificar('Alertas ativados', 'O Organizador avisa quando o horário de uma tarefa estiver próximo.');
      }
      setAviso({ texto: ativos ? 'Alertas desativados.' : 'Alertas ativados.' });
    } catch {
      setAviso({ erro: true, texto: 'Não foi possível configurar os alertas neste navegador.' });
    }
  }

  useEffect(() => {
    if (!ativos || !tarefas.length) return;
    function verificar() {
      const agora = new Date();
      const data = dataLocalIso(agora);
      const minutoAtual = agora.getHours() * 60 + agora.getMinutes();
      if (notificadas.current.data !== data) notificadas.current = { data, chaves: new Set() };
      for (const tarefa of tarefas) {
        if (tarefa.status === 'concluido' || tarefa.data_termi !== data) continue;
        const { tituloLimpo, hora } = detalhesTarefa(tarefa);
        if (!hora) continue;
        const [h, m] = hora.split(':').map(Number);
        const diferenca = h * 60 + m - minutoAtual;
        const chave = `${tarefa.id}-${hora}`;
        if (diferenca < 0 || diferenca > 5 || notificadas.current.chaves.has(chave)) continue;
        notificadas.current.chaves.add(chave);
        tocarSomAlerta();
        notificar('Prazo próximo', `${tituloLimpo} · ${hora}`);
      }
    }
    verificar();
    const timer = setInterval(verificar, 30000);
    return () => clearInterval(timer);
  }, [ativos, tarefas]);

  return { ativos, alternar };
}
