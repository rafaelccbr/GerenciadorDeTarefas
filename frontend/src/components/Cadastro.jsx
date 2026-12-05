import { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { cadastroApi } from '../services/api.js';
import { erroSenha, requisitosSenha } from '../utils/senha.js';
import { CampoSenha } from './CampoSenha.jsx';
import { AuthShell } from './Login.jsx';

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
      setErro(mensagem || 'Aceite os termos de uso e a política de privacidade para criar a conta.');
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
    <AuthShell>
      <section className="auth-card auth-card-wide" aria-labelledby="cadastro-titulo">
        <button type="button" className="text-button auth-back" onClick={aoVoltarParaLogin}>
          <ArrowLeft size={15} aria-hidden="true" />Voltar para entrar
        </button>
        <h1 id="cadastro-titulo">Criar conta</h1>
        <p className="auth-lead">Sua agenda fica disponível em qualquer navegador em que você entrar.</p>
        {erro && <p className="form-message" data-tipo="erro" role="alert">{erro}</p>}
        <form onSubmit={enviar} aria-busy={salvando} className="auth-form">
          <div className="field"><label htmlFor="cadastro-nome">Nome completo</label>
            <input id="cadastro-nome" autoComplete="name" required value={nome} onChange={event => setNome(event.target.value)} /></div>
          <div className="field"><label htmlFor="cadastro-email">E-mail</label>
            <input id="cadastro-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></div>
          <CampoSenha id="cadastro-senha" rotulo="Senha" value={senha} onChange={setSenha} descricao="requisitos-senha" />
          <ul className="password-rules" id="requisitos-senha" aria-label="Requisitos da senha">
            {requisitosSenha.map(([rotulo, valida]) => <li key={rotulo} data-valid={valida(senha)}>
              {valida(senha) ? <Check size={13} aria-hidden="true" /> : <i aria-hidden="true" />}
              {rotulo}<span className="sr-only">{valida(senha) ? ': atendido' : ': pendente'}</span>
            </li>)}
          </ul>
          <CampoSenha id="cadastro-confirmar" rotulo="Confirmar senha" value={confirmacao} onChange={setConfirmacao} />
          <div className="check-line">
            <input id="termos" type="checkbox" checked={aceitou} onChange={event => setAceitou(event.target.checked)} />
            <div>
              <label htmlFor="termos">Li e aceito os termos de uso e a política de privacidade.</label>
              <button type="button" className="text-button" onClick={() => aoAbrirTermos(() => setAceitou(true))}>
                Ler termos e política
              </button>
            </div>
          </div>
          <button type="submit" className="button button-primary button-large" disabled={salvando}>
            {salvando ? 'Criando conta…' : 'Criar conta'}
          </button>
        </form>
      </section>
    </AuthShell>
  );
}
