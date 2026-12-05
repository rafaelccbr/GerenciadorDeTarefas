# Organizador de Tarefas Pro

[Acessar a aplicação](https://organizador-de-tarefas.rafaelmikilin.workers.dev)

Organizador pessoal de estudos, trabalho e rotina, com tarefas, Kanban e Pomodoro. O frontend usa React 19 e Vite, com um sistema de design próprio em CSS (sem framework de utilitários). A API usa Cloudflare Workers, D1 e Better Auth.

A tela principal abre em **Hoje**: tarefas atrasadas e do dia, uma faixa com os próximos sete dias (cada marca é uma tarefa aberta naquele dia) e a criação rápida, que mostra o que entendeu do texto antes de salvar. A lista agrupa as tarefas por horizonte de prazo (Atrasadas, Hoje, Amanhã, Próximos dias, Mais adiante, Concluídas) e o quadro organiza por status. A barra lateral reúne visões, status, tags, estatísticas, avisos de horário, backup e relatórios; em telas menores ela vira uma gaveta, e a partir de 1440 px um painel de resumo mostra progresso e tarefas em andamento.

O roxo da marca fica reservado para a ação principal, o dia de hoje, a seleção, o foco e o progresso. As outras cores marcam dados: prioridade, atraso e conclusão. A fonte Plus Jakarta Sans é servida localmente. Os temas Claro e Noturno compartilham os mesmos tokens e respeitam a preferência de movimento reduzido.

Use **N** para nova tarefa, **/** para buscar, **Enter** para adicionar pela criação rápida, **Ctrl/⌘ + Enter** para salvar no editor e **Esc** para fechar o diálogo ou limpar a busca. Os atalhos de criação e busca ficam suspensos durante a edição de um campo.

No celular, a lista usa linhas compactas com ações sempre visíveis, os diálogos abrem de baixo, o editor ocupa a tela e o quadro rola coluna a coluna.

O movimento responde ao que você faz: ao concluir, o círculo se preenche e a tarefa desliza para fora do grupo; ao trocar de visão, ordenar, abrir um grupo ou mover um cartão no quadro, as tarefas deslizam até o novo lugar; a marca de uma tarefa nova cai no dia certo da faixa; os chips da criação rápida entram enquanto você digita; e o anel do Pomodoro se fecha com o tempo. As transições usam a View Transitions API do navegador (sem biblioteca) e ficam desligadas com "reduzir movimento".

### Organização do frontend

- `src/components/agenda/`: tela principal (`Agenda.jsx`), barra lateral, faixa da semana e painel de resumo.
- `src/components/ui/`: `Dialogo.jsx` (centro, folha lateral, gaveta e alerta) e `Menu.jsx` (menu acessível por teclado).
- `src/components/`: lista e quadro (`VisualizacoesTarefas.jsx`), criação rápida, editor, estatísticas, Pomodoro, conta, autenticação e a demonstração do interpretador na tela de entrada.
- `src/hooks/useOperacoesAgenda.js`: criar, mover, editar, excluir, importar e exportar; `useTarefas.js` mantém a lista e os conflitos de versão.
- `src/utils/agenda.js`: filtros, agrupamento, ordenação, contagens e rótulos de prazo.
- `src/styles/`: `tokens.css` (cores, tipos, raios e medidas dos dois temas), `base.css`, `controls.css`, `dialogs.css`, `auth.css` e `agenda.css`.

## Arquitetura

```mermaid
flowchart LR
    Browser[React no navegador] -->|Assets| Worker[Cloudflare Worker]
    Browser -->|/api + cookie HttpOnly| Worker
    Worker --> Auth[Better Auth]
    Worker --> DB[(Cloudflare D1)]
    Auth --> DB
    Auth --> Google[Google OAuth]
    Auth -.-> Mail[E-mail opcional via Brevo]
```

Frontend e API compartilham a origem. Não há dependência de Render, Vercel ou Supabase no runtime novo. O script de backup usa o Supabase antigo apenas para exportação de leitura.

A API devolve a versão de cada tarefa. A interface envia essa versão ao editar, concluir ou excluir, e o servidor responde com `409` e a versão atual quando detecta conflito. A conclusão recorrente e a criação da próxima ocorrência são gravadas na mesma transação D1. A recorrência mensal mantém o dia de referência e usa o último dia disponível em meses mais curtos. As migrações 0003 e 0004 acrescentam os campos de controle sem recodificar as tarefas existentes.

A entrada principal é pelo Google. Depois do primeiro acesso, **Minha conta → Senha** permite criar uma senha própria para a mesma conta, sem duplicar tarefas. Alterar uma senha já criada exige a senha atual. Uma sessão recente e autenticada é necessária para criar a primeira senha.

As sessões ficam em cookies HttpOnly, SameSite=Lax e Secure em HTTPS. O navegador guarda apenas um cache do perfil, sem token de autenticação no localStorage. Todas as consultas de tarefas usam o ID da sessão; alterações em IDs pertencentes a outra conta retornam 404. Exclusão de conta remove tarefas e sessões por chave estrangeira.

## Executar localmente

Requer Node.js 22.12+ e npm. No PowerShell que bloqueia `npm.ps1`, use `npm.cmd` e `npx.cmd`.

```sh
npm --prefix frontend ci
npm --prefix backend ci
```

Copie `.dev.vars.example` para `.dev.vars` **na raiz**, gere um segredo e substitua o valor de exemplo:

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
npm run db:local
npm run dev
```

Abra **http://localhost:8787**. O Wrangler constrói o frontend e serve a aplicação e a API com D1 local; mudanças em `frontend/src` e `backend/src` recompilam a aplicação.

`DEV_AUTH_EMAILS=true` dispensa a confirmação de e-mail **somente em localhost**. Nesse ambiente, cadastre uma conta e entre diretamente. A recuperação por e-mail requer um provedor configurado; o modo local não envia mensagens nem simula entrega. O banco local fica em `.wrangler/`, separado do banco remoto.

Para usar o Vite com atualização instantânea, deixe o Worker em execução e rode em outro terminal:

```sh
npm --prefix frontend run dev
```

Abra http://localhost:5173. O proxy de `/api` encaminha as chamadas ao Worker local. `VITE_API_URL=/api` é o padrão; segredos nunca devem ser definidos em variáveis `VITE_`.

## Migrar suas tarefas do Supabase

**Não apague o projeto antigo antes de conferir o backup e a importação em produção.** A migração não transporta a senha nem sessões antigas; crie sua conta no novo aplicativo, de preferência com o mesmo e-mail.

O arquivo antigo `backend/.env` pode ser mantido localmente para o backup:

```env
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-chave-administrativa
SUPABASE_USER_EMAIL=seu-email-de-login
# Alternativa para identificar a conta:
# SUPABASE_USER_ID=uuid-da-sua-conta
```

```sh
npm --prefix backend run backup:supabase
```

O script consulta somente as tarefas da conta selecionada, com paginação. Salva um JSON em `backups/`, ignorado pelo Git. Se houver mais de uma conta e não houver e-mail ou ID, ele interrompe a exportação.

Na aplicação nova, entre na sua conta e abra **Opções da agenda → Importar backup JSON**. O importador preserva título bruto, notas, subtarefas, recorrência, datas, status e data de criação. A propriedade das tarefas passa para a sessão atual. A origem gravada no backup identifica a mesma tarefa mesmo após uma reexportação. A importação do próprio backup ignora tarefas que já estão na conta e permite tarefas distintas com conteúdo idêntico. O arquivo pode ter até 2 MB, processado em lotes de até 500 tarefas. Após uma interrupção, reenvie o arquivo para continuar.

**Salvar backup JSON** exporta todas as tarefas da conta, inclusive as ocultas por um filtro. Excel e PDF continuam exportando a visualização filtrada. Guarde o JSON para restauração; as planilhas são relatórios.

## Publicar no Cloudflare

A configuração está em `wrangler.jsonc`. O banco `organizador-tarefas` está vinculado ao binding `DB`. As migrações 0003 e 0004 foram aplicadas no D1 de produção. A lista abaixo também serve para instalar em outra conta, usando a etapa de criação apenas em instalações novas.

1. Autentique e crie o banco no plano Free:

```sh
npm run cloudflare -- login
npm run cloudflare -- d1 create organizador-tarefas
```

2. Copie o `database_id` retornado para `wrangler.jsonc` e aplique as migrações:

```sh
npm run db:remote
```

3. Configure os segredos, sem colocá-los em arquivos versionados:

```sh
npm run cloudflare -- secret put BETTER_AUTH_SECRET
npm run cloudflare -- secret put APP_URL
```

`APP_URL` é a origem pública exata do aplicativo. Use um segredo aleatório com pelo menos 32 caracteres. Não configure `DEV_AUTH_EMAILS` em produção.

4. Valide e publique:

```sh
npm run check
npm run deploy
```

O build do frontend é executado automaticamente pelo Wrangler. Assets são servidos pelo Cloudflare; `/api/*` chega ao Worker e caminhos de navegação usam o fallback de SPA. Um domínio próprio é opcional.

Entre com Google na URL pública, importe o JSON e confira contagem, prazos, notas e checklist. Só depois desative as hospedagens antigas. O código não ativa assinatura paga nem altera o Supabase remoto.

### Plano gratuito e limites

Em 30/10/2026, a documentação informa 100 mil requisições de Worker por dia e 10 ms de CPU por requisição no Free. O D1 Free inclui 5 milhões de linhas lidas/dia, 100 mil escritas/dia e 5 GB no total. São limites de uso, não garantia de gratuidade ilimitada. Assets estáticos têm tratamento separado das requisições dinâmicas.

Autenticação com senha é a parte mais exigente em CPU. Esta configuração usa a implementação nativa de `scrypt` disponibilizada pelas versões instaladas do Better Auth para `workerd`, com `nodejs_compat`. **O teste local não certifica o limite de CPU do Free em produção**: verifique cadastro e login na conta real antes de desligar o sistema antigo. Não reduza a segurança da senha para contornar limites; se necessário, avalie login por provedor externo, como Google, antes de optar por plano pago.

O acesso por Google e a criação de senha após esse acesso dispensam serviço de e-mails. Cadastro direto por e-mail e recuperação de senha por mensagem dependem de um serviço de envio. O Brevo é configurado separadamente e sujeito à cota/plano da sua conta; Cloudflare Workers não inclui esse envio automaticamente.

Fontes: [Workers e preços](https://developers.cloudflare.com/workers/platform/pricing/), [D1 e preços](https://developers.cloudflare.com/d1/platform/pricing/), [SPA no Workers](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/), [Better Auth](https://better-auth.com/docs/reference/security).

## Validação

```sh
npm run check
npm --prefix backend run deploy:check
```

Os testes unitários cobrem datas, status, interpretação em português e recorrência mensal. Com o Worker local em execução e as migrações aplicadas, os testes integrados cobrem autenticação, CRUD, isolamento entre contas, conflitos de versão, rollback de conclusão recorrente, restauração de backups e exclusão em cascata.

```powershell
$env:TEST_BASE_URL='http://localhost:8787'
npm --prefix backend test
```

Os testes de integração recusam URLs remotas, usam contas temporárias e isolam as identidades de rede das fixtures para evitar que cenários independentes consumam a mesma cota. Há um teste que confirma a resposta 429 ao exceder a cota. As evidências visuais locais ficam em `.taste-skill/`, ignorado pelo Git.

## Licença

[MIT](LICENSE).
