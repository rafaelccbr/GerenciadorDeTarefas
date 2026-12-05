import { detalhesTarefa } from '../utils/agenda.js';
import { Dialogo } from './ui/Dialogo.jsx';

export function ConfirmarExclusao({ tarefa, onCancel, onConfirm, ocupada }) {
  return (
    <Dialogo id="remover" titulo="Excluir tarefa?" variante="alerta" className="confirm-dialog" aoFechar={onCancel} bloqueado={ocupada}
      descricao={`“${detalhesTarefa(tarefa).tituloLimpo}” e as etapas dela serão removidas da sua agenda. Não é possível desfazer.`}
      rodape={<>
        <button type="button" className="button" onClick={onCancel} disabled={ocupada} data-initial-focus>Cancelar</button>
        <button type="button" className="button button-danger" disabled={ocupada} onClick={onConfirm}>
          {ocupada ? 'Excluindo…' : 'Excluir tarefa'}
        </button>
      </>} />
  );
}
