import { Dialogo } from './ui/Dialogo.jsx';

export function ModalSucesso({ email, verificarEmail = true, aoFechar }) {
  return (
    <Dialogo id="cadastro-sucesso" titulo="Conta criada" className="confirm-dialog" aoFechar={aoFechar}
      rodape={<button type="button" className="button button-primary" onClick={aoFechar}>Ir para o login</button>}>
      {verificarEmail
        ? <p>Enviamos um link de confirmação para <strong>{email}</strong>. Abra o link para ativar a conta e confira também a caixa de spam.</p>
        : <p>Você já pode entrar com <strong>{email}</strong> e a senha cadastrada.</p>}
    </Dialogo>
  );
}
