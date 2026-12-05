import { lazy, Suspense, useEffect, useState } from 'react';
import { configuracaoLoginApi, loginApi, loginGoogleApi } from '../services/api.js';
import { CampoSenha } from './CampoSenha.jsx';
import { Marca } from './Marca.jsx';
import { SeletorTema } from './SeletorTema.jsx';

const DemonstracaoParser = lazy(() => import('./DemonstracaoParser.jsx').then(m => ({ default: m.DemonstracaoParser })));

function IconeGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.3 2.99-7.35Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.23-2.5c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.41 13.92A6 6 0 0 1 6.1 12c0-.67.11-1.32.31-1.92V7.49H3.07A10 10 0 0 0 2 12c0 1.61.38 3.14 1.07 4.51l3.34-2.59Z" />
      <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.82 1.5l2.86-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.49l3.34 2.59C7.2 7.72 9.4 5.96 12 5.96Z" />
    </svg>
  );
}

export function AuthShell({ children, aside }) {
  return (
    <div className="auth-page">
      <header className="auth-header"><Marca /><SeletorTema /></header>
      <main className="auth-layout" data-com-lateral={!!aside || undefined}>
        {children}
        {aside}
      </main>
    </div>
  );
}

export function Login({ aoIrParaCadastro, aoLogarComSucesso, aoEsqueceuSenha }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [configuracao, setConfiguracao] = useState(null);
  useEffect(() => {
    let ativo = true;
    configuracaoLoginApi().then(config => { if (ativo) setConfiguracao(config); })
      .catch(() => { if (ativo) setErro('Não foi possível verificar as opções de acesso. Atualize a página para tentar novamente.'); });
    return () => { ativo = false; };
  }, []);

  async function entrarComGoogle() {
    setErro('');
    setCarregando(true);
    try { await loginGoogleApi(); }
    catch (error) { setErro(error.message); setCarregando(false); }
  }

  async function enviar(event) {
    event.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const resposta = await loginApi(email.trim(), senha);
      aoLogarComSucesso(resposta.usuario);
    } catch (err) {
      setErro(err.message || 'Não foi possível entrar. Tente novamente.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <AuthShell aside={(
      <aside className="auth-aside" aria-labelledby="demo-titulo">
        <h2 id="demo-titulo">Escreva a tarefa do seu jeito.</h2>
        <p>“Amanhã”, “sexta”, “15/12”, “@9:30”, “#Trabalho”, “p1”: a agenda transforma o texto em prazo, horário, tag e prioridade.</p>
        <Suspense fallback={<div className="demo demo-placeholder" aria-hidden="true" />}><DemonstracaoParser /></Suspense>
      </aside>
    )}>
      <section className="auth-card" aria-labelledby="login-title">
        <h1 id="login-title">Entrar</h1>
        <p className="auth-lead">Acesse sua agenda.</p>
        {erro && <p className="form-message" data-tipo="erro" role="alert">{erro}</p>}
        {configuracao?.google && <>
          <button type="button" className="button google-button" onClick={entrarComGoogle} disabled={carregando}>
            <IconeGoogle />{carregando ? 'Conectando…' : 'Continuar com Google'}
          </button>
          <p className="divider"><span>ou com e-mail e senha</span></p>
        </>}
        <form onSubmit={enviar} aria-busy={carregando} className="auth-form">
          <div className="field">
            <label htmlFor="login-email">E-mail</label>
            <input id="login-email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="voce@exemplo.com" required disabled={carregando} />
          </div>
          <CampoSenha id="login-password" rotulo="Senha" value={senha} onChange={setSenha} atual disabled={carregando} />
          {configuracao?.recuperacaoEmail && <button type="button" className="text-button forgot-password" onClick={aoEsqueceuSenha}>Esqueci minha senha</button>}
          {configuracao?.google && !configuracao.recuperacaoEmail && <p className="field-help">Esqueceu a senha? Continue com o Google.</p>}
          <button type="submit" className="button button-primary button-large" disabled={carregando}>
            {carregando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        {configuracao?.cadastroEmail ? <p className="auth-switch">Primeira vez aqui? <button type="button" className="text-button"
          onClick={() => aoIrParaCadastro(configuracao.verificacaoEmail !== false)}>Criar conta</button></p>
          : configuracao?.google ? <p className="auth-switch">No primeiro acesso com Google, sua conta é criada. Depois, você pode criar uma senha em Minha conta.</p> : null}
      </section>
    </AuthShell>
  );
}
