import { CheckCircle2 } from 'lucide-react';
import { useDialogShortcuts } from '../hooks/useDialogShortcuts.js';

export function ModalSucesso({ email, verificarEmail = true, aoFechar }) {
  const ref = useDialogShortcuts(aoFechar);
  return (
    <div className="dialog-overlay">
      <section ref={ref} className="dialog-surface confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="cadastro-sucesso">
        <CheckCircle2 size={23} className="mb-2 text-(--success-ink)" aria-hidden="true" />
        <h2 id="cadastro-sucesso">Conta criada</h2>
        {verificarEmail
          ? <p>Enviamos um link de confirmação para <strong>{email}</strong>. Confira também a caixa de spam.</p>
          : <p>Você já pode entrar com <strong>{email}</strong> e a senha cadastrada.</p>}
        <div className="dialog-actions"><button type="button" className="ui-button ui-primary" onClick={aoFechar}>Ir para o login</button></div>
      </section>
    </div>
  );
}
