import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { obterSessao, salvarSessao, limparSessao, sessaoAtualApi, logoutApi } from './services/api.js';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SeletorTema } from './components/SeletorTema.jsx';
import { Login } from './components/Login.jsx';

const Cadastro = lazy(() => import('./components/Cadastro.jsx').then(m => ({ default: m.Cadastro })));
const ListaTarefas = lazy(() => import('./components/ListaTarefas.jsx').then(m => ({ default: m.ListaTarefas })));
const ModalSucesso = lazy(() => import('./components/ModalSucesso.jsx').then(m => ({ default: m.ModalSucesso })));
const ModalTermos = lazy(() => import('./components/ModalTermos.jsx').then(m => ({ default: m.ModalTermos })));
const ModalRecuperarSenha = lazy(() => import('./components/ModalRecuperarSenha.jsx').then(m => ({ default: m.ModalRecuperarSenha })));
const ModalRedefinirSenha = lazy(() => import('./components/ModalRedefinirSenha.jsx').then(m => ({ default: m.ModalRedefinirSenha })));
const ModalGerenciarConta = lazy(() => import('./components/ModalGerenciarConta.jsx').then(m => ({ default: m.ModalGerenciarConta })));

function AppConteudo() {
  const [usuario, setUsuario] = useState(() => obterSessao().usuario);
  const [cadastro, setCadastro] = useState(false);
  const [verificarEmail, setVerificarEmail] = useState(true);
  const [emailCadastrado, setEmailCadastrado] = useState('');
  const [confirmarTermos, setConfirmarTermos] = useState(null);
  const [recuperar, setRecuperar] = useState(false);
  const [conta, setConta] = useState(false);
  const [erro, setErro] = useState('');
  const sessaoAlterada = useRef(false);
  const [token, setToken] = useState(() => new URLSearchParams(window.location.search).get('token'));

  useEffect(() => {
    let ativo = true;
    const timer = setTimeout(() => {
      sessaoAtualApi().then(dados => {
        if (!ativo || sessaoAlterada.current) return;
        if (dados) salvarSessao('cookie', dados);
        else limparSessao();
        setUsuario(dados);
      }).catch(() => {});
    }, 0);
    const expirar = () => {
      sessaoAlterada.current = true;
      limparSessao();
      setUsuario(null);
      setConta(false);
      setCadastro(false);
    };
    window.addEventListener('sessao-expirada', expirar);
    return () => {
      ativo = false;
      clearTimeout(timer);
      window.removeEventListener('sessao-expirada', expirar);
    };
  }, []);

  function entrar(dados) {
    sessaoAlterada.current = true;
    salvarSessao('cookie', dados);
    setUsuario(dados);
    setCadastro(false);
  }

  function encerrar() {
    sessaoAlterada.current = true;
    limparSessao();
    setConta(false);
    setUsuario(null);
    setCadastro(false);
  }

  async function sair() {
    try {
      await logoutApi();
      encerrar();
    } catch (error) {
      setErro(error.message);
    }
  }

  function fecharRedefinicao() {
    setToken(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('token');
    window.history.replaceState(null, '', url);
  }

  return (
    <main className="app-root">
      {!usuario && <div className="auth-theme"><SeletorTema mostrarTexto={false} /></div>}
      {erro && <div role="alert" className="agenda-notice" data-error="true">
        <p>{erro}</p><button type="button" className="subtle-button" onClick={() => setErro('')}>Fechar</button>
      </div>}
      <Suspense fallback={<div className="p-8 text-(--muted)" role="status">Carregando seu espaço…</div>}>
        {usuario ? <ListaTarefas usuario={usuario} aoDeslogar={sair} aoAbrirConta={() => setConta(true)} />
          : cadastro ? <Cadastro aoVoltarParaLogin={() => setCadastro(false)}
            aoAbrirTermos={callback => setConfirmarTermos(() => callback)} aoCadastroSucesso={setEmailCadastrado} />
            : <Login aoIrParaCadastro={verificacao => {
              setVerificarEmail(verificacao);
              setCadastro(true);
            }} aoLogarComSucesso={entrar} aoEsqueceuSenha={() => setRecuperar(true)} />}
      </Suspense>
      <Suspense fallback={<span className="sr-only" role="status">Abrindo…</span>}>
        {token && <ModalRedefinirSenha token={token} aoFechar={fecharRedefinicao} />}
        {emailCadastrado && <ModalSucesso email={emailCadastrado} verificarEmail={verificarEmail} aoFechar={() => {
          setEmailCadastrado('');
          setCadastro(false);
        }} />}
        {confirmarTermos && <ModalTermos aoConfirmar={confirmarTermos} aoFechar={() => setConfirmarTermos(null)} />}
        {recuperar && <ModalRecuperarSenha aoFechar={() => setRecuperar(false)} />}
        {conta && usuario && <ModalGerenciarConta usuario={usuario} aoAtualizarUsuario={dados => {
          if (!dados) return;
          salvarSessao('cookie', dados);
          setUsuario(dados);
        }} aoExcluirConta={encerrar} aoFechar={() => setConta(false)} />}
      </Suspense>
    </main>
  );
}

export default function App() {
  return <ThemeProvider><AppConteudo /></ThemeProvider>;
}
