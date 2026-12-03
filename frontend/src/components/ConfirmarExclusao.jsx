import { useDialogShortcuts } from '../hooks/useDialogShortcuts.js';
import { detalhesTarefa } from '../utils/agenda.js';

export function ConfirmarExclusao({ tarefa, onCancel, onConfirm, ocupada }) {
  const ref = useDialogShortcuts(onCancel);
  return (
    <div className="dialog-overlay">
      <section ref={ref} className="dialog-surface confirm-dialog" role="alertdialog" aria-modal="true"
        aria-labelledby="remover-titulo" aria-describedby="remover-texto">
        <h2 id="remover-titulo">Excluir tarefa?</h2>
        <p id="remover-texto">“{detalhesTarefa(tarefa).tituloLimpo}” será removida da sua lista.</p>
        <div className="dialog-actions">
          <button type="button" className="ui-button" onClick={onCancel}>Cancelar</button>
          <button type="button" className="ui-button ui-danger" disabled={ocupada} onClick={onConfirm}>
            {ocupada ? 'Excluindo…' : 'Excluir tarefa'}
          </button>
        </div>
      </section>
    </div>
  );
}
