import { useState } from 'react';
import { redefinirSenhaApi } from '../services/api.js';
import { erroSenha } from '../utils/senha.js';
import { CampoSenha } from './CampoSenha.jsx';
import { Dialogo } from './ui/Dialogo.jsx';

export function ModalRedefinirSenha({ token, aoFechar }) {
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState(false);

  async function salvar(event) {
    event.preventDefault();
    if (salvando) return;
    const mensagem = erroSenha(senha, confirmacao);
    setErro(mensagem);
    if (mensagem) return;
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
    <Dialogo id="redefinir" titulo="Criar nova senha" className="account-dialog" aoFechar={aoFechar} bloqueado={salvando}>
      {sucesso ? <>
        <p role="status" className="form-message" data-tipo="sucesso">Senha atualizada. Entre com a nova senha.</p>
        <div className="form-actions"><button type="button" className="button button-primary" onClick={aoFechar}>Voltar ao login</button></div>
      </> : <form onSubmit={salvar} className="account-form" aria-busy={salvando}>
        {erro && <p role="alert" className="form-message" data-tipo="erro">{erro}</p>}
        <CampoSenha id="reset-password" rotulo="Nova senha" value={senha} onChange={setSenha} />
        <p className="field-help">Use de 8 a 128 caracteres, com uma maiúscula, um número e um símbolo.</p>
        <CampoSenha id="reset-confirm" rotulo="Confirmar senha" value={confirmacao} onChange={setConfirmacao} />
        <div className="form-actions">
          <button type="button" className="button" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button className="button button-primary" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar nova senha'}</button>
        </div>
      </form>}
    </Dialogo>
  );
}
