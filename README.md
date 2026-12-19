# Sistema de Gestão e Estratégia Pedagógica - SIGEP

Plataforma web desenvolvida para o monitoramento e a gestão de dados acadêmicos, provendo um acompanhamento preventivo de riscos de evasão de alunos. O sistema centraliza o controle de dados educacionais e provê indicadores em tempo real para apoio à tomada de decisão pedagógica.

---

## Tecnologias Utilizadas

* **Frontend:** React + TypeScript
* **Backend:** Node.js + Express
* **Banco de Dados:** MySQL 8.0
* **Comunicação do Servidor:** API REST
* **Build Tool:** Vite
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
Crie o arquivo `backend/.env` com os dados do banco e o segredo usado para assinar os tokens JWT (o servidor não inicia sem `JWT_SECRET`):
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
| `conselhos.ver`: ver conselhos e baixar atas | ✓ | ✓ | ✓ |
| `conselhos.registrar`: presença, demandas, registros, pareceres, abonos | ✓ | ✓ | ✓ |
| `conselhos.gerenciar`: criar, agendar, iniciar, encerrar e excluir conselhos | | ✓ | ✓ |
| `atendimentos.ver` / `atendimentos.registrar`: atendimentos do NAE ¹ | | | ✓ |
| `encaminhamentos.ver` / `encaminhamentos.registrar` | ✓ | ✓ | ✓ |
| `cadastros.ver`: consultar cadastros | ✓ | ✓ | ✓ |
| `cadastros.gerenciar`: cursos, disciplinas, períodos, turmas, alunos, notas ¹ | | ✓ | ✓ |
| `usuarios.gerenciar`: criar e alterar contas de servidores ¹ | | ✓ | ✓ |
| `importacao.executar`: importação do SIGAA ¹ | | ✓ | ✓ |
| `auditoria.ver`: logs de auditoria ¹ | | ✓ | ✓ |
| `permissoes.gerenciar`: perfis e permissões ¹ | | ✓ | |

Essa é a matriz padrão, gravada automaticamente quando a tabela está vazia. ¹ Permissão sensível: um perfil com qualquer uma delas não aparece no autocadastro, e a conta é criada em **Cadastros > Servidores** por quem tem `usuarios.gerenciar`. A pessoa define a senha por **Esqueci minha senha**. Sem `usuarios.gerenciar`, cada usuário altera apenas o próprio nome e e-mail. Quem tem só `conselhos.registrar` pode marcar a presença dos convocados, mas não alterar os dados do conselho. Pelo menos um perfil em uso precisa manter `permissoes.gerenciar`, e a API recusa a alteração que tiraria essa permissão de todos.

**E-mail.** Os códigos de confirmação do autocadastro e de **Esqueci minha senha** são enviados por SMTP (Gmail, Outlook ou o servidor de e-mail da instituição):
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=conta@gmail.com
SMTP_PASS=senha_de_app
SMTP_FROM="SIGEP-IFSC <conta@gmail.com>"
```
Sem `SMTP_HOST`, em desenvolvimento o código aparece no console do backend; em produção o pedido de código é recusado com uma mensagem de erro. Cada código vale por 10 minutos, aceita até 5 tentativas, e um novo código só pode ser pedido um minuto depois do anterior.

A ata no modelo moderno (`GET /api/conselhos/:id/ata?modelo=moderno`) sai preenchida com os dados do sistema: os horários de início e encerramento e o responsável pelo registro vêm do log de auditoria, a presidência vem da coordenação do curso e os encaminhamentos vêm dos abertos durante o conselho. Defina `ATA_CAMPUS` (ex.: `ATA_CAMPUS=Florianópolis`) para que o nome do câmpus apareça na ata; sem ela, o câmpus é omitido.

Abra um terminal, acesse a pasta do servidor, instale as dependências e execute o serviço:
```bash
cd sigep-ifsc/backend
npm install
npm start
```
Para reiniciar o servidor automaticamente a cada alteração, use `npx nodemon src/server.js`. Os testes automatizados do backend rodam com `npm test`.

A consulta ao SIGAA no autocadastro ainda é simulada por um servidor de exemplo. Para usá-la em desenvolvimento, rode em outro terminal `cd sigep-ifsc/tests/server`, `npm install` e `npm start` (porta 3002). No build de produção, o botão do SIGAA só aparece se `VITE_SIGAA_URL` estiver definida; sem ela, o cadastro é preenchido manualmente.


4. **Iniciar a Aplicação (Frontend):**
Em outro terminal, acesse a pasta principal do projeto, instale as dependências e rode a interface:
```bash
cd sigep-ifsc/frontend
npm install
npm run dev

```


5. **Acessar a aplicação:**
Abra o navegador e acesse o endereço fornecido pelo terminal do frontend (geralmente `http://localhost:5173`).
