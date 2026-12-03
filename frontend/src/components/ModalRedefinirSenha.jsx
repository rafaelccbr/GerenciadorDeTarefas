import { useState } from 'react';
import { X } from 'lucide-react';
import { useDialogShortcuts } from '../hooks/useDialogShortcuts.js';
import { redefinirSenhaApi } from '../services/api.js';
import { CampoSenha } from './CampoSenha.jsx';

export function ModalRedefinirSenha({ token, aoFechar }) {
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const ref = useDialogShortcuts(() => { if (!salvando) aoFechar(); });

  async function salvar(event) {
    event.preventDefault();
    if (salvando) return;
    setErro('');
    if (senha.length < 8 || senha !== confirmacao) {
      setErro(senha.length < 8 ? 'Use pelo menos 8 caracteres.' : 'As senhas não coincidem.');
      return;
    }
    setSalvando(true);
    try {
      await redefinirSenhaApi(token, senha);
      setSucesso(true);
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="dialog-overlay">
      <section ref={ref} role="dialog" aria-modal="true" aria-labelledby="reset-title" className="dialog-surface account-dialog">
        <header className="dialog-heading">
          <h2 id="reset-title">Redefinir senha</h2>
          <button className="icon-action" type="button" disabled={salvando} aria-label="Fechar diálogo" onClick={aoFechar}><X size={19} /></button>
        </header>
        <div className="account-scroll">
          {sucesso ? <>
            <p role="status" className="form-success">Senha atualizada. Entre com sua nova senha.</p>
            <div className="dialog-actions mt-3"><button type="button" className="ui-button ui-primary" onClick={aoFechar}>Voltar ao login</button></div>
          </> : <form onSubmit={salvar} className="account-form" aria-busy={salvando}>
            {erro && <p role="alert" className="form-error">{erro}</p>}
            <CampoSenha id="reset-password" rotulo="Nova senha" value={senha} onChange={setSenha} />
            <p className="account-caption">Use de 8 a 128 caracteres.</p>
            <CampoSenha id="reset-confirm" rotulo="Confirmar senha" value={confirmacao} onChange={setConfirmacao} />
            <div className="dialog-actions">
              <button type="button" className="ui-button" onClick={aoFechar} disabled={salvando}>Cancelar</button>
              <button className="ui-button ui-primary" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar nova senha'}</button>
            </div>
          </form>}
        </div>
      </section>
    </div>
  );
}
