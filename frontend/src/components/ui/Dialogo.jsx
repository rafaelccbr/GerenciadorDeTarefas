import { X } from 'lucide-react';
import { useDialogShortcuts } from '../../hooks/useDialogShortcuts.js';

/**
 * Estrutura comum dos diálogos: camada, superfície, cabeçalho e fechar.
 * variante: "centro" (padrão), "folha" (lateral direita no desktop, tela cheia no celular),
 * "gaveta" (lateral esquerda) e "alerta" (confirmação curta, role alertdialog).
 * Clicar fora só fecha quando fecharAoClicarFora é passado: diálogos com formulário não perdem o que foi digitado.
 */
export function Dialogo({
  id, titulo, descricao, aoFechar, variante = 'centro', className = '', children, rodape,
  bloqueado = false, fecharAoClicarFora = false, rotuloFechar = 'Fechar diálogo', semCabecalho = false,
}) {
  const fechar = () => { if (!bloqueado) aoFechar(); };
  const ref = useDialogShortcuts(fechar);
  const idTitulo = `${id}-titulo`;
  return (
    <div className="dialog-overlay" data-variante={variante}
      onPointerDown={event => { if (fecharAoClicarFora && event.target === event.currentTarget) fechar(); }}>
      <section ref={ref} className={`dialog-surface ${className}`} data-variante={variante}
        role={variante === 'alerta' ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby={idTitulo}
        aria-describedby={descricao ? `${id}-descricao` : undefined}>
        {semCabecalho ? <h2 id={idTitulo} className="sr-only">{titulo}</h2> : (
          <header className="dialog-heading">
            <h2 id={idTitulo}>{titulo}</h2>
            <button type="button" className="icon-button" aria-label={rotuloFechar} aria-keyshortcuts="Escape"
              title="Fechar (Esc)" disabled={bloqueado} onClick={fechar}><X size={18} aria-hidden="true" /></button>
          </header>
        )}
        {descricao && <p id={`${id}-descricao`} className="dialog-description">{descricao}</p>}
        <div className="dialog-body">{children}</div>
        {rodape && <footer className="dialog-footer">{rodape}</footer>}
      </section>
    </div>
  );
}
