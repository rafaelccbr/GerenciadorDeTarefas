import { Dialogo } from './ui/Dialogo.jsx';

/** Termos de uso e política de privacidade exibidos no cadastro. */
export function ModalTermos({ aoConfirmar, aoFechar }) {
  return (
    <Dialogo id="termos" titulo="Termos de uso e privacidade" fecharAoClicarFora className="terms-dialog" aoFechar={aoFechar}
      rodape={<>
        <button type="button" className="button" onClick={aoFechar}>Fechar</button>
        <button type="button" className="button button-primary" onClick={() => { aoConfirmar?.(); aoFechar(); }}>Li e aceito</button>
      </>}>
      <div className="terms-text">
        <h3 className="terms-part">Termos de Uso</h3>
        <p>
            Bem-vindo ao nosso Organizador de Tarefas. Ao utilizar este site, você concorda com os presentes Termos de Uso.
          </p>

          <h4>
            1. Sobre o serviço
          </h4>
          <p>
            O site é uma ferramenta destinada à organização pessoal de tarefas. Por meio dele, o usuário pode criar uma conta, adicionar tarefas, acompanhar seu progresso e organizar suas atividades.
          </p>

          <h4>
            2. Cadastro e conta
          </h4>
          <p>
            Para utilizar determinadas funcionalidades, pode ser necessário criar uma conta informando dados básicos, como nome e endereço de e-mail.
          </p>
          <p>
            O usuário é responsável por manter seus dados de acesso seguros e por todas as atividades realizadas em sua conta.
          </p>

          <h4>
            3. Uso do serviço
          </h4>
          <p>
            O usuário concorda em utilizar o site de forma adequada e somente para fins legais.
          </p>
          <p>Não é permitido utilizar o serviço para:</p>
          <ul>
            <li>Praticar atividades ilegais;</li>
            <li>Tentar acessar contas ou dados de outros usuários;</li>
            <li>Interferir no funcionamento do site;</li>
            <li>Inserir conteúdos maliciosos ou que possam prejudicar outros usuários.</li>
          </ul>

          <h4>
            4. Tarefas e conteúdos
          </h4>
          <p>
            As tarefas adicionadas pelo usuário são de sua responsabilidade. O usuário deve evitar inserir informações sensíveis ou dados pessoais desnecessários nas tarefas.
          </p>

          <h4>
            5. Disponibilidade
          </h4>
          <p>
            O site poderá passar por atualizações, manutenções ou períodos de indisponibilidade. Não garantimos que o serviço estará disponível de forma ininterrupta.
          </p>

          <h4>
            6. Alterações nos termos
          </h4>
          <p>
            Estes Termos de Uso podem ser alterados para acompanhar mudanças no serviço ou na legislação. A versão mais recente estará sempre disponível nesta página.
          </p>
          <h3 className="terms-part">Política de Privacidade</h3>

          <h4>
            1. Informações coletadas
          </h4>
          <p>Podemos coletar algumas informações necessárias para o funcionamento do serviço, como:</p>
          <ul>
            <li>Nome;</li>
            <li>Endereço de e-mail;</li>
            <li>Senha, armazenada de forma protegida;</li>
            <li>Tarefas e informações adicionadas pelo usuário.</li>
          </ul>

          <h4>
            2. Como utilizamos as informações
          </h4>
          <p>As informações coletadas são utilizadas para:</p>
          <ul>
            <li>Criar e administrar a conta do usuário;</li>
            <li>Permitir o acesso ao sistema;</li>
            <li>Salvar e exibir as tarefas cadastradas;</li>
            <li>Melhorar o funcionamento do serviço;</li>
            <li>Entrar em contato com o usuário quando necessário.</li>
          </ul>

          <h4>
            3. Compartilhamento de informações
          </h4>
          <p>
            Não vendemos ou compartilhamos informações pessoais dos usuários com terceiros para fins comerciais.
          </p>
          <p>
            As informações poderão ser compartilhadas quando necessário para o funcionamento do serviço ou quando houver uma obrigação legal.
          </p>

          <h4>
            4. Segurança
          </h4>
          <p>
            Adotamos medidas razoáveis para proteger as informações armazenadas contra acesso, alteração ou divulgação não autorizada.
          </p>
          <p>
            Apesar disso, nenhum sistema é completamente seguro, e não podemos garantir segurança absoluta dos dados.
          </p>

          <h4>
            5. Cookies
          </h4>
          <p>
            O site poderá utilizar cookies ou tecnologias semelhantes para manter o usuário conectado, armazenar preferências e melhorar a experiência de utilização.
          </p>

          <h4>
            6. Exclusão da conta
          </h4>
          <p>
            O usuário poderá solicitar a exclusão de sua conta e dos dados associados a ela, respeitando eventuais obrigações legais de armazenamento.
          </p>

          <h4>
            7. Alterações nesta política
          </h4>
          <p>
            Esta Política de Privacidade poderá ser atualizada sempre que necessário. A versão mais recente estará disponível nesta página.
          </p>
      </div>
    </Dialogo>
  );
}
