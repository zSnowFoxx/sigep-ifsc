-- =====================================================================
-- SIGEP — Sistema de Gestão e Estratégia Pedagógica
-- Script de criação do banco de dados (MySQL 8.0.16+ / TiDB)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS sigep
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE sigep;

-- =====================================================================
-- 1. TABELAS DE APOIO
-- =====================================================================

CREATE TABLE IF NOT EXISTS perfis (
  id   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_perfis_nome (nome)
);

-- RBAC: permissões de cada perfil. As chaves válidas estão em backend/src/utils/rbac.js, que também
-- define a matriz inicial (gravada pelo backend na primeira vez que a tabela estiver vazia).
-- Editada na tela "Perfis e Permissões".
CREATE TABLE IF NOT EXISTS perfis_permissoes (
  perfil_id INT UNSIGNED NOT NULL,
  permissao VARCHAR(60)  NOT NULL,
  PRIMARY KEY (perfil_id, permissao),
  CONSTRAINT fk_perfis_permissoes_perfil FOREIGN KEY (perfil_id) REFERENCES perfis (id) ON DELETE CASCADE
);

-- Concessões feitas depois da matriz inicial (CONCESSOES em backend/src/utils/rbac.js) já
-- aplicadas neste banco, para não serem refeitas depois de retiradas na tela. Guarda o id da concessão.
CREATE TABLE IF NOT EXISTS perfis_permissoes_aplicadas (
  permissao   VARCHAR(60) NOT NULL PRIMARY KEY,
  aplicada_em DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS funcoes (
  id   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_funcoes_nome (nome)
);

CREATE TABLE IF NOT EXISTS periodos (
  id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ano      CHAR(4)      NOT NULL,
  semestre CHAR(1)      NOT NULL,
  ativo    BOOLEAN      NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id),
  UNIQUE KEY uq_periodos_ano_semestre (ano, semestre),
  CONSTRAINT ck_periodos_semestre CHECK (semestre IN ('1', '2'))
);

-- =====================================================================
-- 2. CADASTROS INSTITUCIONAIS
-- =====================================================================

-- Usuários / Servidores (docentes, coordenadores, equipe pedagógica/NAE...)
CREATE TABLE IF NOT EXISTS usuarios (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  siape     VARCHAR(20)  NOT NULL,
  nome      VARCHAR(150) NOT NULL,
  email     VARCHAR(150) NOT NULL,
  -- Hash bcrypt. NULL = conta criada sem senha (definida via "Esqueci minha senha").
  senha     VARCHAR(255) NULL,
  perfil_id INT UNSIGNED NOT NULL,
  curso_id  INT UNSIGNED NULL,
  criado_em TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_siape (siape),
  UNIQUE KEY uq_usuarios_email (email),
  CONSTRAINT fk_usuarios_perfil FOREIGN KEY (perfil_id) REFERENCES perfis (id)
);

CREATE TABLE IF NOT EXISTS cursos (
  id             INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  codigo         VARCHAR(20)      NOT NULL,
  nome           VARCHAR(150)     NOT NULL,
  tipo           VARCHAR(50)      NULL,
  grau           VARCHAR(50)      NULL,
  modalidade     VARCHAR(50)      NULL,
  ppc            VARCHAR(40)      NULL,
  fases          TINYINT UNSIGNED NULL,
  coordenador_id INT UNSIGNED     NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cursos_codigo (codigo),
  UNIQUE KEY uq_cursos_nome (nome),
  CONSTRAINT fk_cursos_coordenador FOREIGN KEY (coordenador_id) REFERENCES usuarios (id) ON DELETE SET NULL
);

-- usuarios e cursos se referenciam mutuamente, por isso esta FK vem depois.
-- O MySQL 8.0 não tem DROP/ADD ... IF [NOT] EXISTS para FKs: a checagem mantém o script reexecutável.
SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
   WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND CONSTRAINT_NAME = 'fk_usuarios_curso') = 0,
  'ALTER TABLE usuarios ADD CONSTRAINT fk_usuarios_curso FOREIGN KEY (curso_id) REFERENCES cursos (id) ON DELETE SET NULL',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Vínculo semestral entre curso e membros da Equipe Pedagógica/NAE que atuam nos conselhos de classe.
-- Um curso pode ter mais de um membro pedagógico por semestre. O backend também cria a tabela
-- automaticamente na primeira chamada (models/cursoPedagogico.model.js).
CREATE TABLE IF NOT EXISTS cursos_equipe_pedagogica (
  curso_id   INT UNSIGNED NOT NULL,
  periodo_id INT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (curso_id, periodo_id, usuario_id),
  KEY idx_cep_periodo (periodo_id),
  KEY idx_cep_usuario (usuario_id),
  CONSTRAINT fk_cep_curso   FOREIGN KEY (curso_id)   REFERENCES cursos (id)   ON DELETE CASCADE,
  CONSTRAINT fk_cep_periodo FOREIGN KEY (periodo_id) REFERENCES periodos (id) ON DELETE CASCADE,
  CONSTRAINT fk_cep_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS disciplinas (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo        VARCHAR(20)  NOT NULL,
  sigla         VARCHAR(20)  NULL,
  nome          VARCHAR(150) NOT NULL,
  carga_horaria VARCHAR(10)  NULL,
  fase_oferta   VARCHAR(20)  NULL,
  curso_id      INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_disciplinas_codigo (codigo),
  UNIQUE KEY uq_disciplinas_curso_nome (curso_id, nome),
  CONSTRAINT fk_disciplinas_curso FOREIGN KEY (curso_id) REFERENCES cursos (id)
);

CREATE TABLE IF NOT EXISTS turmas (
  id         INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  nome       VARCHAR(100)      NOT NULL,
  curso_id   INT UNSIGNED      NOT NULL,
  periodo_id INT UNSIGNED      NOT NULL,
  -- Fase do curso (1 até cursos.fases), validada pelo backend.
  fase       TINYINT UNSIGNED  NULL,
  -- Não usada: a quantidade de alunos é contada nas matrículas ativas (backend/src/models/turma.model.js).
  alunos_qtd SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_turmas_nome_periodo (nome, periodo_id),
  CONSTRAINT fk_turmas_curso   FOREIGN KEY (curso_id)   REFERENCES cursos (id),
  CONSTRAINT fk_turmas_periodo FOREIGN KEY (periodo_id) REFERENCES periodos (id),
  CONSTRAINT ck_turmas_fase CHECK (fase IS NULL OR fase >= 1)
);

CREATE TABLE IF NOT EXISTS alunos (
  id        INT UNSIGNED             NOT NULL AUTO_INCREMENT,
  matricula VARCHAR(20)              NOT NULL,
  nome      VARCHAR(150)             NOT NULL,
  email     VARCHAR(150)             NULL,
  status    ENUM('Ativo', 'Inativo') NOT NULL DEFAULT 'Ativo',
  PRIMARY KEY (id),
  UNIQUE KEY uq_alunos_matricula (matricula)
);

-- Vínculo aluno x turma (as "turmas" de cada aluno no frontend)
CREATE TABLE IF NOT EXISTS matriculas (
  id       INT UNSIGNED             NOT NULL AUTO_INCREMENT,
  aluno_id INT UNSIGNED             NOT NULL,
  turma_id INT UNSIGNED             NOT NULL,
  status   ENUM('Ativo', 'Inativo') NOT NULL DEFAULT 'Ativo',
  PRIMARY KEY (id),
  UNIQUE KEY uq_matriculas_aluno_turma (aluno_id, turma_id),
  CONSTRAINT fk_matriculas_aluno FOREIGN KEY (aluno_id) REFERENCES alunos (id) ON DELETE CASCADE,
  CONSTRAINT fk_matriculas_turma FOREIGN KEY (turma_id) REFERENCES turmas (id) ON DELETE CASCADE
);

-- Bancos criados antes da coluna status: o backend e fn_turma_do_aluno dependem dela.
SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'matriculas' AND COLUMN_NAME = 'status') = 0,
  'ALTER TABLE matriculas ADD COLUMN status ENUM(''Ativo'', ''Inativo'') NOT NULL DEFAULT ''Ativo'' AFTER turma_id',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Diários de classe (disciplina x turma x professor)
CREATE TABLE IF NOT EXISTS diarios (
  id              INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  codigo          VARCHAR(30)       NOT NULL,
  disciplina_id   INT UNSIGNED      NOT NULL,
  turma_id        INT UNSIGNED      NOT NULL,
  professor_id    INT UNSIGNED      NULL,
  carga_horaria   VARCHAR(10)       NULL,
  aulas_previstas SMALLINT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_diarios_codigo (codigo),
  CONSTRAINT fk_diarios_disciplina FOREIGN KEY (disciplina_id) REFERENCES disciplinas (id),
  CONSTRAINT fk_diarios_turma      FOREIGN KEY (turma_id)      REFERENCES turmas (id),
  CONSTRAINT fk_diarios_professor  FOREIGN KEY (professor_id)  REFERENCES usuarios (id) ON DELETE SET NULL
);

-- Notas e frequência do aluno em cada diário (Dashboard e Avaliação Discente do conselho)
CREATE TABLE IF NOT EXISTS notas_frequencias (
  id                      INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  matricula_id            INT UNSIGNED      NOT NULL,
  diario_id               INT UNSIGNED      NOT NULL,
  media                   DECIMAL(4, 2)     NULL,
  infrequencia            DECIMAL(5, 2)     NULL,
  presencas               SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  faltas_justificadas     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  faltas_nao_justificadas SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_notas_matricula_diario (matricula_id, diario_id),
  CONSTRAINT fk_notas_matricula FOREIGN KEY (matricula_id) REFERENCES matriculas (id) ON DELETE CASCADE,
  CONSTRAINT fk_notas_diario    FOREIGN KEY (diario_id)    REFERENCES diarios (id)    ON DELETE CASCADE,
  CONSTRAINT ck_notas_media        CHECK (media BETWEEN 0 AND 10),
  CONSTRAINT ck_notas_infrequencia CHECK (infrequencia BETWEEN 0 AND 100)
);

CREATE TABLE IF NOT EXISTS usuarios_funcoes (
  usuario_id INT UNSIGNED NOT NULL,
  funcao_id  INT UNSIGNED NOT NULL,
  PRIMARY KEY (usuario_id, funcao_id),
  CONSTRAINT fk_usuarios_funcoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_usuarios_funcoes_funcao  FOREIGN KEY (funcao_id)  REFERENCES funcoes (id)  ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS usuarios_disciplinas (
  usuario_id    INT UNSIGNED NOT NULL,
  disciplina_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (usuario_id, disciplina_id),
  CONSTRAINT fk_usuarios_disciplinas_usuario    FOREIGN KEY (usuario_id)    REFERENCES usuarios (id)    ON DELETE CASCADE,
  CONSTRAINT fk_usuarios_disciplinas_disciplina FOREIGN KEY (disciplina_id) REFERENCES disciplinas (id) ON DELETE CASCADE
);

-- =====================================================================
-- 3. CONSELHOS DE CLASSE
-- =====================================================================

CREATE TABLE IF NOT EXISTS conselhos_lista (
  id                 INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  nome               VARCHAR(255)     NOT NULL,
  -- 1 = Intermediário, 2 = Final, 3 = Pré-Conselho (formulário anônimo dos estudantes)
  tipo               TINYINT UNSIGNED NOT NULL,
  status             ENUM('agendado', 'em_andamento', 'encerrado') NOT NULL DEFAULT 'agendado',
  -- Conselho de origem (ex.: Pré-Conselho ou Intermediário que originou este conselho)
  conselho_origem_id INT UNSIGNED     NULL,
  data_criacao       TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data_realizacao    DATETIME         NULL,
  -- Local da reunião: presencial (local), remoto (link_reuniao) ou híbrido (os dois)
  modalidade         ENUM('presencial', 'remoto', 'hibrido') NULL,
  local              VARCHAR(255)     NULL,
  link_reuniao       VARCHAR(500)     NULL,
  PRIMARY KEY (id),
  KEY idx_conselhos_tipo_status (tipo, status),
  CONSTRAINT ck_conselhos_tipo CHECK (tipo IN (1, 2, 3)),
  CONSTRAINT fk_conselhos_origem FOREIGN KEY (conselho_origem_id) REFERENCES conselhos_lista (id) ON DELETE SET NULL
);

-- Bancos criados antes do local da reunião (o backend também cria as colunas sozinho).
SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'conselhos_lista' AND COLUMN_NAME = 'modalidade') = 0,
  'ALTER TABLE conselhos_lista ADD COLUMN modalidade ENUM(''presencial'', ''remoto'', ''hibrido'') NULL AFTER data_realizacao',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'conselhos_lista' AND COLUMN_NAME = 'local') = 0,
  'ALTER TABLE conselhos_lista ADD COLUMN local VARCHAR(255) NULL AFTER modalidade',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'conselhos_lista' AND COLUMN_NAME = 'link_reuniao') = 0,
  'ALTER TABLE conselhos_lista ADD COLUMN link_reuniao VARCHAR(500) NULL AFTER local',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Turmas relacionadas ao conselho
CREATE TABLE IF NOT EXISTS conselhos_turmas (
  conselho_id INT UNSIGNED NOT NULL,
  turma_id    INT UNSIGNED NOT NULL,
  PRIMARY KEY (conselho_id, turma_id),
  CONSTRAINT fk_conselhos_turmas_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_turmas_turma    FOREIGN KEY (turma_id)    REFERENCES turmas (id)
);

-- Servidores relacionados ao conselho (participantes)
CREATE TABLE IF NOT EXISTS conselhos_servidores (
  conselho_id INT UNSIGNED NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  -- Lista de presença do conselho (intermediário e final). NULL = ainda não registrada.
  presente    BOOLEAN      NULL,
  PRIMARY KEY (conselho_id, usuario_id),
  CONSTRAINT fk_conselhos_servidores_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_servidores_usuario  FOREIGN KEY (usuario_id)  REFERENCES usuarios (id)
);

-- Link público anônimo do Pré-Conselho de Classe (tipo = 3).
-- O backend também cria as tabelas na primeira chamada (models/preConselho.model.js).
CREATE TABLE IF NOT EXISTS pre_conselhos_links (
  conselho_id INT UNSIGNED NOT NULL,
  token       VARCHAR(64)  NOT NULL,
  ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (conselho_id),
  UNIQUE KEY uq_pre_conselho_token (token),
  CONSTRAINT fk_pcl_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE
);

-- Respostas 100% anônimas enviadas pelos estudantes no Pré-Conselho (sem aluno_id, IP ou user-agent).
CREATE TABLE IF NOT EXISTS pre_conselhos_respostas (
  id                      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  conselho_id             INT UNSIGNED NOT NULL,
  turma_id                INT UNSIGNED NOT NULL,
  ano_ingresso            VARCHAR(10)  NULL,
  fase_atual              VARCHAR(30)  NULL,
  dificuldade_ir_aulas    VARCHAR(80)  NOT NULL,
  dificuldades_semestre   JSON         NOT NULL,
  dificuldades_outro      TEXT         NULL,
  dedicacao               VARCHAR(160) NOT NULL,
  resolucao_duvidas       JSON         NOT NULL,
  resolucao_duvidas_outro TEXT         NULL,
  avaliacoes_refletem     VARCHAR(180) NOT NULL,
  fatores_positivos       JSON         NOT NULL,
  destaque_positivo       TEXT         NULL,
  participacao_turma      VARCHAR(160) NOT NULL,
  infraestrutura_nota     VARCHAR(180) NOT NULL,
  infraestrutura_detalhes TEXT         NULL,
  atendimento_nota        VARCHAR(180) NOT NULL,
  atendimento_detalhes    TEXT         NULL,
  observacoes_finais      TEXT         NULL,
  respondido_em           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pcr_conselho_turma (conselho_id, turma_id),
  CONSTRAINT fk_pcr_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
  CONSTRAINT fk_pcr_turma    FOREIGN KEY (turma_id)    REFERENCES turmas (id) ON DELETE CASCADE
);

-- Snapshot congelado dos dados da ata no momento do encerramento do conselho.
-- Impede que alterações posteriores em cadastros, notas ou painel de risco mudem uma ata já encerrada/assinada.
-- O backend também cria a tabela na primeira chamada (models/ata.model.js).
CREATE TABLE IF NOT EXISTS conselhos_atas (
  conselho_id    INT UNSIGNED NOT NULL,
  dados_snapshot JSON         NOT NULL,
  hash_sha256    CHAR(64)     NOT NULL,
  gerada_em      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  gerada_por     INT UNSIGNED NULL,
  PRIMARY KEY (conselho_id),
  CONSTRAINT fk_conselhos_atas_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_atas_usuario  FOREIGN KEY (gerada_por)  REFERENCES usuarios (id) ON DELETE SET NULL
);

-- Assinaturas eletrônicas dos membros presentes no conselho após o encerramento.
-- O backend também cria a tabela na primeira chamada (models/ataAssinatura.model.js).
CREATE TABLE IF NOT EXISTS conselhos_assinaturas (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  conselho_id        INT UNSIGNED NOT NULL,
  usuario_id         INT UNSIGNED NOT NULL,
  assinado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  hash_documento     CHAR(64)     NOT NULL,
  codigo_verificacao VARCHAR(32)  NOT NULL,
  endereco_ip        VARCHAR(45)  NULL,
  user_agent         VARCHAR(500) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conselhos_assinaturas_conselho_usuario (conselho_id, usuario_id),
  UNIQUE KEY uq_conselhos_assinaturas_codigo (codigo_verificacao),
  CONSTRAINT fk_conselhos_assinaturas_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_assinaturas_usuario  FOREIGN KEY (usuario_id)  REFERENCES usuarios (id)
);

-- Demandas gerais: um formulário por turma do conselho
CREATE TABLE IF NOT EXISTS conselhos_demandas (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  conselho_id            INT UNSIGNED NOT NULL,
  turma_id               INT UNSIGNED NOT NULL,
  aluno_representante_id INT UNSIGNED NULL,
  sintese_diagnostico    TEXT         NULL,
  pontos_positivos       JSON         NOT NULL DEFAULT (JSON_ARRAY()),
  dificuldades_apontadas JSON         NOT NULL DEFAULT (JSON_ARRAY()),
  registros_observacoes  TEXT         NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conselhos_demandas_conselho_turma (conselho_id, turma_id),
  -- Garante que a turma faz parte do conselho
  CONSTRAINT fk_conselhos_demandas_conselho_turma FOREIGN KEY (conselho_id, turma_id)
    REFERENCES conselhos_turmas (conselho_id, turma_id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_demandas_representante FOREIGN KEY (aluno_representante_id)
    REFERENCES alunos (id) ON DELETE SET NULL,
  CONSTRAINT ck_conselhos_demandas_pontos       CHECK (JSON_TYPE(pontos_positivos) = 'ARRAY'),
  CONSTRAINT ck_conselhos_demandas_dificuldades CHECK (JSON_TYPE(dificuldades_apontadas) = 'ARRAY')
);

CREATE TABLE IF NOT EXISTS conselhos_demandas_gerais (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  conselho_demanda_id INT UNSIGNED NOT NULL,
  situacao            TEXT         NOT NULL,
  gravidade           ENUM('nao-urgente', 'urgente', 'critica') NOT NULL DEFAULT 'nao-urgente',
  PRIMARY KEY (id),
  CONSTRAINT fk_conselhos_demandas_gerais_demanda FOREIGN KEY (conselho_demanda_id)
    REFERENCES conselhos_demandas (id) ON DELETE CASCADE
);

-- =====================================================================
-- 4. ENCAMINHAMENTOS
-- =====================================================================

CREATE TABLE IF NOT EXISTS encaminhamentos (
  id                      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  aluno_id                INT UNSIGNED NOT NULL,
  -- Preenchido automaticamente a partir do aluno (backend)
  turma_id                INT UNSIGNED NOT NULL,
  -- Conselho em que o encaminhamento foi criado, se houver
  conselho_id             INT UNSIGNED NULL,
  titulo                  VARCHAR(255) NOT NULL,
  -- Lista pré-definida no frontend
  categoria               VARCHAR(80)  NOT NULL,
  -- Ex.: Conselho Intermediário, Painel de Risco, Atendimento NAE
  origem                  VARCHAR(80)  NULL,
  servidor_responsavel_id INT UNSIGNED NULL,
  descricao_inicial       TEXT         NULL,
  status                  ENUM('pendente', 'em-andamento', 'finalizado') NOT NULL DEFAULT 'pendente',
  urgente                 BOOLEAN      NOT NULL DEFAULT FALSE,
  prazo                   DATE         NULL,
  data_criacao            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Quem abriu o encaminhamento (define, com os demais envolvidos, quem pode vê-lo)
  criado_por              INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY idx_encaminhamentos_status (status),
  CONSTRAINT fk_encaminhamentos_aluno       FOREIGN KEY (aluno_id)                REFERENCES alunos (id),
  CONSTRAINT fk_encaminhamentos_turma       FOREIGN KEY (turma_id)                REFERENCES turmas (id),
  CONSTRAINT fk_encaminhamentos_conselho    FOREIGN KEY (conselho_id)             REFERENCES conselhos_lista (id) ON DELETE SET NULL,
  CONSTRAINT fk_encaminhamentos_responsavel FOREIGN KEY (servidor_responsavel_id) REFERENCES usuarios (id)        ON DELETE SET NULL
);

-- Bancos criados antes de criado_por (o backend também cria a coluna ao subir).
SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'encaminhamentos' AND COLUMN_NAME = 'criado_por') = 0,
  'ALTER TABLE encaminhamentos ADD COLUMN criado_por INT UNSIGNED NULL AFTER data_criacao',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Linha do tempo do encaminhamento (criação, triagem, relatos e parecer de conclusão)
CREATE TABLE IF NOT EXISTS encaminhamentos_acompanhamento (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  encaminhamento_id INT UNSIGNED NOT NULL,
  -- NULL = registro gerado pelo sistema
  autor_id          INT UNSIGNED NULL,
  tipo              ENUM('criacao', 'triagem', 'relato', 'conclusao') NOT NULL DEFAULT 'relato',
  relato            TEXT         NOT NULL,
  data_registro     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_acompanhamento_encaminhamento_data (encaminhamento_id, data_registro),
  CONSTRAINT fk_acompanhamento_encaminhamento FOREIGN KEY (encaminhamento_id) REFERENCES encaminhamentos (id) ON DELETE CASCADE,
  CONSTRAINT fk_acompanhamento_autor          FOREIGN KEY (autor_id)          REFERENCES usuarios (id)        ON DELETE SET NULL
);

-- =====================================================================
-- 5. REGISTROS DOCENTES E DELIBERAÇÕES DO CONSELHO
-- =====================================================================

CREATE TABLE IF NOT EXISTS registros_docentes (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  conselho_id       INT UNSIGNED NOT NULL,
  aluno_id          INT UNSIGNED NOT NULL,
  docente_id        INT UNSIGNED NOT NULL,
  data_registro     DATE         NOT NULL DEFAULT (CURRENT_DATE),
  -- Preenchido automaticamente a partir do aluno (backend)
  turma_id          INT UNSIGNED NOT NULL,
  titulo            VARCHAR(255) NOT NULL,
  -- Lista pré-definida no frontend
  categoria         VARCHAR(80)  NOT NULL,
  registro          TEXT         NOT NULL,
  -- Encaminhamento novo ou existente vinculado ao registro
  encaminhamento_id INT UNSIGNED NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_registros_docentes_conselho       FOREIGN KEY (conselho_id)       REFERENCES conselhos_lista (id) ON DELETE CASCADE,
  CONSTRAINT fk_registros_docentes_aluno          FOREIGN KEY (aluno_id)          REFERENCES alunos (id),
  CONSTRAINT fk_registros_docentes_docente        FOREIGN KEY (docente_id)        REFERENCES usuarios (id),
  CONSTRAINT fk_registros_docentes_turma          FOREIGN KEY (turma_id)          REFERENCES turmas (id),
  CONSTRAINT fk_registros_docentes_encaminhamento FOREIGN KEY (encaminhamento_id) REFERENCES encaminhamentos (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS conselhos_deliberacoes (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  conselho_id           INT UNSIGNED NOT NULL,
  aluno_id              INT UNSIGNED NOT NULL,
  -- Preenchido automaticamente a partir do aluno (backend)
  turma_id              INT UNSIGNED NOT NULL,
  alteracoes_realizadas TEXT         NOT NULL,
  risco_evasao          BOOLEAN      NOT NULL DEFAULT FALSE,
  data_registro         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conselhos_deliberacoes_conselho_aluno (conselho_id, aluno_id),
  CONSTRAINT fk_conselhos_deliberacoes_conselho FOREIGN KEY (conselho_id) REFERENCES conselhos_lista (id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_deliberacoes_aluno    FOREIGN KEY (aluno_id)    REFERENCES alunos (id),
  CONSTRAINT fk_conselhos_deliberacoes_turma    FOREIGN KEY (turma_id)    REFERENCES turmas (id)
);

-- Bancos criados antes da coluna risco_evasao.
SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'conselhos_deliberacoes' AND COLUMN_NAME = 'risco_evasao') = 0,
  'ALTER TABLE conselhos_deliberacoes ADD COLUMN risco_evasao BOOLEAN NOT NULL DEFAULT FALSE AFTER alteracoes_realizadas',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Abonos de faltas (abono legal) decididos em conselho. Não alteram notas_frequencias (dados do SIGAA):
-- na exibição, as horas abonadas deixam de ser faltas e contam como presença.
CREATE TABLE IF NOT EXISTS conselhos_abonos (
  id                 INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  conselho_id        INT UNSIGNED      NOT NULL,
  nota_frequencia_id INT UNSIGNED      NOT NULL,
  horas              SMALLINT UNSIGNED NOT NULL,
  -- Lista pré-definida no frontend
  tipo               VARCHAR(80)       NOT NULL,
  fundamentacao      TEXT              NULL,
  usuario_id         INT UNSIGNED      NULL,
  data_registro      TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_conselhos_abonos_nota (nota_frequencia_id),
  CONSTRAINT fk_conselhos_abonos_conselho FOREIGN KEY (conselho_id)        REFERENCES conselhos_lista (id)   ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_abonos_nota     FOREIGN KEY (nota_frequencia_id) REFERENCES notas_frequencias (id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_abonos_usuario  FOREIGN KEY (usuario_id)         REFERENCES usuarios (id)          ON DELETE SET NULL,
  CONSTRAINT ck_conselhos_abonos_horas CHECK (horas > 0)
);

-- Média retificada pelo conselho em uma disciplina do aluno. Não altera notas_frequencias (dados do SIGAA).
CREATE TABLE IF NOT EXISTS conselhos_retificacoes (
  id                 INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  conselho_id        INT UNSIGNED  NOT NULL,
  nota_frequencia_id INT UNSIGNED  NOT NULL,
  media_retificada   DECIMAL(4, 2) NOT NULL,
  usuario_id         INT UNSIGNED  NULL,
  data_registro      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conselhos_retificacoes_conselho_nota (conselho_id, nota_frequencia_id),
  CONSTRAINT fk_conselhos_retificacoes_conselho FOREIGN KEY (conselho_id)        REFERENCES conselhos_lista (id)   ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_retificacoes_nota     FOREIGN KEY (nota_frequencia_id) REFERENCES notas_frequencias (id) ON DELETE CASCADE,
  CONSTRAINT fk_conselhos_retificacoes_usuario  FOREIGN KEY (usuario_id)         REFERENCES usuarios (id)          ON DELETE SET NULL,
  CONSTRAINT ck_conselhos_retificacoes_media CHECK (media_retificada BETWEEN 0 AND 10)
);

-- =====================================================================
-- 6. ATENDIMENTOS (NAE)
-- =====================================================================

CREATE TABLE IF NOT EXISTS atendimentos (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  aluno_id         INT UNSIGNED NOT NULL,
  -- Preenchido automaticamente a partir do aluno (backend)
  turma_id         INT UNSIGNED NOT NULL,
  servidor_id      INT UNSIGNED NULL,
  data_atendimento DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Listas pré-definidas no frontend
  motivo           VARCHAR(80)  NOT NULL,
  forma_contato    VARCHAR(80)  NULL,
  relato           TEXT         NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_atendimentos_aluno    FOREIGN KEY (aluno_id)    REFERENCES alunos (id),
  CONSTRAINT fk_atendimentos_turma    FOREIGN KEY (turma_id)    REFERENCES turmas (id),
  CONSTRAINT fk_atendimentos_servidor FOREIGN KEY (servidor_id) REFERENCES usuarios (id) ON DELETE SET NULL
);

-- Formulário de Atendimento Social: só quem tem a função Assistente Social. Vários atendimentos
-- por aluno formam o histórico. Os conselhos recebem só data, modalidade e motivo. O backend
-- também cria a tabela na primeira chamada (models/atendimentoSocial.model.js).
CREATE TABLE IF NOT EXISTS atendimentos_sociais (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  aluno_id         INT UNSIGNED NOT NULL,
  -- Turma do aluno na data do atendimento (curso e semestre)
  turma_id         INT UNSIGNED NULL,
  data_atendimento DATE         NOT NULL,
  -- presencial | online | telefonico
  modalidade       VARCHAR(20)  NOT NULL,
  motivo           VARCHAR(80)  NOT NULL,
  motivo_outro     VARCHAR(255) NULL,
  descricao        TEXT         NOT NULL,
  duvidas          TEXT         NULL,
  servidor_id      INT UNSIGNED NULL,
  criado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_atendimentos_sociais_aluno (aluno_id, data_atendimento),
  CONSTRAINT fk_atendimentos_sociais_aluno    FOREIGN KEY (aluno_id)    REFERENCES alunos (id)   ON DELETE CASCADE,
  CONSTRAINT fk_atendimentos_sociais_turma    FOREIGN KEY (turma_id)    REFERENCES turmas (id)   ON DELETE SET NULL,
  CONSTRAINT fk_atendimentos_sociais_servidor FOREIGN KEY (servidor_id) REFERENCES usuarios (id) ON DELETE SET NULL
);

-- Códigos de verificação de e-mail (autocadastro e redefinição de senha). Só o hash do código
-- é guardado. O backend também cria a tabela na primeira chamada (utils/otpStore.js).
CREATE TABLE IF NOT EXISTS codigos_verificacao (
  email       VARCHAR(150)     NOT NULL,
  codigo_hash CHAR(64)         NOT NULL,
  expira_em   DATETIME         NOT NULL,
  criado_em   DATETIME         NOT NULL,
  verificado  BOOLEAN          NOT NULL DEFAULT FALSE,
  tentativas  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (email)
);

-- Notificações do sistema (o envio por e-mail para a coordenação pedagógica é disparado em paralelo).
-- O backend também cria a tabela na primeira chamada (models/notificacao.model.js).
CREATE TABLE IF NOT EXISTS notificacoes (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id        INT UNSIGNED NOT NULL,
  tipo              ENUM('risco', 'conselho', 'assinatura', 'encaminhamento', 'importacao') NOT NULL,
  titulo            VARCHAR(160) NOT NULL,
  mensagem          TEXT         NOT NULL,
  referencia_modulo VARCHAR(40)  NULL,
  referencia_id     INT UNSIGNED NULL,
  lida              BOOLEAN      NOT NULL DEFAULT FALSE,
  chave_dedup       VARCHAR(120) NULL,
  criada_em         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notificacoes_usuario_lida (usuario_id, lida, criada_em),
  UNIQUE KEY uq_notificacoes_usuario_chave (usuario_id, chave_dedup),
  CONSTRAINT fk_notificacoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
);

-- =====================================================================
-- 7. AUDITORIA
-- =====================================================================

CREATE TABLE IF NOT EXISTS logs_auditoria (
  id_log           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id       INT UNSIGNED    NULL,
  acao             VARCHAR(20)     NOT NULL,
  tabela_afetada   VARCHAR(100)    NOT NULL,
  registro_id      VARCHAR(255)    NULL,
  dados_anteriores JSON            NULL,
  dados_novos      JSON            NULL,
  data_hora        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  endereco_ip      VARCHAR(45)     NULL,
  user_agent       VARCHAR(500)    NULL,
  PRIMARY KEY (id_log),
  KEY idx_logs_auditoria_data_hora (data_hora),
  KEY idx_logs_auditoria_registro (tabela_afetada, registro_id),
  CONSTRAINT fk_logs_auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
);

-- Índices dos filtros da consulta de logs, para bancos criados antes deles (mesma checagem das FKs acima).
SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'logs_auditoria' AND INDEX_NAME = 'idx_logs_auditoria_data_hora') = 0,
  'CREATE INDEX idx_logs_auditoria_data_hora ON logs_auditoria (data_hora)',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'logs_auditoria' AND INDEX_NAME = 'idx_logs_auditoria_registro') = 0,
  'CREATE INDEX idx_logs_auditoria_registro ON logs_auditoria (tabela_afetada, registro_id)',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- =====================================================================
-- 8. REGRAS MANTIDAS PELO BACKEND (o TiDB não suporta triggers/functions)
-- - turma_id automático a partir do aluno: backend/src/utils/turmaDoAluno.js
-- - usuarios.curso_id <-> cursos.coordenador_id: backend/src/models/curso.model.js
-- - snapshot congelado da ata ao encerrar: backend/src/models/ata.model.js
-- - assinatura restrita a membros presentes (inclusive coordenador): backend/src/controllers/ataAssinatura.controller.js
-- =====================================================================
