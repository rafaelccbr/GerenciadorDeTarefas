import { useState } from 'react';
import { recuperarSenhaApi } from '../services/api.js';
import { Dialogo } from './ui/Dialogo.jsx';

export function ModalRecuperarSenha({ aoFechar }) {
  const [email, setEmail] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [enviado, setEnviado] = useState(false);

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
    <Dialogo id="recuperar" titulo="Recuperar senha" className="account-dialog" aoFechar={aoFechar} bloqueado={salvando}>
      {enviado ? <>
        <p className="form-message" data-tipo="sucesso" role="status">Se houver uma conta com {email.trim()}, você receberá um link para criar uma nova senha.</p>
        <div className="form-actions"><button type="button" className="button button-primary" onClick={aoFechar}>Voltar ao login</button></div>
      </> : <form className="account-form" onSubmit={enviar} aria-busy={salvando}>
        <p className="field-help">Informe o e-mail da sua conta. Enviaremos um link para criar uma nova senha.</p>
        {erro && <p className="form-message" data-tipo="erro" role="alert">{erro}</p>}
        <div className="field"><label htmlFor="recuperar-email">E-mail</label>
          <input id="recuperar-email" data-initial-focus type="email" autoComplete="email" required
            value={email} onChange={event => setEmail(event.target.value)} /></div>
        <div className="form-actions">
          <button type="button" className="button" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button className="button button-primary" disabled={salvando}>{salvando ? 'Enviando…' : 'Enviar link'}</button>
        </div>
      </form>}
    </Dialogo>
  );
}
