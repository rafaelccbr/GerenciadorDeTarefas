import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/theme.js';
import { atualizarPerfilApi, configurarSenhaApi, excluirContaApi, segurancaContaApi, sessaoAtualApi } from '../services/api.js';
import { erroSenha } from '../utils/senha.js';
import { CampoSenha } from './CampoSenha.jsx';
import { Dialogo } from './ui/Dialogo.jsx';

const secoes = [['perfil', 'Perfil'], ['senha', 'Senha'], ['excluir', 'Excluir conta']];

export function ModalGerenciarConta({ usuario, aoAtualizarUsuario, aoExcluirConta, aoFechar }) {
  const { tema, setTema } = useTheme();
  const [secao, setSecao] = useState('perfil');
  const [seguranca, setSeguranca] = useState(null);
  const [erroSeguranca, setErroSeguranca] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [nome, setNome] = useState(usuario.nome ?? '');
  const [email, setEmail] = useState(usuario.email ?? '');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [senhaNova, setSenhaNova] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [senhaExclusao, setSenhaExclusao] = useState('');
  const [aceitou, setAceitou] = useState(false);
  const [palavra, setPalavra] = useState('');

  useEffect(() => {
    let ativo = true;
    segurancaContaApi().then(dados => {
      if (ativo) setSeguranca(dados);
    }).catch(() => { if (ativo) setErroSeguranca(true); });
    return () => { ativo = false; };
  }, [tentativa]);

  async function executar(event, acao) {
    event.preventDefault();
    if (salvando || !seguranca) return;
    setAviso(null);
    setSalvando(true);
    try { await acao(); }
    catch (error) { setAviso({ texto: error.message, erro: true }); }
    finally { setSalvando(false); }
  }

  function salvarPerfil(event) {
    return executar(event, async () => {
      if (!nome.trim()) throw new Error('Informe seu nome.');
      try {
        const resultado = await atualizarPerfilApi({
          nome: nome.trim() !== usuario.nome ? nome.trim() : undefined,
          email: seguranca.emailAlteravel && email.trim() !== usuario.email ? email.trim() : undefined,
        });
        aoAtualizarUsuario(resultado.usuario);
        setAviso({ texto: resultado.mensagem });
      } catch (error) {
        const perfil = await sessaoAtualApi().catch(() => null);
        if (perfil) aoAtualizarUsuario(perfil);
        throw error;
      }
    });
  }

  function salvarSenha(event) {
    return executar(event, async () => {
      const erro = erroSenha(senhaNova, confirmacao);
      if (erro) throw new Error(erro);
      if (seguranca.senhaConfigurada) await atualizarPerfilApi({ senha: senhaNova, senhaAtual });
      else await configurarSenhaApi(senhaNova);
      setSeguranca({ ...seguranca, senhaConfigurada: true });
      setSenhaAtual('');
      setSenhaNova('');
      setConfirmacao('');
      setAviso({ texto: 'Senha atualizada.' });
    });
  }

  function excluir(event) {
    return executar(event, async () => {
      if (!aceitou || palavra.trim().toUpperCase() !== 'EXCLUIR') throw new Error('Confirme a exclusão da conta.');
      await excluirContaApi(senhaExclusao);
      aoExcluirConta();
    });
  }

  return (
    <Dialogo id="conta" titulo="Minha conta" className="account-dialog" aoFechar={aoFechar} bloqueado={salvando}>
          <nav className="tabs" aria-label="Configurações da conta">
            {secoes.map(([id, rotulo]) => <button type="button" key={id} disabled={salvando} aria-pressed={secao === id}
              data-perigo={id === 'excluir' || undefined} onClick={() => { setSecao(id); setAviso(null); }}>{rotulo}</button>)}
          </nav>
          {aviso && <p className="form-message" data-tipo={aviso.erro ? 'erro' : 'sucesso'} role={aviso.erro ? 'alert' : 'status'}>{aviso.texto}</p>}
          {erroSeguranca && <div className="form-message" data-tipo="erro" role="alert">
            <span>Não foi possível consultar as opções da conta.</span>
            <button type="button" className="text-button" onClick={() => { setErroSeguranca(false); setTentativa(atual => atual + 1); }}>Tentar novamente</button>
          </div>}
          {!seguranca && !erroSeguranca && <p className="field-help" role="status">Consultando opções da conta…</p>}
          {secao === 'perfil' && (
            <form onSubmit={salvarPerfil} className="account-form" aria-busy={salvando}>
              <div className="field"><label htmlFor="conta-nome">Nome completo</label>
                <input id="conta-nome" autoComplete="name" value={nome} required onChange={event => setNome(event.target.value)} /></div>
              <div className="field"><label htmlFor="conta-email">E-mail</label>
                <input id="conta-email" type="email" autoComplete="email" value={email} required
                  readOnly={!seguranca?.emailAlteravel} onChange={event => setEmail(event.target.value)} aria-describedby="conta-email-ajuda" />
                <p className="field-help" id="conta-email-ajuda">{seguranca?.emailAlteravel
                  ? 'Confirme a alteração no novo endereço de e-mail.' : 'O e-mail identifica sua conta de acesso.'}</p></div>
              <fieldset className="field">
                <legend>Aparência</legend>
                <div className="choice-group">
                  <button type="button" className="choice" aria-pressed={tema === 'light'} onClick={() => setTema('light')}><span><Sun size={15} aria-hidden="true" />Claro</span></button>
                  <button type="button" className="choice" aria-pressed={tema === 'dark'} onClick={() => setTema('dark')}><span><Moon size={15} aria-hidden="true" />Noturno</span></button>
                </div>
              </fieldset>
              <div className="form-actions"><button className="button button-primary" disabled={salvando || !seguranca}>Salvar alterações</button></div>
            </form>
          )}
          {secao === 'senha' && (
            <form onSubmit={salvarSenha} className="account-form" aria-busy={salvando}>
              {seguranca?.senhaConfigurada && <CampoSenha id="current-password" rotulo="Senha atual" value={senhaAtual} onChange={setSenhaAtual} atual />}
              {seguranca && !seguranca.senhaConfigurada && <p className="field-help">Crie uma senha de acesso para sua conta. Você também pode continuar entrando com Google.</p>}
              <CampoSenha id="conta-senha-nova" rotulo="Nova senha" value={senhaNova} onChange={setSenhaNova} />
              <p className="field-help">Use de 8 a 128 caracteres, com uma maiúscula, um número e um símbolo.</p>
              <CampoSenha id="conta-senha-confirmar" rotulo="Confirmar nova senha" value={confirmacao} onChange={setConfirmacao} />
              <div className="form-actions"><button className="button button-primary" disabled={salvando || !seguranca}>Salvar senha</button></div>
            </form>
          )}
          {secao === 'excluir' && (
            <form onSubmit={excluir} className="account-form" aria-busy={salvando}>
              <p className="form-message" data-tipo="erro">Ao excluir sua conta, tarefas, perfil e sessões serão apagados permanentemente. Salve um backup antes de continuar.</p>
              {seguranca?.senhaConfigurada && <CampoSenha id="delete-password" rotulo="Confirme sua senha" value={senhaExclusao} onChange={setSenhaExclusao} atual />}
              <label className="check-line"><input id="confirma-exclusao" type="checkbox" checked={aceitou}
                onChange={event => setAceitou(event.target.checked)} />Entendo que meus dados serão excluídos.</label>
              <div className="field"><label htmlFor="conta-confirma-exclusao">Digite EXCLUIR para confirmar</label>
                <input id="conta-confirma-exclusao" placeholder="EXCLUIR" value={palavra} onChange={event => setPalavra(event.target.value)} /></div>
              <div className="form-actions"><button className="button button-danger"
                disabled={salvando || !seguranca || !aceitou || palavra.trim().toUpperCase() !== 'EXCLUIR'}>Excluir minha conta</button></div>
            </form>
          )}
    </Dialogo>
  );
}
