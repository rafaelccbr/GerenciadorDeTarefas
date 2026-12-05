import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

/**
 * Menu de ações acessível (padrão "menu button"): setas, Home/End, Esc e Tab.
 * itens: [{ id, rotulo, icone: Componente, aoSelecionar, perigo, desabilitado, marcado }] ou { separador: true }.
 */
export function Menu({ rotulo, conteudo, itens, className = 'icon-button', alinhar = 'fim', titulo, botaoProps = {} }) {
  const [aberto, setAberto] = useState(false);
  const [paraCima, setParaCima] = useState(false);
  const raiz = useRef(null);
  const lista = useRef(null);
  const botao = useRef(null);
  const id = useId();

  const opcoes = () => [...(lista.current?.querySelectorAll('[role^="menuitem"]:not(:disabled)') ?? [])];
  function fechar(devolverFoco = true) {
    setAberto(false);
    if (devolverFoco) botao.current?.focus();
  }

  useLayoutEffect(() => {
    if (aberto) opcoes()[0]?.focus();
  }, [aberto]);

  function abrir() {
    // Estima a altura para abrir para cima quando não houver espaço abaixo.
    const alvo = botao.current.getBoundingClientRect();
    const altura = itens.filter(Boolean).length * 40 + 12;
    setParaCima(alvo.bottom + altura + 12 > window.innerHeight && alvo.top > altura + 12);
    setAberto(true);
  }

  useEffect(() => {
    if (!aberto) return;
    const fora = event => { if (!raiz.current?.contains(event.target)) setAberto(false); };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  function teclado(event) {
    if (event.nativeEvent.isComposing) return;
    const todas = opcoes();
    const atual = todas.indexOf(document.activeElement);
    const mover = indice => { event.preventDefault(); todas[(indice + todas.length) % todas.length]?.focus(); };
    if (event.key === 'ArrowDown') mover(atual + 1);
    else if (event.key === 'ArrowUp') mover(atual - 1);
    else if (event.key === 'Home') mover(0);
    else if (event.key === 'End') mover(todas.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      fechar();
    } else if (event.key === 'Tab') setAberto(false);
  }

  return (
    <div className="menu" ref={raiz} onKeyDown={aberto ? teclado : undefined}>
      <button type="button" ref={botao} className={className} aria-haspopup="menu" aria-expanded={aberto}
        aria-controls={aberto ? id : undefined} aria-label={rotulo} title={titulo ?? rotulo} {...botaoProps}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={event => {
          if (!aberto && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            abrir();
          }
        }}>
        {conteudo}
      </button>
      {aberto && (
        <div className="menu-panel" id={id} role="menu" ref={lista} aria-label={rotulo}
          data-alinhar={alinhar} data-para-cima={paraCima}>
          {itens.filter(Boolean).map((item, indice) => item.separador
            ? <div role="separator" className="menu-separator" key={`sep-${indice}`} />
            : (
              <button type="button" key={item.id ?? item.rotulo} role={item.marcado === undefined ? 'menuitem' : 'menuitemradio'}
                aria-checked={item.marcado} className="menu-item" data-perigo={item.perigo || undefined}
                disabled={item.desabilitado} tabIndex={-1}
                onClick={() => {
                  fechar(!item.semDevolverFoco);
                  item.aoSelecionar();
                }}>
                {item.icone && <item.icone size={16} aria-hidden="true" />}
                <span>{item.rotulo}</span>
                {item.detalhe && <small>{item.detalhe}</small>}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
