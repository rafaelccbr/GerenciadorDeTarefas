# Revisão da interface e migração

## Redesign de dezembro de 2026

A tela principal foi reorganizada em torno da pergunta "o que preciso fazer agora?". Ela abre em **Hoje**, agrupa as tarefas por horizonte de prazo e mostra uma faixa com os próximos sete dias, em que cada marca é uma tarefa aberta naquele dia. A criação rápida mostra em chips o que entendeu do texto (prazo, horário, tag e prioridade) antes de salvar, e a mesma demonstração aparece na tela de entrada.

### Regras de cor e de prazo

- O violeta da marca fica na ação principal, no dia de hoje, na seleção, no foco e no progresso.
- Vermelho indica só atraso (prazo em dia anterior) e exclusão. Âmbar indica uma tarefa de hoje cujo horário já passou; ela continua no grupo Hoje. Verde indica conclusão.
- A prioridade tem escala própria: P1 laranja, P2 azul, P3 verde-azulado e P4 ("Sem prioridade") neutra.
- Cabeçalho, grupos, faixa da semana, barra lateral e estatísticas usam a mesma regra de atraso. As contagens laterais e o subtítulo contam tarefas abertas e mostram as concluídas à parte.

### Estrutura

- O Tailwind foi substituído por um sistema de design em CSS (`frontend/src/styles/`): `tokens.css` (temas claro e escuro), `base.css`, `controls.css`, `dialogs.css`, `auth.css` e `agenda.css`. Saíram `tailwindcss`, `@tailwindcss/vite` e `xlsx`, que não eram usados; os relatórios continuam com `xlsx-js-style`, carregado só ao exportar.
- `ListaTarefas.jsx` foi dividido em `components/agenda/` (tela, barra lateral, faixa da semana e resumo), `hooks/useOperacoesAgenda.js` (operações) e `utils/agenda.js` (filtros, grupos, ordenação e contagens).
- Os diálogos usam `components/ui/Dialogo.jsx` (centro, folha lateral, gaveta e alerta) e os menus usam `components/ui/Menu.jsx`, com teclado e papéis ARIA de menu. Clicar fora fecha só os diálogos sem formulário.
- A redefinição de senha passou a exigir as mesmas regras do cadastro.

### Comportamento novo

- O menu de cada tarefa ganhou "Mover para hoje" (atrasadas) e "Adiar para amanhã". O quadro e as exportações seguem a ordenação escolhida.
- A etapa marcada aparece na hora e volta ao valor salvo se o servidor recusar.
- Ao concluir, iniciar ou excluir, o foco vai para a tarefa vizinha.
- No celular, a busca fica atrás de um ícone na barra superior, as ações das linhas ficam sempre visíveis, o alvo de concluir tem 44 px, o Pomodoro começa minimizado e os atalhos de teclado não aparecem.
- Os avisos são anunciados por uma região viva fixa. Um erro de carga aparece uma vez só, na área da lista, com "Tentar novamente".

### Movimento

Os efeitos ficam em `frontend/src/styles/motion.css`, e as transições da lista em `frontend/src/utils/transicao.js`.

- **Concluir:** o círculo se preenche e o ✓ é traçado na hora. Depois da gravação, a tarefa desliza para o grupo de concluídas.
- **Trocar a disposição:** ao mudar de visão, ordenar, abrir ou fechar um grupo ou mover um cartão entre colunas, cada tarefa desliza da posição antiga até a nova. Lista e Quadro trocam com um deslize curto da área inteira.
- **Faixa da semana:** a marca de uma tarefa nova cai no dia certo. Na primeira carga, as marcas caem em sequência.
- **Criação rápida:** cada parte entendida (prazo, horário, tag, prioridade) entra como chip enquanto se digita.
- **Pomodoro:** o anel se fecha conforme o tempo passa e pulsa uma vez no fim do ciclo. Uma barra `<progress>` oculta continua informando o tempo a leitores de tela.

Os nomes de `view-transition-name` são aplicados só enquanto há uma transição em andamento. Fixos, eles criariam um contexto de empilhamento em cada linha, e o menu "⋯" ficaria atrás da linha seguinte; os testes encontraram isso. Durante a animação, os cliques atravessam para a página.

Nada disso acontece em três casos: navegadores sem a API, listas com mais de 160 itens e o modo "reduzir movimento" ativado.

O roteiro `.taste-skill/redesign-2026-12/teste-movimento.js` confirmou cada efeito:

- 12 transições sem falha;
- animações nos chips e na marca da faixa;
- anel do Pomodoro em 40% após 10 minutos simulados, com o pulso no fim;
- nenhuma transição ou animação de entrada com "reduzir movimento".

### Validação local

Feita com Playwright (`playwright-core` no Edge) e axe-core 4.14.1, com contas temporárias excluídas ao final. Os roteiros e as evidências ficam em `.taste-skill/redesign-2026-12/`, ignorado pelo Git.

- Capturas em 375, 390, 768, 1024, 1440, 1920 e 2560 px, nos temas claro e escuro, além de diálogos, gaveta, quadro, cadastro e estados vazios. Não houve transbordo horizontal, erro de console nem violação do axe (WCAG 2.2 A/AA) nos estados auditados.
- O teste funcional pela interface passou nos 21 passos:
  - entrada;
  - criação rápida com data, hora, tag e prioridade;
  - persistência após recarga;
  - edição com Ctrl+Enter;
  - conflito 409 sem sobrescrever a outra aba;
  - recorrência;
  - prazo pelo menu;
  - foco após concluir;
  - validação de data vazia;
  - busca no celular;
  - etapas;
  - quadro;
  - backup, exclusão e reimportação;
  - Excel e PDF;
  - teclado;
  - tema;
  - falha de rede com nova tentativa;
  - saída.
- O lint passou sem avisos e os 8 testes do backend passaram.

| Medida (build de produção, gzip) | Antes | Depois |
| --- | ---: | ---: |
| JS inicial (`index`) | 64,1 KB | 63,2 KB |
| CSS | 10,5 KB | 9,9 KB |
| Nós no DOM do painel (mesmos dados) | 573 | 498 |
| CLS no painel a 1440 px | 0,0173 | 0,0068 |

Os tempos de FCP e LCP locais ficaram entre 40 e 80 ms nas duas versões. São uma única execução em servidor local e não servem para comparar.

## Revisão com o tema Roxo perfeito

A agenda usa o tema [Roxo perfeito, do TweakCN](https://tweakcn.com/r/themes/cmx84b22o000004l96y9t8cx5) e a fonte Plus Jakarta Sans hospedada junto da aplicação. O fundo claro mantém as tarefas em primeiro plano. O noturno usa superfícies quase pretas e reserva o roxo para foco, seleções e ações principais. Os botões destrutivos usam um par próprio de cores com maior contraste.

A lista e o quadro usam os mesmos dados derivados para filtros, ordenação, busca e contadores. O cartão e a linha compartilham o conteúdo da tarefa, as ações e o checklist. Criação rápida, estatísticas, Pomodoro, conta e relatórios têm módulos separados. Os relatórios, diálogos maiores e a celebração são carregados quando usados.

### Dados e concorrência

- O prazo reconhecido aparece no campo editável da criação rápida antes de salvar. O interpretador aceita acentos, expressões relativas, dias da semana completos e datas explícitas.
- A API faz controle de versão por tarefa. O Worker devolve a tarefa mais recente em caso de conflito e a interface reconcilia a lista. O checklist reflete a gravação confirmada.
- A gravação da conclusão recorrente e da próxima ocorrência usa uma transação D1. Um teste provoca falha na atualização e confirma que a ocorrência criada na mesma operação é revertida. As recorrências mensais guardam o dia de referência.
- O backup usa a identidade original da tarefa. Duas tarefas com o mesmo conteúdo mantêm suas identidades distintas. Tarefas importadas e reexportadas continuam reconhecíveis pelo backup.
- As migrações 0003 e 0004 são aditivas. Marcamos as recorrências antigas já concluídas como processadas, pois a versão anterior podia ter criado a próxima ocorrência no cliente. A migração mantém os títulos, datas, usuários e backups existentes.

### Evidência local

O Playwright no Edge cobriu criação e edição, teclado, busca, filtros, arraste, checklist, conclusão recorrente, conflitos de duas abas, falhas de conexão, Pomodoro, estatísticas, downloads, reimportação, perfil, senha e exclusão de conta. A matriz de lista e quadro incluiu os dois modos nos tamanhos de 320, 390, 768, 1024 e 1440 px. A auditoria axe não apontou violações nos estados inspecionados. As capturas anteriores estão em `.taste-skill/revisao-atual/` e as novas em `.taste-skill/revisao-implementada/`.

O HTTP 429 dos testes combinados vinha da regra do Better Auth de três tentativas de autenticação em dez segundos por identidade de rede e rota. Cada fixture usa um endereço reservado de teste. Um caso separado confirma que a quarta tentativa ainda retorna 429. Os arquivos de teste rodam em série por compartilharem o SQLite local com a CLI do Wrangler. O teste de concorrência envia duas requisições simultâneas dentro do mesmo cenário. As regras de produção permanecem ativas.

| Métrica no Edge com 1.000 tarefas | Antes | Depois |
| --- | ---: | ---: |
| Da abertura à lista renderizada | 2.339 ms | 1.580 ms |
| Da digitação ao resultado de busca | 10.938 ms | 1.192 ms |
| Da troca de visualização ao quadro com todos os cartões | 2.314 ms | 1.567 ms |

As medidas são medianas de cinco execuções, com a mesma resposta interceptada no navegador. Os tempos incluem a automação e a renderização. No D1 local, a mediana da requisição com leitura e desserialização de 1.000 tarefas foi 27 ms, com resposta de 344.563 bytes. A importação em dois lotes de 500 registrou 93 ms e 104 ms. Esses números descrevem o ambiente local.

Login Google, entrega de e-mail e notificações do sistema dependem de provedores ou permissões fora da validação local. A recuperação e a redefinição por e-mail foram verificadas como telas.

### Publicação

Publicada na Cloudflare em 3 de dezembro de 2026, na versão `0bbe8cd2-70a9-4715-b721-d42086a10d9d`. As migrações 0003 e 0004 foram aplicadas ao D1 de produção após registrar um ponto de recuperação. A página e os arquivos estáticos responderam 200, a API confirmou o login Google habilitado e a listagem de tarefas sem sessão respondeu 401. [Aplicação em produção](https://organizador-de-tarefas.rafaelmikilin.workers.dev)

### Arquivos da revisão

- Worker e migrações em `backend/src/worker.js` e `backend/migrations/0003_task_revisions.sql`, `0004_task_creation_keys.sql`. Testes em `backend/src/tests/`, com execução configurada em `backend/package.json`. Serialização compartilhada e recorrência em `shared/`.
- Agenda e visualizações em `ListaTarefas.jsx`, `VisualizacoesTarefas.jsx`, `CriacaoRapida.jsx`, `ConfirmarExclusao.jsx`, `ModalTarefa.jsx`, `ModalEstatisticas.jsx` e `WidgetPomodoro.jsx`, dentro de `frontend/src/components/`.
- Autenticação e conta em `App.jsx`, `Login.jsx`, `Cadastro.jsx`, `CampoSenha.jsx`, `ModalGerenciarConta.jsx`, `ModalRecuperarSenha.jsx`, `ModalRedefinirSenha.jsx`, `ModalTermos.jsx`, `ModalSucesso.jsx` e `SeletorTema.jsx`.
- Estado, alertas e atalhos em `frontend/src/hooks/`. Integração da API e relatórios em `frontend/src/services/`. Datas, agenda, parser e validação de senha em `frontend/src/utils/`.
- Tokens e composição em `frontend/src/styles/`, com o carregamento em `frontend/src/index.css`, `frontend/index.html` e `frontend/src/context/ThemeContext.jsx`. Fonte e licença em `frontend/public/fonts/`. Vite e Wrangler acompanham os módulos compartilhados.

## Histórico anterior

## Direção visual

Taste Skill: **Editorial greeting**, seed **1523839329**, sem novos sorteios. Instrument Sans em pesos 400, 500 e 600; painel central de até 1280 px e login de até 1100 px; superfícies opacas; paleta violeta original restaurada por solicitação do usuário; temas Violeta e Noturno.

A pergunta principal do painel é: **quais tarefas precisam da minha atenção hoje?** O nome do usuário, o total real de pendências de hoje e o compositor de tarefas dão identidade ao produto. A interação principal é registrar uma tarefa em linguagem natural e acompanhar sua conclusão no mesmo espaço. Contagens vêm das tarefas; o progresso geral está identificado como geral, mesmo ao filtrar a lista.

O painel preserva lista, Kanban, drag and drop, subtarefas, recorrência, notas, Pomodoro, notificações, filtros e exportação. Excel e PDF são importados sob demanda. Navegação secundária fica no menu de opções no celular; no tablet, cartões em duas colunas preservam os campos e evitam comprimir os títulos da tabela.

## Medições e revisão

O login anterior foi registrado com 3 falhas e 3 avisos na inspeção visual. O login revisado passou sem falhas; seu aviso de ausência de cor em gráfico é um falso positivo nos ícones da apresentação, sem gráfico de dados nessa tela. Não foi registrado um painel autenticado anterior; a comparação numérica antes/depois se limita ao login.

O painel final, claro e escuro, passou com **0 falhas e 0 avisos em 1440, 768 e 390 px**. As capturas de dobra e página inteira foram abertas e revisadas. Os relatórios e imagens ficam em `.taste-skill/painel-claro-final/` e `.taste-skill/painel-escuro/`, fora do Git.

ROUND 2

Seen in one second: tarefas pessoais, progresso e uma ação para criar a próxima tarefa.

Idea (one sentence): o dia do usuário define a abertura da área de trabalho, com uma pendência real e um próximo passo acessível.

Live thing: Quick Add, lista/Kanban e progresso calculados sobre as tarefas reais da conta.

Layout words by section: identidade e escopo / ações / rotina e pendências / compositor / progresso geral / filtros / tarefas.

Scores: design 7.8 · usability 8.2 · creativity 7.0 · content 8.5 → overall 7.9. Avaliação interna, sem júri externo.

Caps applied: nenhum critério de imagens ou cenas de landing page; trata-se de uma interface de trabalho.

Top three problems corrigidos:

1. Tablet: tabela comprimia nomes e escondia ações. Substituída por cartões de duas colunas abaixo de 1024 px.
2. Celular: ações e filtros empurravam as tarefas para baixo. Utilidades foram para um menu, e ordenação e visualização compartilham uma linha.
3. Tamanho e hierarquia: rótulos e ações usavam muitos textos de 12 px. Controles principais agora usam 13–14 px; metadados mantêm uma escala menor.

O linter de estilo terminou sem falhas. Seus avisos restantes são preenchimento com zeros em datas e cronômetros, a técnica de autofill com sombra interna e pontuação em comentários e textos existentes. Não foram adicionadas fotografias nem dados fictícios à produção. As seis tarefas de estudo, trabalho e rotina usadas nas capturas pertenciam a contas temporárias locais, excluídas após as verificações.

## Dados e autenticação

O runtime usa Workers, D1 e Better Auth. A configuração inclui Google OAuth e criação opcional de senha pela conta autenticada. Senhas existentes exigem a senha atual para alteração. Cookies guardam as sessões; o localStorage guarda apenas um cache do perfil. Consultas de tarefas usam sempre o ID da sessão.

O banco remoto `organizador-tarefas` foi criado, vinculado e recebeu as duas migrações. O Worker foi publicado em https://organizador-de-tarefas.rafaelmikilin.workers.dev, versão e9efde2f-e0c2-47dd-abce-680a38ca4f83. As credenciais foram configuradas como segredos do Cloudflare com autorização explícita do usuário. O início do OAuth foi validado: destino Google, callback de produção e cookie de estado Secure e HttpOnly. A conclusão do login no Google ainda depende do acesso do usuário.

As duas tarefas do usuário foram exportadas do Supabase para um JSON local ignorado pelo Git. A importação foi comparada com o backup numa conta temporária local: títulos completos, datas, status e data de criação preservados; reimportação sem duplicação. O Supabase original não foi alterado. Os dados ainda não foram importados no D1 remoto, pois a nova conta de produção ainda precisa ser criada pelo usuário.

## Validação realizada

- ESLint do frontend e build de produção aprovados.
- Cinco testes aprovados, incluindo integração de sessões, isolamento entre contas, importação, exclusão e criação de senha numa conta sem credencial. O teste de senha não simula um login Google bem-sucedido.
- Fluxos de navegador: sessão, Quick Add real, lista, Kanban, abertura do modal de tarefa, estatísticas, menu de backup e navegação móvel, sem erros de JavaScript na execução.
- Empacotamento do Wrangler e publicação aprovados. Página, saúde da API e configuração responderam 200; tarefas sem sessão retornaram 401; o início do OAuth retornou 200 com callback correto.
- Arquivos de segredo, estado local e backups ignorados pelo Git. Busca por formatos conhecidos de segredos em 47 arquivos de código/configuração e nos 40 commits locais não encontrou ocorrências. Não substitui uma auditoria de segurança completa.

O módulo de Excel ainda gera um chunk acima de 500 kB, carregado somente ao exportar. Fluxos de e-mail e OAuth reais dependem de configuração externa. O teste local não certifica limites de CPU do plano gratuito em produção; Google pode ser usado independentemente da senha opcional.


## Primeira restauração da paleta

A pedido do usuário, a identidade violeta voltou ao fundo, às ações e ao progresso. O layout Editorial greeting (seed 1523839329) e a tipografia permanecem; não houve novo sorteio. O fundo original #270237 e o noturno #07050a foram preservados, com tons intermediários mais legíveis. No Violeta, tarefas e diálogos usam superfícies claras levemente lilás; no Noturno, superfícies ametista. Verde, âmbar e rosa continuam identificando conclusão, atenção e atraso.

A exceção `--allow palette-purple` foi usada na inspeção porque o usuário pediu explicitamente a paleta violeta da marca. Nenhum critério de contraste ou responsividade foi dispensado. Login e painel, nos dois temas, passaram com 0 falhas e 0 avisos em 1440, 768 e 390 px. Os resultados ficam em .taste-skill/violeta-login/, ametista-login/, violeta-painel-final/ e ametista-painel-final/.

Os pares de texto secundário têm contraste de 5,80:1 ou mais nas superfícies avaliadas. Os botões principais chegam a 6,99:1 no painel claro e 7,66:1 nos fundos escuros. O estado desabilitado mantém texto legível e os campos claros usam borda de controle de 3,27:1. A marca violeta também aparece na seleção de texto, no foco do teclado e na cor da barra do navegador. Preferências antigas salvas como violeta são reconhecidas.

Revisão visual da paleta: design 8,0; usabilidade 8,2; identidade 8,5. Avaliação interna. A tabela, os cartões de tablet/celular e os fluxos existentes foram preservados. Os dados das capturas são temporários e não foram publicados.

## Revisão de contraste e atalhos

O usuário rejeitou a primeira restauração e escolheu manter roxo mais presente no fundo. A paleta atual usa #3b1758 no Violeta e #170d24 no Noturno. Superfícies do painel Violeta são lilás; o Noturno mantém superfícies ametista. A direção Editorial greeting e o seed 1523839329 permanecem.

Os 101 botões existentes passaram a usar controles compartilhados: preenchimento e texto em pares, bordas legíveis, seleção explícita, estados de sucesso/atenção/exclusão e estado desabilitado sem reduzir a opacidade do texto. Ícones de ação permanecem simples, com foco e hover visíveis. Ações principais do Pomodoro recuperaram o preenchimento, e o botão vazio de fechar Minha conta ganhou nome e tecla Esc.

As teclas N, /, Enter, Ctrl/⌘ + Enter e Esc aparecem junto aos controles correspondentes, inclusive N no celular e / fora do placeholder da busca. Ctrl/⌘ + Enter salva a tarefa; Enter adiciona tags e etapas sem enviar o formulário. Esc fecha o diálogo superior; Tab permanece no diálogo e o foco retorna ao controle anterior quando disponível. Ações de salvar e cancelar ficam fixas durante a rolagem do formulário de tarefa.

A verificação no navegador usa eventos reais do CDP para N, /, Esc e Ctrl+Enter. Controles do painel, exportação, Kanban, tarefa, estatísticas, perfil, senha, exclusão e Pomodoro foram avaliados nos dois temas. A medição considera o fundo efetivo dos controles transparentes. O mínimo observado foi 5,11:1 no Violeta e 7,17:1 no Noturno. Esses resultados abrangem as cenas avaliadas, não todas as combinações possíveis de dados.

A inspeção mantém as exceções palette-purple e colour-sprawl pela escolha explícita do fundo roxo. Contraste, responsividade, fontes e ausência de overflow continuam sendo verificados. As capturas e relatórios estão em .taste-skill/controles-violeta/, controles-noturno/, controles-login-violeta/ e controles-login-noturno/. As contas e tarefas usadas na validação são temporárias e locais.

Avaliação interna após a correção: design 8,0; usabilidade 8,7; identidade 8,5. O ganho principal é a legibilidade das ações e a descoberta dos atalhos.

Resultado final: login e painel nos dois temas, em 1440, 768 e 390 px, passaram com 0 falhas e 0 avisos usando somente as exceções de paleta escolhidas pelo usuário. As capturas de dobra e página inteira foram abertas e revisadas. A validação dos modais confirmou o botão Salvar visível sem rolar em desktop e celular e o botão Fechar da conta sem sobrepor o título. ESLint e git diff --check passaram.

A revisão das imagens encontrou e corrigiu um problema adicional no celular: o seletor amplo .workspace > div anulava position: fixed dos modais e do Pomodoro. Ele agora posiciona apenas .workspace-content. A conferência foi reforçada para exigir posição fixa e limites dentro da viewport, incluindo tarefas, estatísticas e Pomodoro nos dois temas; as novas capturas móveis foram revisadas.

Publicação final da revisão de controles: versão 728209be-2235-40f2-9643-8d6411f7ac45 em https://organizador-de-tarefas.rafaelmikilin.workers.dev. O CSS remoto corresponde ao build local final; paleta, teclas e seletor móvel corrigido foram confirmados nos assets publicados. A página e a API responderam 200 e a consulta de tarefas sem sessão respondeu 401. A publicação inicial foi feita pelo terminal. A migração e a revisão de controles foram posteriormente enviadas à branch master no commit 0643f49. A conexão automática entre GitHub e Cloudflare não foi ativada pelo agente.

## Layout fluido

O painel agora usa uma largura máxima de 1280 px, com margens e espaçamentos definidos por clamp(). No limite máximo, a grade comporta doze colunas de 92 px e onze intervalos de 16 px. O login mantém 1100 px para leitura confortável. As cores e a direção visual foram preservadas.

Cartões usam auto-fit/minmax com mínimo legível; o Kanban considera a largura interna do painel por container query. A busca ganha uma linha inteira em tablets. Em celulares de 320 px, o compositor mantém o campo de texto, o botão de adicionar e Enter na mesma linha; o alternador Tabela/Quadro preserva os nomes. Ações dos cartões se reorganizam para caber sem ocultar rótulos. Campos móveis usam 16 px.

O menu móvel foi ancorado na barra de ações, eliminando a coordenada fixa de 60 px. A exportação se posiciona dentro da largura da barra no celular. Títulos sem espaços e categorias extensas quebram linha; os dados originais permanecem completos.

Validação no navegador com contas locais temporárias: 320, 360, 390, 600, 768, 900, 1024, 1280, 1440 e 1920 px, nos dois temas, com títulos e categorias longos. Verificados limites da página, do painel, dos controles e dos menus; Kanban em quatro larguras; formulário em 320 px. A simulação de reflow de 200% usou viewport CSS de 720 × 450 com escala de dispositivo 2, equivalente ao espaço de uma janela de 1440 × 900 ampliada. As capturas estão em .taste-skill/fluid/ e os relatórios de inspeção em fluid-painel-* e fluid-login-*.


Inspeção do layout fluido: login e painel, nos dois temas, passaram com 0 falhas e 0 avisos em 1440, 768, 390 e 320 px, mantendo apenas as exceções de paleta solicitadas pelo usuário. Revisão visual interna: design 8,2; usabilidade 8,8; identidade 8,5. O teste de responsividade também confirmou que os nomes Tabela e Quadro ficam em uma linha, inclusive em 320 px.

Layout fluido publicado no Cloudflare na versão 782e2339-ddab-4348-9a80-bcbaa83876e8. O CSS entregue pela URL pública corresponde ao build final e inclui os tokens fluidos e a grade adaptativa. A página e a API responderam 200; a consulta de tarefas sem sessão respondeu 401. Lint e build passaram. Segredos, backups e capturas continuam fora do Git.

## Status sem quebra na tabela

A imagem enviada pelo usuário revelou que a quebra genérica de palavras dos controles permitia dividir Concluído dentro do botão. Os status agora preservam uma linha e sua largura intrínseca. A coluna de título recebe o espaço restante, enquanto datas, status e ações reservam a largura de seu conteúdo. Alertas de prazo aparecem abaixo da data e do horário, evitando disputar a mesma linha.

O cenário foi reproduzido com uma tarefa concluída às 23:59 e outra pendente às 20:30, com prazo em 09/10/2026. Verificação nos dois temas em 320, 390, 768, 1024, 1100, 1280, 1440 e 1920 px, com fonte raiz de 16 e 20 px: todos os status em uma linha, sem transbordamento da tabela ou da página. Capturas de 1024 e 1440 px foram revisadas. ESLint passou. As tarefas usadas são temporárias e locais.
