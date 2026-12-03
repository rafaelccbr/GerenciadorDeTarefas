import { useState } from 'react';
import { X } from 'lucide-react';
import { useDialogShortcuts } from '../hooks/useDialogShortcuts.js';
import { recuperarSenhaApi } from '../services/api.js';

export function ModalRecuperarSenha({ aoFechar }) {
  const [email, setEmail] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [enviado, setEnviado] = useState(false);
  const ref = useDialogShortcuts(aoFechar);

  async function enviar(event) {
    event.preventDefault();
    if (salvando) return;
    setErro('');
    setSalvando(true);
    try {
      await recuperarSenhaApi(email.trim());
      setEnviado(true);
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="dialog-overlay">
      <section className="dialog-surface account-dialog" ref={ref} role="dialog" aria-modal="true" aria-labelledby="recuperar-titulo">
        <header className="dialog-heading">
          <h2 id="recuperar-titulo">Recuperar senha</h2>
          <button type="button" className="icon-action" aria-label="Fechar diálogo" onClick={aoFechar}><X size={19} /></button>
        </header>
        <div className="account-scroll">
          {enviado ? <>
            <p className="form-success" role="status">Se houver uma conta com esse e-mail, você receberá um link para redefinir a senha.</p>
            <div className="dialog-actions mt-3"><button type="button" className="ui-button ui-primary" onClick={aoFechar}>Voltar ao login</button></div>
          </> : <form className="account-form" onSubmit={enviar} aria-busy={salvando}>
            <p className="account-caption">Informe o e-mail cadastrado para receber um link de redefinição.</p>
            {erro && <p className="form-error" role="alert">{erro}</p>}
            <div className="field"><label htmlFor="recuperar-email">E-mail</label>
              <input id="recuperar-email" data-initial-focus type="email" autoComplete="email" required
                value={email} onChange={event => setEmail(event.target.value)} /></div>
            <div className="dialog-actions">
              <button type="button" className="ui-button" onClick={aoFechar}>Cancelar</button>
              <button className="ui-button ui-primary" disabled={salvando}>{salvando ? 'Enviando…' : 'Enviar link'}</button>
            </div>
          </form>}
        </div>
      </section>
    </div>
  );
}
