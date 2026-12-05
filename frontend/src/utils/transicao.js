import { flushSync } from 'react-dom';

/*
 * Transições de visualização (View Transitions API) para mudanças na lista.
 * Cada tarefa e cada cabeçalho de grupo tem um view-transition-name próprio, então o navegador anima
 * a posição antiga até a nova: concluir, mudar de grupo, reordenar, filtrar e abrir ou fechar grupos.
 * Sem suporte no navegador, com movimento reduzido ou em listas muito grandes, a mudança acontece direto.
 */

const LIMITE_ITENS = 160;
let atual = null;

const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Aplica `atualizar` (um setState) dentro de uma transição. `tipo` vira data-transicao no <html> durante a animação. */
export function comTransicao(atualizar, tipo = 'dados') {
  const itens = document.querySelectorAll('.task-row, .board-card').length;
  if (!document.startViewTransition || document.hidden || semMovimento() || itens > LIMITE_ITENS) {
    atualizar();
    return;
  }
  const raiz = document.documentElement;
  raiz.dataset.transicao = tipo;
  const transicao = document.startViewTransition(() => flushSync(atualizar));
  atual = transicao;
  // Uma transição interrompida por outra rejeita as promessas; não é erro para o usuário.
  transicao.ready.catch(() => {});
  transicao.finished.catch(() => {}).finally(() => {
    if (atual === transicao) {
      atual = null;
      delete raiz.dataset.transicao;
    }
  });
}

/** Resolve quando a mudança da transição em andamento já está no DOM. */
export function aguardarTransicao() {
  return atual ? atual.updateCallbackDone.catch(() => {}) : Promise.resolve();
}
