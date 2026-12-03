import { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { cadastroApi } from '../services/api.js';
import { erroSenha, requisitosSenha } from '../utils/senha.js';
import { Marca } from './Marca.jsx';
import { CampoSenha } from './CampoSenha.jsx';

export function Cadastro({ aoVoltarParaLogin, aoAbrirTermos, aoCadastroSucesso }) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [aceitou, setAceitou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  async function enviar(event) {
    event.preventDefault();
    if (salvando) return;
    const mensagem = !nome.trim() ? 'Informe seu nome.' : erroSenha(senha, confirmacao);
    if (mensagem || !aceitou) {
      setErro(mensagem || 'Aceite os termos de uso e a política de privacidade.');
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      await cadastroApi(nome.trim(), email.trim(), senha);
      aoCadastroSucesso(email.trim());
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="auth-shell auth-transition">
      <header><Marca /></header>
      <div className="register-overlay">
        <button type="button" className="subtle-button register-back" onClick={aoVoltarParaLogin}>
          <ArrowLeft size={16} aria-hidden="true" />Voltar para entrar
        </button>
        <section className="auth-form" aria-labelledby="cadastro-titulo">
          <h1 id="cadastro-titulo">Crie sua conta</h1>
          <p>Comece a organizar sua agenda.</p>
          {erro && <p className="form-error" role="alert">{erro}</p>}
          <form onSubmit={enviar} aria-busy={salvando}>
            <div className="field"><label htmlFor="cadastro-nome">Nome completo</label>
              <input id="cadastro-nome" autoComplete="name" required value={nome} onChange={event => setNome(event.target.value)} /></div>
            <div className="field"><label htmlFor="cadastro-email">E-mail</label>
              <input id="cadastro-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></div>
            <CampoSenha id="cadastro-senha" rotulo="Senha" value={senha} onChange={setSenha} />
            <ul className="password-requirements" aria-label="Requisitos da senha">
              {requisitosSenha.map(([rotulo, valida]) => <li key={rotulo} data-valid={valida(senha)}>
                {valida(senha) ? <Check size={13} aria-label="Atendido" /> : <i aria-hidden="true" />}{rotulo}
              </li>)}
            </ul>
            <CampoSenha id="cadastro-confirmar" rotulo="Confirmar senha" value={confirmacao} onChange={setConfirmacao} />
            <div className="terms-choice">
              <input id="termos" type="checkbox" checked={aceitou} onChange={event => setAceitou(event.target.checked)} />
              <div>
                <label htmlFor="termos">Li e aceito os termos e a política de privacidade.</label>
                <button type="button" className="ui-button text-button" onClick={() => aoAbrirTermos(() => setAceitou(true))}>
                  Ler termos de uso e política de privacidade
                </button>
              </div>
            </div>
            <button type="submit" className="ui-button ui-primary primary-button" disabled={salvando}>
              {salvando ? 'Criando conta…' : 'Criar conta'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
