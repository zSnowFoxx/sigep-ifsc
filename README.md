# Sistema de Gestão e Estratégia Pedagógica - SIGEP

Plataforma web desenvolvida para o monitoramento e a gestão de dados acadêmicos, provendo um acompanhamento preventivo de riscos de evasão de alunos. O sistema centraliza o controle de dados educacionais e provê indicadores em tempo real para apoio à tomada de decisão pedagógica.

---

## Tecnologias Utilizadas

* **Frontend:** React + TypeScript
* **Backend:** Node.js + Express
* **Banco de Dados:** MySQL 8.0
* **Comunicação do Servidor:** API REST
* **Build Tool:** Vite
* **Rotas:** React Router (uma rota por página)
* **Estilização:** Tailwind CSS (com Design Tokens flexíveis)
* **Ícones:** Lucide React
* **Arquitetura UI:** Componentes primitivos reutilizáveis e modulares

---

## Principais Módulos e Páginas

### 1. Painel de Monitoramento de Risco Acadêmico (Dashboard)

Acompanhamento em tempo real de estudantes em situação de vulnerabilidade ou risco de evasão.

* **Métricas de Alerta:** Cálculo automático baseado na Média Parcial (limite mínimo de 6.0) e % de Infrequência (limite LDB de 25%).
* **Classificação de Risco:** Categorização visual em níveis **Médio**, **Alto** e **Crítico**.
* **Fatores de Alerta:** Exibição detalhada dos motivos que geraram a sinalização.
* **Fluxo de Atendimento:** Ação direta para iniciar o atendimento pedagógico/NAE com o aluno.
* **Estatísticas dos alunos:** Indicadores (média geral, aprovação parcial, infrequência média e matrículas sem nota) e gráficos de distribuição por nível de risco, evolução do risco por período, faixas de média, faixas de infrequência, turmas com mais alunos em risco e disciplinas com mais médias abaixo de 6. Seguem os mesmos filtros do painel (período, curso, fase, turma e disciplina), cada gráfico tem a alternativa em tabela, e os dados vêm de `GET /api/dashboard/estatisticas`.

### 2. Autenticação e Controle de Acesso

Fluxo completo de segurança para entrada e gerenciamento de contas de usuários na plataforma.

* **Login de Usuários:** Autenticação via JWT: o login devolve um token (validade padrão de 8h) que o frontend envia em todas as requisições (`Authorization: Bearer <token>`). Sem token válido, a API responde 401 e o usuário volta para a tela de login.
* **Cadastro de Usuário:** Registro e criação de novas contas no sistema.
* **Recuperação de Acesso:** Fluxo de "Esqueci a senha" para redefinição e recuperação da conta.

### 3. Módulo de Realização e Gerenciamento de Conselhos de Classe

Digitalização completa do fluxo colegiado, cobrindo todas as etapas regulamentares do conselho de classe.

* **Gestão de Conselhos:** Centralização das sessões em abas de **Conselhos em Aberto** e **Histórico de Realizados**, com agrupamento por **Conselhos Intermediários** e **Conselhos Finais**, busca rápida e filtros por curso.
* **Pré-Conselho e Conselho Intermediário:** Interface em modo tela cheia estruturada em duas abas principais:
  * **Demandas Gerais:** Registro dos representantes de turma, síntese diagnóstica, *checkboxes* de pontos positivos/dificuldades e tabela de demandas com classificação por nível de gravidade (*Não Urgente*, *Urgente* e *Crítica*).
  * **Registros e Encaminhamentos:** Tabela de relatos docentes com consulta automática de notas/frequências críticas do aluno e atrelamento direto a novos ou existentes encaminhamentos.
* **Reutilização de Dados já Existentes:** Botão dedicado para inserção e carga automatizada de dados via planilhas eletrônicas.
* **Agendamento e Convocação:** Modal com herança automática de dados da turma e busca dinâmica de docentes convocados por nome ou SIAPE.
* **Execução do Conselho Final:** Interface adaptativa em 4 abas (**Participantes**, **Pautas Coletivas**, **Registros e Encaminhamentos** e **Avaliação Discente** em padrão *Master-Detail*), com indicação visual de médias, faltas, emissão de pareceres qualitativos e sinalização de risco de evasão.
* **Fechamento e Emissão de Atas:** Trava de segurança, aplicada também no servidor, que impede o encerramento do conselho final até que todos os discentes recebam parecer, com disponibilização da Ata Oficial em PDF para *download*. Depois do encerramento, o conselho fica somente para leitura, para que a ata não mude.

### 4. Monitoramento de Encaminhamentos Pedagógicos

Painel interativo para acompanhamento contínuo e gestão do ciclo de vida das intervenções deliberadas.

* **Quadro Kanban:** Visualização dinâmica dos encaminhamentos divididos nas colunas de status **Pendentes**, **Em Andamento** e **Finalizados**.
* **Linha do Tempo (Histórico de Evolução):** Acompanhamento detalhado de todas as etapas da intervenção, do início ao fim, permitindo registrar novos passos, pareceres e atualizações de progresso.
* **Detalhamento do Registro:** Consulta completa dos dados do encaminhamento, incluindo categoria, aluno atendido, servidor/setor responsável e prazos estabelecidos.

### 5. Atendimentos e Acompanhamento Individual

Módulo de uso da equipe pedagógica e NAE para registro e monitoramento de atendimentos individuais com estudantes.

* **Listagem Cronológica:** Exibição dos atendimentos organizados em ordem de realização, destacando a data, o discente atendido, o servidor responsável e o assunto/motivo do contato.
* **Detalhamento Expandido:** Recursos de expansão de linha para visualização rápida dos relatos pedagógicos completos e dados do atendimento.
* **Vínculo com Encaminhamentos:** Permite atribuir ou originar um encaminhamento pedagógico a partir do atendimento individualizado quando houver necessidade de acompanhamento contínuo.

### 5.1. Atendimento Social

Menu exclusivo de quem tem a função **Assistente Social** (cadastrada em **Cadastros > Servidores**), qualquer que seja o perfil. Reproduz o Formulário de Atendimento Social:

* **Campos:** data do atendimento; nome do aluno (busca por nome ou matrícula); curso e semestre e matrícula, preenchidos pelo cadastro do aluno; modalidade (presencial, on-line ou telefônico); motivo principal (dificuldades socioeconômicas, permanência estudantil, questões familiares, saúde e bem-estar, dificuldades acadêmicas, orientações sobre auxílios e benefícios estudantis ou outros, com descrição); descrição da demanda; dúvidas.
* **Histórico de acompanhamento:** um aluno pode ter vários atendimentos. O botão **Ver histórico** mostra todos, do mais recente ao mais antigo, com editar e excluir.
* **Nos conselhos de classe:** na avaliação dos alunos, quem participa do conselho vê, para cada aluno atendido, o número de atendimentos e a data, a modalidade e o motivo de cada um. A descrição da demanda, as dúvidas e o texto de "Outros" ficam só com a assistente social, inclusive no log de auditoria.

### 6. Visualização do Perfil do Usuário

Painel individual para consulta de credenciais e gestão de segurança pessoal.

* **Visualização de Perfil:** Exibição detalhada das informações institucionais e dados de identificação do usuário conectado.
* **Alteração de Senha:** Interface dedicada para atualização segura e substituição de senha de acesso.

### 7. Cadastros Institucionais

Módulo centralizado em abas para gerenciamento completo (CRUD) de dados da instituição:

| Categoria | Descrição | Filtros Específicos |
| --- | --- | --- |
| **Alunos** | Gestão de discentes, matrículas e status de vínculo | Status (Ativo/Inativo) |
| **Servidores** | Controle de docentes, coordenadores e equipe pedagógica | Cargo e Função/Área |
| **Cursos** | Cadastro de cursos por nível e modalidade | Tipo, Grau e Modalidade |
| **Disciplinas** | Mapeamento de disciplinas atreladas a cursos e fases | Curso e Fase de Oferta |
| **Turmas** | Organização das turmas por período letivo | Período e Curso |
| **Diários** | Vínculo entre disciplinas, turmas e professores | Turma e Professor |

---

## Funcionalidades em Destaque

* **Busca Inteligente:** Motor de busca global (`matchQ`) imune a variações de maiúsculas/minúsculas e preparado para ignorar prefixos numéricos ou artigos no termo pesquisado.
* **Filtros Combinados:** Seletores dinâmicos por categoria que atuam de forma sincronizada com a barra de busca.
* **Componentização Modular:** Tabela única padronizada (`TablePrimitives`), modais de criação/edição dinâmicos (`ModalShell`) e formulários especializados.
* **Relatórios em PDF:** Botão **Relatório PDF** no Dashboard, em Conselhos, Encaminhamentos, Atendimentos (NAE), Atendimento Social e Logs, que emite a tela com os filtros aplicados no padrão visual da plataforma (capa, cartões de indicadores, tabelas, cabeçalho e rodapé com paginação). Também é possível emitir um encaminhamento com o histórico, todos os encaminhamentos de um aluno e o histórico de atendimentos (NAE ou social) de um aluno.
* **Perfis e Permissões (RBAC):** Matriz editável de permissões por perfil, que define o que cada usuário pode ver e fazer, aplicada na API e na interface
* **Aplicação do Modelo MVC Adaptado:** Organização do backend e do frontend de acordo com o modelo View-Controller, fazendo requisições ao backend pelos services no frontend.

---

## Estrutura do Projeto

```text
frontend/src/app/
├── components/
│   ├── Atendimentos/           # Componentes da tela de acompanhamento de atendimentos
│   ├── Cadastros/              # Componentes de interface do módulo de cadastros (header, cards, filtros)
│   │   ├── Forms/              # Formulários para cada modalidade de cadastro
│   │   ├── Tables/             # Tabelas específicas reutilizando os primitivos
│   ├── Conselho/               # Componentes das telas de gestão e realização de conselhos de classe
│   │   ├── Abas/               # Os subcomponentes das etapas realizadas em um conselho: Coleta de demandas, Registros docentes e Avaliação final
│   │   ├── Lista/              # Componentes da tela de listagem dos conselhos cadastrados, ativos e finalizados
│   │   ├── Modals/             # Modais de edição, cadastro e visualização de detalhes
│   ├── Dashboard/              # Componentes do painel de monitoramento e visualização de risco
│   ├── Encaminhamentos/        # Componentes da tela de monitoramento de encaminhamentos
│   ├── Login/                  # Componentes da tela de autenticação e controle de acesso
│   │   ├── Register/           # Formulário e fluxos para cadastro de novos usuários
│   │   ├── Reset/              # Formulário e fluxos para redefinição e recuperação de senha
│   ├── Profile/                # Componentes para exibição e edição do perfil do usuário
│   └── ui/                     # Componentes primitivos genéricos e reutilizáveis (tabelas, inputs, selects)
├── data/                       # Mock data, seeds institucionais e hooks utilizados no sistema
├── pages/                      # Views principais da aplicação associadas às rotas
├── services/                   # Camada de integração com o backend
├── types/                      # Interfaces e tipagens TypeScript
├── utils/                      # Métodos auxiliares de string e busca
└── App.tsx                     # Ponto de roteamento de páginas no sistema

```

---

## Estrutura do Servidor

```text
backend/src/
├── config/      
├── controllers/      
├── middlewares/      
├── models/                     
├── routes/    
├── utils/      
├── validators/                     
└── server.js                
backend/testes/                 # Testes automatizados (npm test)

```

---

## Como Executar o Projeto

### Pré-requisitos

Certifique-se de ter instalado em sua máquina:

* [Node.js](https://nodejs.org/) (versão 18 ou superior)
* Gerenciador de pacotes `npm` ou `yarn`
* [MySQL](https://www.mysql.com/) (versão 8.0 ou superior)

### Passo a Passo

1. **Clonar o repositório:**
```bash
git clone https://github.com/zSnowFoxx/sigep-ifsc.git

```


2. **Iniciar o Banco de Dados (MySQL):**
Certifique-se de que o serviço do MySQL está em execução na sua máquina e execute o script de criação da estrutura do banco.
Abra o gerenciador MySQL de sua preferência, conecte-se ao seu servidor e execute o conteúdo do arquivo `tests/database/schema.sql`. Para ter dados de exemplo, execute em seguida `tests/database/inserts.sql`. O `schema.sql` pode ser executado de novo a cada atualização: ele só cria o que ainda não existe.


3. **Iniciar o Servidor (Backend):**
Copie `backend/.env.example` para `backend/.env` e preencha os valores. O exemplo lista todas as variáveis do backend, com comentários. O mínimo são os dados do banco e o segredo usado para assinar os tokens JWT (o servidor não inicia sem `JWT_SECRET`):
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=sua_senha
DB_NAME=sigep
DB_PORT=3306
JWT_SECRET=uma_string_longa_e_aleatoria
JWT_EXPIRES_IN=8h
```
Para gerar um segredo: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. No deploy, defina as mesmas variáveis no ambiente do servidor.

Se o backend rodar atrás de um proxy reverso, defina `TRUST_PROXY` com o número de proxies (ex.: `TRUST_PROXY=1`) para que os logs de auditoria registrem o IP real do cliente. Na Vercel isso já é automático. Sem proxy, deixe a variável vazia.

Toda inclusão, alteração e exclusão feita pela API, além de logins (aceitos e recusados), logouts e trocas de senha, é gravada em `logs_auditoria`, com os dados de antes e depois (senhas e códigos nunca são gravados). A tela **Logs de Auditoria** e as rotas `GET /api/logs-auditoria` (com filtros `usuarioId`, `acao`, `tabela`, `registroId`, `de`, `ate`, `busca`, `pagina` e `limite`) exigem a permissão `auditoria.ver`.

**Permissões (RBAC).** O acesso é controlado por perfil. Cada perfil tem um conjunto de permissões, gravado na tabela `perfis_permissoes` e editado na tela **Perfis e Permissões**, que só aparece para quem tem `permissoes.gerenciar`. O catálogo de permissões fica em `backend/src/utils/rbac.js`. A API confere as permissões a cada requisição pelo perfil atual do usuário (`backend/src/middlewares/autorizar.js`), então uma mudança vale na hora, sem novo login. O frontend esconde menus, telas e botões que o perfil não pode usar.

| Permissão | Professor / Servidor Geral | Coordenador de Curso | Equipe Pedagógica/NAE |
| --- | :---: | :---: | :---: |
| `dashboard.ver`: painel de risco | ✓ | ✓ | ✓ |
| `alunos.ver_todos`: alunos, notas e dashboard de todas as turmas | | | ✓ |
| `conselhos.ver`: ver os conselhos a que está vinculado e baixar atas | ✓ | ✓ | ✓ |
| `conselhos.ver_todos`: ver todos os conselhos, mesmo sem estar convocado | | | ✓ |
| `conselhos.registrar`: presença, demandas, registros, pareceres, abonos | ✓ | ✓ | ✓ |
| `conselhos.gerenciar`: iniciar, encerrar, editar e excluir conselhos; criar e agendar só nas turmas dos cursos que coordena | | ✓ | ✓ ² |
| `atendimentos.ver` / `atendimentos.registrar`: atendimentos do NAE ¹ | | | ✓ |
| `encaminhamentos.ver` / `encaminhamentos.registrar`: os encaminhamentos em que está envolvido | ✓ | ✓ | ✓ |
| `encaminhamentos.ver_todos`: ver todos os encaminhamentos, mesmo sem estar envolvido | | | ✓ |
| `cadastros.ver`: consultar cadastros | ✓ | ✓ | ✓ |
| `cadastros.gerenciar`: cursos, disciplinas, períodos, turmas, alunos, notas ¹ | | ✓ | ✓ |
| `usuarios.gerenciar`: criar e alterar contas de servidores ¹ | | ✓ | ✓ |
| `importacao.executar`: importação do SIGAA ¹ | | ✓ | ✓ |
| `auditoria.ver`: logs de auditoria ¹ | | ✓ | ✓ |
| `permissoes.gerenciar`: perfis e permissões ¹ | | ✓ | ✓ |

Essa é a matriz padrão, gravada automaticamente quando a tabela está vazia. ² A Equipe Pedagógica/NAE inicia, encerra e edita os conselhos, mas não cria nem agenda: isso cabe ao coordenador do curso das turmas, e a Equipe é convocada automaticamente. ¹ Permissão sensível: um perfil com qualquer uma delas não aparece no autocadastro, e a conta é criada em **Cadastros > Servidores** por quem tem `usuarios.gerenciar`. A pessoa define a senha por **Esqueci minha senha**. Sem `usuarios.gerenciar`, cada usuário altera apenas o próprio nome e e-mail. Quem tem só `conselhos.registrar` pode marcar a presença dos convocados, mas não alterar os dados do conselho. Pelo menos um perfil em uso precisa manter `permissoes.gerenciar`, e a API recusa a alteração que tiraria essa permissão de todos.

Com essa matriz, os menus visíveis para cada perfil ficam assim (cada menu exige a permissão indicada):

| Menu | Permissão | Professor / Servidor Geral | Coordenador de Curso | Equipe Pedagógica/NAE |
| --- | --- | :---: | :---: | :---: |
| Dashboard | `dashboard.ver` | ✓ | ✓ | ✓ |
| Conselhos de Classe | `conselhos.ver` | ✓ | ✓ | ✓ |
| Atendimentos (NAE) | `atendimentos.ver` | | | ✓ |
| Encaminhamentos | `encaminhamentos.ver` | ✓ | ✓ | ✓ |
| Importar Dados | `importacao.executar` | | ✓ | ✓ |
| Cadastros | `cadastros.ver` | ✓ (só consulta) | ✓ | ✓ |
| Logs de Auditoria | `auditoria.ver` | | ✓ | ✓ |
| Perfis e Permissões | `permissoes.gerenciar` | | ✓ | ✓ |
| Atendimento Social | `atendimento_social.registrar` | só com a função Assistente Social | idem | idem |

Sem `alunos.ver_todos`, alunos, matrículas, notas, turmas e diários (em **Cadastros**) e o **Dashboard** mostram só as turmas do usuário. É a mesma regra em todos esses lugares (`turmasDoUsuarioSubquery` em `backend/src/utils/escopoCurso.js`): turmas dos cursos que coordena, turmas em que tem diário e turmas com diário de uma disciplina que leciona. Dentro dessas turmas, o professor vê todas as notas do aluno, como na tela do conselho, e o nível de risco usa a média de todas as disciplinas, igual para todos os perfis. Ao abrir um conselho que pode ver (convocado, coordenador do curso ou com `conselhos.ver_todos`), vê os alunos e as notas de todas as turmas dele. Por padrão, só a Equipe Pedagógica/NAE vê todos.

Sem `conselhos.ver_todos`, a lista de **Conselhos de Classe** mostra só os conselhos a que o usuário está vinculado: aqueles em que foi convocado como participante e, para o coordenador de curso, também os que têm turmas do curso que coordena (`cursos.coordenador_id`). Abrir, baixar a ata ou registrar em um conselho fora dessa lista é recusado com `403`. Quem cria um conselho sem se convocar e sem turmas do próprio curso deixa de vê-lo depois de criado. Por padrão, só a Equipe Pedagógica/NAE vê todos.

Da mesma forma, sem `encaminhamentos.ver_todos`, a tela **Encaminhamentos** (e o histórico de cada um) mostra só aqueles em que o usuário está envolvido: abertos por ele, sob sua responsabilidade, com algum registro seu no histórico, criados em um conselho em que foi convocado, ou de turmas do curso que coordena. Os demais respondem `403`. Encaminhamentos criados antes desta regra não guardam quem os abriu; para eles, conta o autor do registro de criação no histórico. Por padrão, só a Equipe Pedagógica/NAE vê todos.

**Conteúdo sigiloso.** Os atendimentos do NAE (motivo, forma de contato e o relato) são restritos à Equipe Pedagógica/NAE. `atendimentos.ver` e `atendimentos.registrar` só podem ser concedidas a esse perfil: a tela **Perfis e Permissões** bloqueia a caixa nos demais, a API recusa a alteração com `400`, e uma concessão gravada direto no banco para outro perfil é ignorada. No log de auditoria, quem não tem `atendimentos.ver` vê o evento (quem, o quê, quando), mas não os dados. A restrição é pelo nome do perfil: renomear o perfil Equipe Pedagógica/NAE tira dele o acesso aos atendimentos.

**Atendimento Social.** A permissão `atendimento_social.registrar` não vem do perfil, e sim da função **Assistente Social** do usuário (`PERMISSOES_POR_FUNCAO` em `backend/src/utils/rbac.js`). Por isso não aparece na tela **Perfis e Permissões** e não pode ser concedida a um perfil. Para dar ou tirar o acesso, inclua ou retire a função no cadastro do servidor. Os conselhos leem só o resumo (`GET /api/conselhos/:id/atendimentos-sociais`: data, modalidade e motivo). No log de auditoria, o conteúdo da tabela `atendimentos_sociais` aparece só para quem tem a função, e nem a Equipe Pedagógica/NAE o vê.

**Log de auditoria.** O log segue as mesmas regras de visibilidade das telas: o conteúdo de atendimentos exige `atendimentos.ver`; o de encaminhamentos e do histórico deles, `encaminhamentos.ver_todos`; o de conselhos e do que é registrado neles (demandas, deliberações, abonos, retificações e registros docentes), `conselhos.ver_todos`; e o de alunos, matrículas e notas, `alunos.ver_todos` (`CONTEUDO_NO_LOG` em `backend/src/utils/rbac.js`). Sem a permissão, o evento aparece (quem, o quê, quando), sem os dados, e a busca por texto não olha dentro deles.

Bancos que já tinham a matriz gravada recebem, uma única vez na subida do backend, as concessões feitas depois (`CONCESSOES` em `backend/src/utils/rbac.js`): `alunos.ver_todos`, `conselhos.ver_todos`, `encaminhamentos.ver_todos` e `permissoes.gerenciar` para a Equipe Pedagógica/NAE. Retirá-las depois na tela não faz elas voltarem.

Dentro das telas, os botões seguem as demais permissões. Sem `conselhos.gerenciar`, o usuário participa do conselho (presença, demandas, registros e pareceres), mas não cria, agenda, inicia, encerra, edita nem exclui. Sem `cadastros.gerenciar` e `usuarios.gerenciar`, a tela **Cadastros** é só de consulta. Esconder o menu não é a única proteção: a API recusa com `403` a chamada feita direto, sem a permissão.

Além do perfil, algumas regras protegem os registros oficiais:

* Um registro docente fica em nome de quem o fez, e só ele o altera ou exclui. Quem tem `conselhos.gerenciar` pode registrar em nome de outro docente e corrigir qualquer registro. O aluno precisa estar matriculado em uma turma do conselho.
* Um encaminhamento só é aberto para um aluno que o usuário enxerga: pelo conselho, um aluno das turmas do conselho; fora dele, um aluno das turmas do usuário (ou qualquer um, com `alunos.ver_todos`).
* Um relato de acompanhamento só é alterado ou excluído pelo autor. Os relatos gerados pelo sistema não mudam.
* Um conselho só é encerrado com ao menos um participante presente, porque só os presentes assinam a ata. Depois de encerrado, não é alterado nem excluído.
* Um encaminhamento finalizado não é alterado nem excluído e não recebe novos relatos.

**E-mail.** Os códigos de confirmação do autocadastro e de **Esqueci minha senha**, e as notificações enviadas à coordenação pedagógica, saem por SMTP (Gmail, Outlook ou o servidor de e-mail da instituição):
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=conta@gmail.com
SMTP_PASS=senha_de_app
SMTP_FROM="SIGEP-IFSC <conta@gmail.com>"
EMAIL_COORDENACAO_PEDAGOGICA=coordenacao@ifsc.edu.br,nae@ifsc.edu.br
```

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `SMTP_HOST` | Sim | Servidor SMTP (ex.: `smtp.gmail.com`, `smtp.office365.com`). |
| `SMTP_FROM` | Sim | Remetente exibido nos e-mails. |
| `SMTP_PORT` | Não | `587` (padrão, STARTTLS) ou `465` (TLS direto). |
| `SMTP_USER` / `SMTP_PASS` | Se o servidor exigir login | Conta e senha do SMTP. No Gmail, use uma **senha de app** (exige verificação em duas etapas), e não a senha normal. |
| `EMAIL_COORDENACAO_PEDAGOGICA` | Não | E-mails extras, separados por vírgula, que recebem as notificações. Somam-se aos e-mails dos usuários do perfil Equipe Pedagógica/NAE. |
| `APP_URL` | Não | Endereço do sistema (frontend), usado no botão **Acessar o SIGEP-IFSC** dos e-mails de convocação. Sem ele, o botão é omitido. |

Sem `SMTP_HOST` e `SMTP_FROM`, em desenvolvimento o código aparece no console do backend; em produção o pedido de código é recusado com uma mensagem de erro. As notificações continuam gravadas no sistema e, sem SMTP, só deixam de ir por e-mail. Uma falha no envio delas não interrompe a operação. Cada código vale por 10 minutos, aceita até 5 tentativas, e um novo código só pode ser pedido um minuto depois do anterior.

**Etapas do conselho.** Ao criar um conselho, escolha a etapa: **Intermediário** (começa na hora; depois, no cartão dele, agende o conselho final) ou **Somente Final**, para cursos que fazem apenas o conselho final. O final criado diretamente pode **iniciar agora** ou ser **agendado** com data e horário, e segue as mesmas regras do final agendado a partir de um intermediário (encerramento só com parecer de todos os alunos).

**Local da reunião.** Ao criar ou agendar um conselho, informe a modalidade: **presencial** (exige o local, como "Sala 203 – Bloco B"), **remota** (exige o link da sala virtual: Google Meet, Teams, Zoom, RNP etc., sempre `https://`) ou **híbrida** (os dois). O agendamento do conselho final sugere o local do intermediário de origem. O local aparece nos cartões da lista, no cabeçalho do conselho (com o botão **Entrar na sala virtual**), no e-mail de convocação e no convite da agenda. A ata registra onde a reunião aconteceu, mas não o link. Na API, os campos são `modalidade`, `local` e `linkReuniao`; as colunas são criadas automaticamente em bancos existentes.

**Convocação para o conselho.** Ao criar ou agendar um conselho, cada servidor convocado recebe um e-mail próprio com o nome e a etapa do conselho, a data por extenso e o horário (de Brasília), as turmas e os cursos, o câmpus (`ATA_CAMPUS`), o número de participantes, quem convocou e orientações de preparo. Quando há data marcada, o e-mail leva um convite de calendário (`.ics`, com lembrete uma hora antes) que o Gmail e o Outlook oferecem para adicionar à agenda. Ao editar um conselho, só os servidores incluídos recebem a convocação; se a data mudar, os demais recebem o aviso de **Nova data**, com a data anterior; se só o local ou a sala virtual mudar, recebem o aviso de **Local alterado**. Marcar presença não dispara e-mails. Servidores sem e-mail cadastrado são ignorados, e uma falha de envio não impede a gravação do conselho. O modelo fica em `backend/src/utils/emailConvocacao.js`.

Na Vercel, os arquivos `.env` não são enviados no deploy: cadastre as variáveis em *Settings → Environment Variables* do projeto e faça um novo deploy.

A ata (`GET /api/conselhos/:id/ata`, emitida após o encerramento) tem um modelo único, com layout em cartões e tabelas, e sai preenchida com os dados do sistema: os horários de início e encerramento e o responsável pelo registro vêm do log de auditoria, a presidência vem da coordenação do curso e os encaminhamentos vêm dos abertos durante o conselho. Defina `ATA_CAMPUS` (ex.: `ATA_CAMPUS=Florianópolis`) para que o nome do câmpus apareça na ata; sem ela, o câmpus é omitido.

**Relatórios em PDF** (`GET /api/relatorios/...`) seguem o padrão de `backend/src/utils/pdfPadrao.js`, o mesmo da ata. Cada relatório exige a permissão da tela de origem e mostra só o que o usuário veria nela. Cada emissão grava a ação `RELATORIO` no log de auditoria.

| Rota | Conteúdo | Filtros |
|---|---|---|
| `/relatorios/dashboard` | Indicadores, turmas, disciplinas e alunos em atenção | `periodo`, `curso`, `fase`, `turma`, `disciplina` |
| `/relatorios/conselhos` | Lista de conselhos | `periodo`, `tipo`, `status` |
| `/relatorios/encaminhamentos` | Lista de encaminhamentos; com `alunoId`, todos os do aluno com o histórico | `status`, `categoria`, `origem`, `responsavel`, `busca`, `alunoId` |
| `/relatorios/encaminhamentos/:id` | Um encaminhamento com o histórico | — |
| `/relatorios/atendimentos` | Lista do NAE sem os relatos; com `alunoId`, o histórico do aluno com os relatos (sigiloso) | `motivo`, `busca`, `alunoId` |
| `/relatorios/atendimentos-sociais` | Lista sem o conteúdo; com `alunoId`, o histórico completo do aluno (sigiloso, só a assistente social) | `motivo`, `modalidade`, `busca`, `alunoId` |
| `/relatorios/logs-auditoria` | Até 2.000 registros, sem o conteúdo alterado | os mesmos de `/logs-auditoria` |

Abra um terminal, acesse a pasta do servidor, instale as dependências e execute o serviço:
```bash
cd sigep-ifsc/backend
npm install
npm start
```
Para reiniciar o servidor automaticamente a cada alteração, use `npx nodemon src/server.js`. Os testes automatizados do backend rodam com `npm test`.

**Documentação da API (Swagger).** Com o backend rodando, abra `http://localhost:3001/api/docs/` (em produção, `https://sigep-ifsc.vercel.app/api/docs/`). A página lista todas as rotas por módulo, com os campos aceitos, os filtros, as respostas e a permissão exigida em cada operação. Para testar uma rota protegida, chame `POST /api/auth/login`, copie o `token` da resposta e cole no botão **Authorize**. A especificação OpenAPI 3 fica em `/api/docs/openapi.json` (para importar no Postman ou Insomnia) e é escrita em `backend/src/docs/openapi.js`. O teste `backend/testes/openapi.test.js` falha se uma rota do Express não estiver documentada ou se a documentação citar uma rota que não existe: ao criar ou remover uma rota, atualize o `openapi.js`.

A consulta ao SIGAA no autocadastro ainda é simulada por um servidor de exemplo. Para usá-la em desenvolvimento, rode em outro terminal `cd sigep-ifsc/tests/server`, `npm install` e `npm start` (porta 3002). O frontend usa `VITE_BACKEND_URL` como endereço da API; sem ela, usa `http://localhost:3001/api` em desenvolvimento e `https://sigep-ifsc.vercel.app/api` no build de produção (`frontend/src/app/data/apiData.ts`). Lembre que `APP_URL`, no backend, é o endereço do frontend, e não o da API. No build de produção, o botão do SIGAA só aparece se `VITE_SIGAA_URL` estiver definida; sem ela, o cadastro é preenchido manualmente.


4. **Iniciar a Aplicação (Frontend):**
Em outro terminal, acesse a pasta principal do projeto, instale as dependências e rode a interface:
```bash
cd sigep-ifsc/frontend
npm install
npm run dev

```


5. **Acessar a aplicação:**
Abra o navegador e acesse o endereço fornecido pelo terminal do frontend (geralmente `http://localhost:5173`).

**Rotas do frontend.** Cada página tem o seu endereço, que se mantém ao recarregar (F5), funciona com os botões voltar e avançar do navegador e pode ser enviado como link. As rotas ficam em `frontend/src/app/data/rotas.ts`; os endereços das telas do menu, em `navItems` (`frontend/src/app/data/sideData.ts`).

| Rota | Página |
|------|--------|
| `/` | Página inicial pública (logado, abre a primeira tela liberada ao perfil) |
| `/login` | Login, cadastro e recuperação de senha |
| `/dashboard` | Dashboard |
| `/conselhos` | Central de conselhos |
| `/conselhos/<tipo>/<id>` | Conselho aberto; `<tipo>` é `pre-conselho`, `intermediario` ou `final` |
| `/atendimentos` | Atendimentos (NAE) |
| `/atendimento-social` | Atendimento Social (só a assistente social) |
| `/encaminhamentos` | Encaminhamentos |
| `/cadastros` | Cadastros |
| `/logs` | Logs de auditoria |
| `/perfis-permissoes` | Perfis e permissões |
| `/manual` | Manual interativo |
| `/perfil` | Meu perfil |
| `/pre-conselho/<token>` | Formulário anônimo do Pré-Conselho (sem login) |

Quem abre uma página sem estar logado vai para o login e, ao entrar, volta para ela. Uma página que o perfil não pode abrir leva à primeira tela liberada; um endereço inexistente mostra a página 404. Links de Pré-Conselho no formato antigo (`/?pre-conselho=<token>`) continuam funcionando. Importar Dados abre como janela sobre a tela atual e não tem rota própria.

Como as rotas são do navegador, o servidor que publica o frontend precisa devolver o `index.html` para qualquer caminho. Na Vercel isso já está em `frontend/vercel.json`. Em outro servidor, configure o equivalente (Nginx: `try_files $uri /index.html;`; Apache: `FallbackResource /index.html`).
