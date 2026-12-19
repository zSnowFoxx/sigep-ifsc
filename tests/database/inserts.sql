-- =====================================================================
-- SIGEP — Sistema de Gestão e Estratégia Pedagógica
-- Dados de exemplo (MySQL 8.0.16+ / TiDB)
--
-- Execute em um banco vazio, logo depois de schema.sql. Os ids são fixos e as tabelas se
-- referenciam por eles; INSERT IGNORE só evita erro ao rodar o script de novo.
--
-- Senha de todos os servidores: "teste" (exceto Ricardo Alves, que não tem senha).
-- Logins genéricos: servidor@, professor@, coordenador@ e equipe@ifsc.edu.br.
--
-- Período ativo: 2026.2. As datas tomam 03/12/2026 como "hoje".
--
-- Conselhos encerrados (histórico, ata congelada em conselhos_atas e assinaturas eletrônicas)
--   1-2    TDS 2025.2: intermediário e final — todas as assinaturas concluídas.
--   12-13  Mecatrônica 2025.2: intermediário e final — todas as assinaturas concluídas.
--   14-15  Administração 2025.2: intermediário e final — todas as assinaturas concluídas.
--   3-4    TDS 2026.1: intermediário e final, com abono e retificações — assinaturas parciais
--          (3: professor@ e equipe@ pendentes; 4: coordenador@ e equipe@ pendentes).
--   5      Mecatrônica 2026.1: final sem intermediário de origem — todas as assinaturas concluídas.
--   16-17  Administração 2026.1: intermediário (parcial, equipe@ pendente) e final (todas concluídas).
--   18-19  Enfermagem 2026.1: intermediário (todas concluídas) e final (assinaturas parciais).
--   7, 9, 20  intermediários de 2026.2 já encerrados, com o final em aberto (abaixo):
--          7 (parcial), 9 (coordenadora Patrícia Nunes ausente — não pode assinar; equipe@ pendente),
--          20 (nenhuma assinatura registrada ainda).
--
-- Conselhos em aberto (2026.2)
--   6      TDS: intermediário em andamento, com presença parcial e demandas em 2 das 3 turmas.
--   8      Mecatrônica: final agendado para 10/12 (a iniciar).
--   10     Administração: final iniciado em 02/12, com presença, pareceres, abono e
--          retificação preenchidos em parte.
--   11     Enfermagem diurno: intermediário recém-criado, sem nada preenchido.
--   21     Enfermagem noturno: final agendado para 01/12 e ainda não iniciado (atrasado).
--   22     Mecatrônica 3ª fase: intermediário em andamento, com presença parcial, demanda e registros.
--
-- Alunos
--   Trajetória em três períodos: turmas TDS e Mecatrônica que entraram em 2025.2.
--   Formados: turmas TDS (ingresso 2025.1) e Administração (ingresso 2025.2) concluíram em 2026.1.
--   Dependência (duas turmas no mesmo período): Carlos Henrique Souza (TDS) e Beatriz Oliveira (Mecatrônica).
--   Dependência só para concluir o curso: Murilo Teles (TDS) e Sabrina Lopes (Administração).
--   Repetente: Rafael Augusto Neves refez a 1ª fase de TDS em 2026.1.
--   Transferência: Matheus Ribeiro saiu da Mecatrônica para TDS (matrícula inativa na origem).
--   Trancamento: Bruna Teixeira (aluna e matrícula de 2026.2 inativas).
--   Retorno de trancamento: Kauã Ferraz trancou 2026.1 e voltou em 2026.2.
--   Desistente: Elaine Cordeiro (Administração, maio/2026), sem médias na 2ª fase.
--   Evasão em curso: Laura Cardoso, ativa, com infrequência acima de 50% e busca ativa do NAE.
--   Risco: Camila Dias Santos (crítico), Lucas Mendes Costa (frequência), Amanda Martins (trabalho),
--          Wesley Tavares (desde 2026.1), Arthur Nascimento (queda na 3ª fase), Fabiana Rocha (noturno).
--   Homônimos em turmas diferentes: Gabriel Souza (TDS 1ª e 2ª fase).
--   Faltas justificadas lançadas em horas: Rogério Vasconcelos (Fundamentos de Enfermagem).
--
-- Turmas
--   Duas turmas da mesma fase no período: Enfermagem 1ª fase diurno e noturno (2026.2).
--   Turma sem alunos nem diários: Mecatrônica 4ª fase (2026.2).
--   Enfermagem 1ª fase diurno: médias de Biossegurança não lançadas e diário sem professor
--   (como vêm da importação).
-- =====================================================================

USE sigep;

-- =====================================================================
-- 1. TABELAS DE APOIO
-- =====================================================================

INSERT IGNORE INTO periodos (id, ano, semestre, ativo) VALUES
  (1, '2025', '2', FALSE),
  (2, '2026', '1', FALSE),
  (3, '2026', '2', TRUE);

INSERT IGNORE INTO perfis (id, nome) VALUES
  (1, 'Professor'),
  (2, 'Coordenador de Curso'),
  (3, 'Equipe Pedagógica/NAE'),
  (4, 'Servidor Geral');

INSERT IGNORE INTO funcoes (id, nome) VALUES
  -- Equipe Pedagógica / NAE
  (1,  'Pedagogo(a)'),
  (2,  'Psicólogo(a) Educacional'),
  (3,  'Assistente Social'),
  (4,  'Tradutor(a) e Intérprete de LIBRAS'),
  (5,  'Orientador(a) Educacional'),
  (6,  'Técnico(a) em Assuntos Educacionais'),
  (7,  'Apoio ao Núcleo de Acessibilidade (NAPNE)'),

  -- Gestão e Coordenação
  (8,  'Coordenador(a) de Curso'),
  (9,  'Coordenador(a) de Ensino'),
  (10, 'Coordenador(a) de Pesquisa e Extensão'),
  (11, 'Coordenador(a) de Estágios'),
  (12, 'Coordenador(a) de Turno Matutino'),
  (13, 'Coordenador(a) de Turno Vespertino'),
  (14, 'Coordenador(a) de Turno Noturno'),

  -- Secretaria Acadêmica e Administração
  (15, 'Secretário(a) Acadêmico(a)'),
  (16, 'Assistente Administrativo'),
  (17, 'Apoio à Secretaria'),
  (18, 'Atendimento ao Estudante'),
  (19, 'Gestor(a) de Protocolo e Documentos'),

  -- Docência e Laboratórios
  (20, 'Professor(a) Regente'),
  (21, 'Professor(a) Orientador(a) de TCC'),
  (22, 'Técnico(a) de Laboratório'),
  (23, 'Responsável por Laboratório de Informática'),

  -- Suporte Geral e TI
  (24, 'Suporte de TI e Infraestrutura'),
  (25, 'Administrador(a) de Sistemas'),
  (26, 'Apoio Operacional / Logística');

-- =====================================================================
-- 2. SERVIDORES, CURSOS E DISCIPLINAS
-- usuarios e cursos se referenciam: os coordenadores recebem o curso_id depois dos cursos.
-- =====================================================================

INSERT IGNORE INTO usuarios (id, siape, nome, email, senha, perfil_id) VALUES
  -- Logins de teste
  (1,  '1234567', 'Servidor Exemplo',    'servidor@ifsc.edu.br',          '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 4),
  (2,  '2222222', 'Professor Exemplo',   'professor@ifsc.edu.br',         '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),
  (3,  '4343434', 'Coordenador Exemplo', 'coordenador@ifsc.edu.br',       '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 2),  -- coordena TDS e leciona Desenvolvimento Mobile
  (4,  '7654321', 'Equipe Pedagógica',   'equipe@ifsc.edu.br',            '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 3),

  -- Coordenadores de curso
  (5,  '5555555', 'Marcos Teixeira',     'marcos.teixeira@ifsc.edu.br',   '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 2),  -- Mecatrônica; leciona Hidráulica
  (6,  '6666666', 'Patrícia Nunes',      'patricia.nunes@ifsc.edu.br',    '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 2),  -- Administração; leciona Gestão de Pessoas
  (7,  '7777777', 'Helena Prado',        'helena.prado@ifsc.edu.br',      '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 2),  -- Enfermagem

  -- Professores
  (8,  '1010101', 'Carlos Silva',        'carlos.silva@ifsc.edu.br',      '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),
  (9,  '1111111', 'Ana Souza',           'ana.souza@ifsc.edu.br',         '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),
  (10, '1212121', 'Roberto Santos',      'roberto.santos@ifsc.edu.br',    '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),
  (11, '1313131', 'Juliana Lima',        'juliana.lima@ifsc.edu.br',      '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),
  (12, '1919191', 'Rafael Moreira',      'rafael.moreira@ifsc.edu.br',    '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),  -- Matemática em TDS e Mecatrônica
  (13, '2020202', 'Beatriz Antunes',     'beatriz.antunes@ifsc.edu.br',   '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),
  (19, '2121212', 'Diego Fontana',       'diego.fontana@ifsc.edu.br',     '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),  -- Robótica e Automação (Mecatrônica 3ª fase)
  (20, '2323232', 'Simone Batista',      'simone.batista@ifsc.edu.br',    '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),  -- Enfermagem, turma noturna
  (21, '2424242', 'Paulo Vidal',         'paulo.vidal@ifsc.edu.br',       '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 1),

  -- Equipe Pedagógica / NAE
  (14, '1414141', 'Mariana Costa',       'mariana.costa@ifsc.edu.br',     '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 3),
  (15, '1515151', 'Fernanda Oliveira',   'fernanda.oliveira@ifsc.edu.br', '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 3),
  (16, '1616161', 'Lucas Martins',       'lucas.martins@ifsc.edu.br',     '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 3),
  (17, '1717171', 'Camila Rodrigues',    'camila.rodrigues@ifsc.edu.br',  '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 3),
  (22, '2525252', 'Tatiane Moura',       'tatiane.moura@ifsc.edu.br',     '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 3),
  (23, '2626262', 'Gisele Ramos',        'gisele.ramos@ifsc.edu.br',      '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 3),

  -- Servidores gerais
  (24, '2727272', 'Bruno Cavalcanti',    'bruno.cavalcanti@ifsc.edu.br',  '$2b$10$abcdefghijklmnopqrstuun5X9sI3N72casQ.UG9TGLnV1MAprdMy', 4),
  (18, '1818181', 'Ricardo Alves',       'ricardo.alves@ifsc.edu.br',     NULL,                                                           4);  -- sem senha: testa o "Esqueci minha senha"

INSERT IGNORE INTO cursos (id, codigo, nome, tipo, grau, modalidade, ppc, fases, coordenador_id) VALUES
  (1, 'TDS', 'Técnico em Desenvolvimento de Sistemas', 'Técnico',  'Concomitante', 'Presencial', 'PPC 2023', 3, 3),
  (2, 'MEC', 'Técnico em Mecatrônica',                 'Técnico',  'Subsequente',  'Presencial', 'PPC 2023', 4, 5),
  (3, 'ADM', 'Técnico em Administração',               'Técnico',  'Subsequente',  'Presencial', 'PPC 2025', 2, 6),
  (4, 'ENF', 'Técnico em Enfermagem',                  'Técnico',  'Concomitante', 'Presencial', 'PPC 2025', 4, 7),
  (5, 'CCP', 'Ciência da Computação',                  'Superior', 'Bacharelado',  'EAD',        'PPC 2023', 8, NULL);  -- sem coordenador e sem turmas, como um curso recém-criado

UPDATE usuarios SET curso_id = CASE id
  WHEN 3 THEN 1
  WHEN 5 THEN 2
  WHEN 6 THEN 3
  WHEN 7 THEN 4
END
WHERE id IN (3, 5, 6, 7);

-- Vínculos semestrais de servidores da Equipe Pedagógica/NAE aos cursos (um curso pode ter mais de um membro)
INSERT IGNORE INTO cursos_equipe_pedagogica (curso_id, periodo_id, usuario_id) VALUES
  -- 2025.2 (periodo 1)
  (1, 1, 4),  (1, 1, 14),  -- TDS: Equipe Pedagógica + Mariana Costa
  (2, 1, 15),              -- Mecatrônica: Fernanda Oliveira
  (3, 1, 16),              -- Administração: Lucas Martins

  -- 2026.1 (periodo 2)
  (1, 2, 4),  (1, 2, 14),  -- TDS: Equipe Pedagógica + Mariana Costa
  (2, 2, 15), (2, 2, 16),  -- Mecatrônica: Fernanda Oliveira + Lucas Martins
  (3, 2, 4),  (3, 2, 17),  -- Administração: Equipe Pedagógica + Camila Rodrigues
  (4, 2, 22),              -- Enfermagem: Tatiane Moura

  -- 2026.2 (periodo 3, ativo)
  (1, 3, 4),  (1, 3, 14),  -- TDS: Equipe Pedagógica + Mariana Costa
  (2, 3, 15), (2, 3, 23),  -- Mecatrônica: Fernanda Oliveira + Gisele Ramos
  (3, 3, 4),  (3, 3, 17),  -- Administração: Equipe Pedagógica + Camila Rodrigues
  (4, 3, 22), (4, 3, 16);  -- Enfermagem: Tatiane Moura + Lucas Martins

INSERT IGNORE INTO disciplinas (id, codigo, sigla, nome, carga_horaria, fase_oferta, curso_id) VALUES
  -- Técnico em Desenvolvimento de Sistemas
  (1,  'TDS101', 'ALG',   'Algoritmos e Programação',           '80h', '1ª Fase', 1),
  (2,  'TDS102', 'MAT',   'Matemática Aplicada à Computação',   '40h', '1ª Fase', 1),
  (3,  'TDS201', 'BD',    'Banco de Dados',                     '60h', '2ª Fase', 1),
  (4,  'TDS202', 'PW',    'Programação Web',                    '80h', '2ª Fase', 1),
  (5,  'TDS301', 'ES',    'Engenharia de Software',             '60h', '3ª Fase', 1),
  (6,  'TDS302', 'DM',    'Desenvolvimento Mobile',             '80h', '3ª Fase', 1),

  -- Técnico em Mecatrônica
  (7,  'MEC101', 'ELE',   'Eletrônica Digital',                 '60h', '1ª Fase', 2),
  (8,  'MEC102', 'MAP',   'Matemática Aplicada',                '40h', '1ª Fase', 2),
  (9,  'MEC201', 'HID',   'Hidráulica e Pneumática',            '60h', '2ª Fase', 2),
  (10, 'MEC202', 'CLP',   'Controladores Lógicos Programáveis', '80h', '2ª Fase', 2),
  (11, 'MEC301', 'ROB',   'Robótica Industrial',                '60h', '3ª Fase', 2),
  (12, 'MEC302', 'AUT',   'Automação Industrial',               '80h', '3ª Fase', 2),

  -- Técnico em Administração
  (13, 'ADM101', 'CONT',  'Contabilidade Básica',               '60h', '1ª Fase', 3),
  (14, 'ADM102', 'COM',   'Comunicação Empresarial',            '40h', '1ª Fase', 3),
  (15, 'ADM201', 'RH',    'Gestão de Pessoas',                  '60h', '2ª Fase', 3),
  (16, 'ADM202', 'FIN',   'Administração Financeira',           '60h', '2ª Fase', 3),

  -- Técnico em Enfermagem
  (17, 'ENF101', 'ANA',   'Anatomia e Fisiologia Humana',       '80h', '1ª Fase', 4),
  (18, 'ENF102', 'BIO',   'Biossegurança',                      '40h', '1ª Fase', 4),
  (19, 'ENF201', 'FAR',   'Farmacologia Aplicada',              '60h', '2ª Fase', 4),
  (20, 'ENF202', 'FUND',  'Fundamentos de Enfermagem',          '80h', '2ª Fase', 4),

  -- Ciência da Computação (sem turmas)
  (21, 'CCP101', 'FPROG', 'Fundamentos de Programação',         '80h', '1ª Fase', 5),
  (22, 'CCP102', 'CALC',  'Cálculo I',                          '80h', '1ª Fase', 5);

INSERT IGNORE INTO usuarios_disciplinas (usuario_id, disciplina_id) VALUES
  (2,  1),  -- Professor Exemplo · Algoritmos e Programação
  (2,  4),  -- Professor Exemplo · Programação Web
  (3,  6),  -- Coordenador Exemplo · Desenvolvimento Mobile
  (5,  9),  -- Marcos Teixeira · Hidráulica e Pneumática
  (6,  15),  -- Patrícia Nunes · Gestão de Pessoas
  (7,  20),  -- Helena Prado · Fundamentos de Enfermagem
  (8,  3),  -- Carlos Silva · Banco de Dados
  (8,  5),  -- Carlos Silva · Engenharia de Software
  (9,  7),  -- Ana Souza · Eletrônica Digital
  (9,  10),  -- Ana Souza · Controladores Lógicos Programáveis
  (10, 13),  -- Roberto Santos · Contabilidade Básica
  (10, 16),  -- Roberto Santos · Administração Financeira
  (11, 17),  -- Juliana Lima · Anatomia e Fisiologia Humana
  (11, 19),  -- Juliana Lima · Farmacologia Aplicada
  (12, 2),  -- Rafael Moreira · Matemática Aplicada à Computação
  (12, 8),  -- Rafael Moreira · Matemática Aplicada
  (13, 14),  -- Beatriz Antunes · Comunicação Empresarial
  (19, 11),  -- Diego Fontana · Robótica Industrial
  (19, 12),  -- Diego Fontana · Automação Industrial
  (20, 17),  -- Simone Batista · Anatomia e Fisiologia Humana
  (20, 18),  -- Simone Batista · Biossegurança
  (21, 14);  -- Paulo Vidal · Comunicação Empresarial

INSERT IGNORE INTO usuarios_funcoes (usuario_id, funcao_id) VALUES
  (1,  15),  -- Servidor Exemplo · Secretário(a) Acadêmico(a)
  (1,  16),  -- Servidor Exemplo · Assistente Administrativo
  (2,  20),  -- Professor Exemplo · Professor(a) Regente
  (2,  21),  -- Professor Exemplo · Professor(a) Orientador(a) de TCC
  (3,  8),  -- Coordenador Exemplo · Coordenador(a) de Curso
  (3,  23),  -- Coordenador Exemplo · Responsável por Laboratório de Informática
  (4,  1),  -- Equipe Pedagógica · Pedagogo(a)
  (4,  5),  -- Equipe Pedagógica · Orientador(a) Educacional
  (5,  8),  -- Marcos Teixeira · Coordenador(a) de Curso
  (5,  11),  -- Marcos Teixeira · Coordenador(a) de Estágios
  (6,  8),  -- Patrícia Nunes · Coordenador(a) de Curso
  (6,  10),  -- Patrícia Nunes · Coordenador(a) de Pesquisa e Extensão
  (7,  8),  -- Helena Prado · Coordenador(a) de Curso
  (7,  9),  -- Helena Prado · Coordenador(a) de Ensino
  (8,  20),  -- Carlos Silva · Professor(a) Regente
  (8,  21),  -- Carlos Silva · Professor(a) Orientador(a) de TCC
  (9,  20),  -- Ana Souza · Professor(a) Regente
  (9,  22),  -- Ana Souza · Técnico(a) de Laboratório
  (10, 20),  -- Roberto Santos · Professor(a) Regente
  (11, 20),  -- Juliana Lima · Professor(a) Regente
  (11, 21),  -- Juliana Lima · Professor(a) Orientador(a) de TCC
  (12, 20),  -- Rafael Moreira · Professor(a) Regente
  (13, 20),  -- Beatriz Antunes · Professor(a) Regente
  (19, 20),  -- Diego Fontana · Professor(a) Regente
  (19, 22),  -- Diego Fontana · Técnico(a) de Laboratório
  (20, 20),  -- Simone Batista · Professor(a) Regente
  (21, 20),  -- Paulo Vidal · Professor(a) Regente
  (14, 1),  -- Mariana Costa · Pedagogo(a)
  (14, 5),  -- Mariana Costa · Orientador(a) Educacional
  (15, 2),  -- Fernanda Oliveira · Psicólogo(a) Educacional
  (16, 3),  -- Lucas Martins · Assistente Social
  (16, 7),  -- Lucas Martins · Apoio ao Núcleo de Acessibilidade (NAPNE)
  (17, 4),  -- Camila Rodrigues · Tradutor(a) e Intérprete de LIBRAS
  (17, 6),  -- Camila Rodrigues · Técnico(a) em Assuntos Educacionais
  (22, 6),  -- Tatiane Moura · Técnico(a) em Assuntos Educacionais
  (23, 5),  -- Gisele Ramos · Orientador(a) Educacional
  (24, 15),  -- Bruno Cavalcanti · Secretário(a) Acadêmico(a)
  (24, 19),  -- Bruno Cavalcanti · Gestor(a) de Protocolo e Documentos
  (18, 24),  -- Ricardo Alves · Suporte de TI e Infraestrutura
  (18, 26);  -- Ricardo Alves · Apoio Operacional / Logística

-- =====================================================================
-- 3. TURMAS, ALUNOS E MATRÍCULAS
-- Nomes de turma no padrão da importação; o mesmo nome se repete em períodos diferentes.
-- =====================================================================

INSERT IGNORE INTO turmas (id, nome, curso_id, periodo_id, fase, alunos_qtd) VALUES
  -- 2025.2
  (1,  'Técnico em Desenvolvimento de Sistemas - 1ª Fase', 1, 1, 1, 7),
  (13, 'Técnico em Desenvolvimento de Sistemas - 2ª Fase', 1, 1, 2, 6),
  (15, 'Técnico em Mecatrônica - 1ª Fase',                 2, 1, 1, 6),
  (18, 'Técnico em Administração - 1ª Fase',               3, 1, 1, 5),

  -- 2026.1
  (2,  'Técnico em Desenvolvimento de Sistemas - 1ª Fase', 1, 2, 1, 9),
  (3,  'Técnico em Desenvolvimento de Sistemas - 2ª Fase', 1, 2, 2, 6),
  (14, 'Técnico em Desenvolvimento de Sistemas - 3ª Fase', 1, 2, 3, 6),
  (4,  'Técnico em Mecatrônica - 1ª Fase',                 2, 2, 1, 6),
  (16, 'Técnico em Mecatrônica - 2ª Fase',                 2, 2, 2, 5),
  (20, 'Técnico em Administração - 1ª Fase',               3, 2, 1, 7),
  (19, 'Técnico em Administração - 2ª Fase',               3, 2, 2, 4),
  (21, 'Técnico em Enfermagem - 1ª Fase',                  4, 2, 1, 6),

  -- 2026.2 (ativo)
  (5,  'Técnico em Desenvolvimento de Sistemas - 1ª Fase', 1, 3, 1, 9),
  (6,  'Técnico em Desenvolvimento de Sistemas - 2ª Fase', 1, 3, 2, 9),
  (7,  'Técnico em Desenvolvimento de Sistemas - 3ª Fase', 1, 3, 3, 7),
  (8,  'Técnico em Mecatrônica - 1ª Fase',                 2, 3, 1, 9),
  (9,  'Técnico em Mecatrônica - 2ª Fase',                 2, 3, 2, 6),
  (17, 'Técnico em Mecatrônica - 3ª Fase',                 2, 3, 3, 5),
  (24, 'Técnico em Mecatrônica - 4ª Fase',                 2, 3, 4, 0),
  (10, 'Técnico em Administração - 1ª Fase',               3, 3, 1, 8),
  (11, 'Técnico em Administração - 2ª Fase',               3, 3, 2, 8),
  (12, 'Técnico em Enfermagem - 1ª Fase',                  4, 3, 1, 9),
  (23, 'Técnico em Enfermagem - 1ª Fase - Noturno',        4, 3, 1, 6),
  (22, 'Técnico em Enfermagem - 2ª Fase',                  4, 3, 2, 6);

INSERT IGNORE INTO alunos (id, matricula, nome, email, status) VALUES
  -- TDS, ingresso 2025.1: 2ª fase (2025.2) → 3ª (2026.1); a turma concluiu o curso
  (1,  '202510806001', 'Otávio Brandão',         'otavio.brandao@aluno.ifsc.edu.br',      'Inativo'),  -- concluiu o curso em 2026.1
  (2,  '202510806002', 'Yasmin Carvalho',        'yasmin.carvalho@aluno.ifsc.edu.br',     'Inativo'),  -- concluiu o curso em 2026.1
  (3,  '202510806003', 'Henrique Bastos',        'henrique.bastos@aluno.ifsc.edu.br',     'Inativo'),  -- concluiu o curso em 2026.1
  (4,  '202510806004', 'Renata Lacerda',         'renata.lacerda@aluno.ifsc.edu.br',      'Inativo'),  -- concluiu o curso em 2026.1
  (5,  '202510806005', 'Murilo Teles',           'murilo.teles@aluno.ifsc.edu.br',        'Ativo'),   -- falta só Engenharia de Software para concluir
  (6,  '202510806006', 'Nicole Prates',          'nicole.prates@aluno.ifsc.edu.br',       'Inativo'),  -- concluiu o curso em 2026.1

  -- TDS, ingresso 2025.2: 1ª fase (2025.2) → 2ª (2026.1) → 3ª (2026.2)
  (7,  '202520806001', 'Ana Beatriz Ferreira',   'ana.ferreira@aluno.ifsc.edu.br',        'Ativo'),
  (8,  '202520806002', 'João Pedro Silva',       'joao.silva@aluno.ifsc.edu.br',          'Ativo'),
  (9,  '202520806003', 'Carlos Henrique Souza',  'carlos.souza@aluno.ifsc.edu.br',        'Ativo'),   -- dependência de Banco de Dados em 2026.2
  (10, '202520806004', 'Maria Eduarda Oliveira', 'maria.oliveira@aluno.ifsc.edu.br',      'Ativo'),
  (11, '202520806005', 'Lucas Mendes Costa',     'lucas.costa@aluno.ifsc.edu.br',         'Ativo'),   -- infrequência desde 2025.2, acompanhado pelo NAE
  (12, '202520806006', 'Fernanda Costa Lima',    'fernanda.lima@aluno.ifsc.edu.br',       'Ativo'),
  (13, '202520806007', 'Rafael Augusto Neves',   'rafael.neves@aluno.ifsc.edu.br',        'Ativo'),   -- repetente: refez a 1ª fase em 2026.1

  -- TDS, ingresso 2026.1: 1ª fase (2026.1) → 2ª (2026.2)
  (14, '202610806001', 'Isabela Rocha Martins',  'isabela.martins@aluno.ifsc.edu.br',     'Ativo'),
  (15, '202610806002', 'Thiago Alves Pereira',   'thiago.pereira@aluno.ifsc.edu.br',      'Ativo'),
  (16, '202610806003', 'Camila Dias Santos',     'camila.santos@aluno.ifsc.edu.br',       'Ativo'),   -- risco crítico em 2026.2
  (17, '202610806004', 'Gabriel Souza',          'gabriel.souza@aluno.ifsc.edu.br',       'Ativo'),   -- homônimo do Gabriel Souza da 1ª fase
  (18, '202610806005', 'Larissa Fernandes',      'larissa.fernandes@aluno.ifsc.edu.br',   'Ativo'),
  (19, '202610806006', 'Bruna Teixeira',         'bruna.teixeira@aluno.ifsc.edu.br',      'Inativo'),  -- trancou a matrícula em out/2026
  (20, '202610806007', 'Nathan Guedes',          'nathan.guedes@aluno.ifsc.edu.br',       'Ativo'),
  (21, '202610806008', 'Ester Machado',          'ester.machado@aluno.ifsc.edu.br',       'Ativo'),

  -- TDS, ingresso 2026.2 (vindos da importação, sem e-mail)
  (22, '202620806001', 'Vinicius Costa',         NULL,                                    'Ativo'),
  (23, '202620806002', 'Livia Rocha',            NULL,                                    'Ativo'),
  (24, '202620806003', 'Gabriel Souza',          NULL,                                    'Ativo'),   -- homônimo do Gabriel Souza da 2ª fase
  (25, '202620806004', 'Leticia Gomes',          NULL,                                    'Ativo'),
  (26, '202620806005', 'Guilherme Castro',       NULL,                                    'Ativo'),   -- aluno surdo, acompanhado pela intérprete de Libras
  (27, '202620806006', 'Pietra Cardoso',         NULL,                                    'Ativo'),
  (28, '202620806007', 'Davi Lucca Amaral',      NULL,                                    'Ativo'),
  (29, '202620806008', 'Mirela Santana',         NULL,                                    'Ativo'),

  -- Mecatrônica, ingresso 2025.2: 1ª fase (2025.2) → 2ª (2026.1) → 3ª (2026.2)
  (30, '202520807001', 'Caio Henrique Melo',     'caio.melo@aluno.ifsc.edu.br',           'Ativo'),
  (31, '202520807002', 'Lívia Monteiro',         'livia.monteiro@aluno.ifsc.edu.br',      'Ativo'),
  (32, '202520807003', 'Arthur Nascimento',      'arthur.nascimento@aluno.ifsc.edu.br',   'Ativo'),   -- rendimento caiu na 3ª fase
  (33, '202520807004', 'Débora Kaminski',        'debora.kaminski@aluno.ifsc.edu.br',     'Ativo'),
  (34, '202520807005', 'João Victor Prado',      'joao.prado@aluno.ifsc.edu.br',          'Ativo'),
  (35, '202520807006', 'Kauã Ferraz',            'kaua.ferraz@aluno.ifsc.edu.br',         'Ativo'),   -- trancou 2026.1 e voltou em 2026.2

  -- Mecatrônica, ingresso 2026.1: 1ª fase (2026.1) → 2ª (2026.2)
  (36, '202610807001', 'Felipe Santos',          'felipe.santos@aluno.ifsc.edu.br',       'Ativo'),
  (37, '202610807002', 'Beatriz Oliveira',       'beatriz.oliveira@aluno.ifsc.edu.br',    'Ativo'),   -- dependência de Eletrônica Digital em 2026.2
  (38, '202610807003', 'Rodrigo Silva',          'rodrigo.silva@aluno.ifsc.edu.br',       'Ativo'),
  (39, '202610807004', 'Amanda Martins',         'amanda.martins@aluno.ifsc.edu.br',      'Ativo'),   -- trabalha no horário das aulas
  (40, '202610807005', 'Pedro Henrique Dias',    'pedro.dias@aluno.ifsc.edu.br',          'Ativo'),
  (41, '202610807006', 'Matheus Ribeiro',        'matheus.ribeiro@aluno.ifsc.edu.br',     'Ativo'),   -- transferido de Mecatrônica para TDS em 2026.2

  -- Mecatrônica, ingresso 2026.2
  (42, '202620807001', 'Eduardo Pereira',        'eduardo.pereira@aluno.ifsc.edu.br',     'Ativo'),
  (43, '202620807002', 'Sophia Barbosa',         'sophia.barbosa@aluno.ifsc.edu.br',      'Ativo'),
  (44, '202620807003', 'Lara Carvalho',          'lara.carvalho@aluno.ifsc.edu.br',       'Ativo'),
  (45, '202620807004', 'Enzo Gabriel Ramos',     'enzo.ramos@aluno.ifsc.edu.br',          'Ativo'),
  (46, '202620807005', 'Manuela Araujo',         'manuela.araujo@aluno.ifsc.edu.br',      'Ativo'),
  (47, '202620807006', 'Igor Medeiros',          'igor.medeiros@aluno.ifsc.edu.br',       'Ativo'),
  (48, '202620807007', 'Valentina Couto',        'valentina.couto@aluno.ifsc.edu.br',     'Ativo'),
  (49, '202620807008', 'Bernardo Siqueira',      'bernardo.siqueira@aluno.ifsc.edu.br',   'Ativo'),

  -- Administração, ingresso 2025.2: 1ª fase (2025.2) → 2ª (2026.1); a turma concluiu o curso
  (50, '202520808001', 'Priscila Duarte',        'priscila.duarte@aluno.ifsc.edu.br',     'Inativo'),  -- concluiu o curso em 2026.1
  (51, '202520808002', 'Fábio Rezende',          'fabio.rezende@aluno.ifsc.edu.br',       'Inativo'),  -- concluiu o curso em 2026.1
  (52, '202520808003', 'Sabrina Lopes',          'sabrina.lopes@aluno.ifsc.edu.br',       'Ativo'),   -- falta só Administração Financeira para concluir
  (53, '202520808004', 'Marcelo Antunes',        'marcelo.antunes@aluno.ifsc.edu.br',     'Inativo'),  -- concluiu o curso em 2026.1
  (54, '202520808005', 'Elaine Cordeiro',        'elaine.cordeiro@aluno.ifsc.edu.br',     'Inativo'),  -- desistiu do curso em maio/2026

  -- Administração, 1ª fase (2026.2)
  (55, '202620808001', 'Vitor Hugo Souza',       'vitor.souza@aluno.ifsc.edu.br',         'Ativo'),
  (56, '202620808002', 'Alice Ferreira',         'alice.ferreira@aluno.ifsc.edu.br',      'Ativo'),
  (57, '202620808003', 'Leonardo Lopes',         'leonardo.lopes@aluno.ifsc.edu.br',      'Ativo'),
  (58, '202620808004', 'Laura Cardoso',          'laura.cardoso@aluno.ifsc.edu.br',       'Ativo'),   -- ativa, mas ausente desde setembro (busca ativa)
  (59, '202620808005', 'Luan Soares',            'luan.soares@aluno.ifsc.edu.br',         'Ativo'),
  (60, '202620808006', 'Yuri Campos',            'yuri.campos@aluno.ifsc.edu.br',         'Ativo'),
  (61, '202620808007', 'Joana Ribas',            'joana.ribas@aluno.ifsc.edu.br',         'Ativo'),
  (62, '202620808008', 'Ícaro Mendes',           'icaro.mendes@aluno.ifsc.edu.br',        'Ativo'),

  -- Administração, ingresso 2026.1: 1ª fase (2026.1) → 2ª (2026.2)
  (63, '202610808001', 'Mariana Freitas',        'mariana.freitas@aluno.ifsc.edu.br',     'Ativo'),
  (64, '202610808002', 'Bruno Marques',          'bruno.marques@aluno.ifsc.edu.br',       'Ativo'),
  (65, '202610808003', 'Gabriela Fernandes',     'gabriela.fernandes@aluno.ifsc.edu.br',  'Ativo'),
  (66, '202610808004', 'Gustavo Nogueira',       'gustavo.nogueira@aluno.ifsc.edu.br',    'Ativo'),
  (67, '202610808005', 'Rafaela Machado',        'rafaela.machado@aluno.ifsc.edu.br',     'Ativo'),
  (68, '202610808006', 'Tiago Rangel',           'tiago.rangel@aluno.ifsc.edu.br',        'Ativo'),
  (69, '202610808007', 'Viviane Sales',          'viviane.sales@aluno.ifsc.edu.br',       'Ativo'),

  -- Enfermagem, ingresso 2026.1: 1ª fase (2026.1) → 2ª (2026.2)
  (70, '202610809001', 'Heloísa Barros',         'heloisa.barros@aluno.ifsc.edu.br',      'Ativo'),
  (71, '202610809002', 'Samuel Pacheco',         'samuel.pacheco@aluno.ifsc.edu.br',      'Ativo'),
  (72, '202610809003', 'Clara Peixoto',          'clara.peixoto@aluno.ifsc.edu.br',       'Ativo'),
  (73, '202610809004', 'Rogério Vasconcelos',    'rogerio.vasconcelos@aluno.ifsc.edu.br', 'Ativo'),   -- faltas justificadas por tratamento de saúde
  (74, '202610809005', 'Melissa Farias',         'melissa.farias@aluno.ifsc.edu.br',      'Ativo'),
  (75, '202610809006', 'Wesley Tavares',         'wesley.tavares@aluno.ifsc.edu.br',      'Ativo'),   -- risco desde 2026.1

  -- Enfermagem, 1ª fase (2026.2): médias de Biossegurança ainda não lançadas
  (76, '202620809001', 'Daniel Andrade',         'daniel.andrade@aluno.ifsc.edu.br',      'Ativo'),
  (77, '202620809002', 'Luana Nunes',            'luana.nunes@aluno.ifsc.edu.br',         'Ativo'),
  (78, '202620809003', 'Thais Vieira',           'thais.vieira@aluno.ifsc.edu.br',        'Ativo'),
  (79, '202620809004', 'Natalia Pires',          'natalia.pires@aluno.ifsc.edu.br',       'Ativo'),
  (80, '202620809005', 'Jessica Rocha',          'jessica.rocha@aluno.ifsc.edu.br',       'Ativo'),
  (81, '202620809006', 'Patricia Moraes',        'patricia.moraes@aluno.ifsc.edu.br',     'Ativo'),
  (82, '202620809007', 'Raissa Lima',            'raissa.lima@aluno.ifsc.edu.br',         'Ativo'),
  (83, '202620809008', 'Diogo Freitas',          'diogo.freitas@aluno.ifsc.edu.br',       'Ativo'),
  (84, '202620809009', 'Lorena Paiva',           'lorena.paiva@aluno.ifsc.edu.br',        'Ativo'),

  -- Enfermagem, 1ª fase noturno (2026.2): segunda turma da fase, com as notas lançadas
  (85, '202620809010', 'Rosana Figueiredo',      'rosana.figueiredo@aluno.ifsc.edu.br',   'Ativo'),
  (86, '202620809011', 'Edson Barreto',          'edson.barreto@aluno.ifsc.edu.br',       'Ativo'),
  (87, '202620809012', 'Kelly Araújo',           'kelly.araujo@aluno.ifsc.edu.br',        'Ativo'),
  (88, '202620809013', 'Fabiana Rocha',          'fabiana.rocha@aluno.ifsc.edu.br',       'Ativo'),   -- chega atrasada por causa do trabalho
  (89, '202620809014', 'Marcos Vinícius Leal',   'marcos.leal@aluno.ifsc.edu.br',         'Ativo'),
  (90, '202620809015', 'Cristiane Moura',        'cristiane.moura@aluno.ifsc.edu.br',     'Ativo');

INSERT IGNORE INTO matriculas (id, aluno_id, turma_id, status) VALUES
  -- Turma 1 · TDS 1ª Fase (2025.2)
  (1,   7,  1,  'Ativo'),   -- Ana Beatriz Ferreira
  (2,   8,  1,  'Ativo'),   -- João Pedro Silva
  (3,   9,  1,  'Ativo'),   -- Carlos Henrique Souza
  (4,   10, 1,  'Ativo'),   -- Maria Eduarda Oliveira
  (5,   11, 1,  'Ativo'),   -- Lucas Mendes Costa
  (6,   12, 1,  'Ativo'),   -- Fernanda Costa Lima
  (7,   13, 1,  'Ativo'),   -- Rafael Augusto Neves

  -- Turma 13 · TDS 2ª Fase (2025.2)
  (8,   1,  13, 'Ativo'),   -- Otávio Brandão
  (9,   2,  13, 'Ativo'),   -- Yasmin Carvalho
  (10,  3,  13, 'Ativo'),   -- Henrique Bastos
  (11,  4,  13, 'Ativo'),   -- Renata Lacerda
  (12,  5,  13, 'Ativo'),   -- Murilo Teles
  (13,  6,  13, 'Ativo'),   -- Nicole Prates

  -- Turma 15 · MEC 1ª Fase (2025.2)
  (14,  30, 15, 'Ativo'),   -- Caio Henrique Melo
  (15,  31, 15, 'Ativo'),   -- Lívia Monteiro
  (16,  32, 15, 'Ativo'),   -- Arthur Nascimento
  (17,  33, 15, 'Ativo'),   -- Débora Kaminski
  (18,  34, 15, 'Ativo'),   -- João Victor Prado
  (19,  35, 15, 'Ativo'),   -- Kauã Ferraz

  -- Turma 18 · ADM 1ª Fase (2025.2)
  (20,  50, 18, 'Ativo'),   -- Priscila Duarte
  (21,  51, 18, 'Ativo'),   -- Fábio Rezende
  (22,  52, 18, 'Ativo'),   -- Sabrina Lopes
  (23,  53, 18, 'Ativo'),   -- Marcelo Antunes
  (24,  54, 18, 'Ativo'),   -- Elaine Cordeiro

  -- Turma 2 · TDS 1ª Fase (2026.1)
  (25,  13, 2,  'Ativo'),   -- Rafael Augusto Neves
  (26,  14, 2,  'Ativo'),   -- Isabela Rocha Martins
  (27,  15, 2,  'Ativo'),   -- Thiago Alves Pereira
  (28,  16, 2,  'Ativo'),   -- Camila Dias Santos
  (29,  17, 2,  'Ativo'),   -- Gabriel Souza
  (30,  18, 2,  'Ativo'),   -- Larissa Fernandes
  (31,  19, 2,  'Ativo'),   -- Bruna Teixeira
  (32,  20, 2,  'Ativo'),   -- Nathan Guedes
  (33,  21, 2,  'Ativo'),   -- Ester Machado

  -- Turma 3 · TDS 2ª Fase (2026.1)
  (34,  7,  3,  'Ativo'),   -- Ana Beatriz Ferreira
  (35,  8,  3,  'Ativo'),   -- João Pedro Silva
  (36,  9,  3,  'Ativo'),   -- Carlos Henrique Souza
  (37,  10, 3,  'Ativo'),   -- Maria Eduarda Oliveira
  (38,  11, 3,  'Ativo'),   -- Lucas Mendes Costa
  (39,  12, 3,  'Ativo'),   -- Fernanda Costa Lima

  -- Turma 14 · TDS 3ª Fase (2026.1)
  (40,  1,  14, 'Ativo'),   -- Otávio Brandão
  (41,  2,  14, 'Ativo'),   -- Yasmin Carvalho
  (42,  3,  14, 'Ativo'),   -- Henrique Bastos
  (43,  4,  14, 'Ativo'),   -- Renata Lacerda
  (44,  5,  14, 'Ativo'),   -- Murilo Teles
  (45,  6,  14, 'Ativo'),   -- Nicole Prates

  -- Turma 4 · MEC 1ª Fase (2026.1)
  (46,  36, 4,  'Ativo'),   -- Felipe Santos
  (47,  37, 4,  'Ativo'),   -- Beatriz Oliveira
  (48,  38, 4,  'Ativo'),   -- Rodrigo Silva
  (49,  39, 4,  'Ativo'),   -- Amanda Martins
  (50,  40, 4,  'Ativo'),   -- Pedro Henrique Dias
  (51,  41, 4,  'Ativo'),   -- Matheus Ribeiro

  -- Turma 16 · MEC 2ª Fase (2026.1)
  (52,  30, 16, 'Ativo'),   -- Caio Henrique Melo
  (53,  31, 16, 'Ativo'),   -- Lívia Monteiro
  (54,  32, 16, 'Ativo'),   -- Arthur Nascimento
  (55,  33, 16, 'Ativo'),   -- Débora Kaminski
  (56,  34, 16, 'Ativo'),   -- João Victor Prado

  -- Turma 20 · ADM 1ª Fase (2026.1)
  (57,  63, 20, 'Ativo'),   -- Mariana Freitas
  (58,  64, 20, 'Ativo'),   -- Bruno Marques
  (59,  65, 20, 'Ativo'),   -- Gabriela Fernandes
  (60,  66, 20, 'Ativo'),   -- Gustavo Nogueira
  (61,  67, 20, 'Ativo'),   -- Rafaela Machado
  (62,  68, 20, 'Ativo'),   -- Tiago Rangel
  (63,  69, 20, 'Ativo'),   -- Viviane Sales

  -- Turma 19 · ADM 2ª Fase (2026.1)
  (64,  50, 19, 'Ativo'),   -- Priscila Duarte
  (65,  51, 19, 'Ativo'),   -- Fábio Rezende
  (66,  52, 19, 'Ativo'),   -- Sabrina Lopes
  (67,  53, 19, 'Ativo'),   -- Marcelo Antunes
  (68,  54, 19, 'Inativo'),  -- Elaine Cordeiro · desistente

  -- Turma 21 · ENF 1ª Fase (2026.1)
  (69,  70, 21, 'Ativo'),   -- Heloísa Barros
  (70,  71, 21, 'Ativo'),   -- Samuel Pacheco
  (71,  72, 21, 'Ativo'),   -- Clara Peixoto
  (72,  73, 21, 'Ativo'),   -- Rogério Vasconcelos
  (73,  74, 21, 'Ativo'),   -- Melissa Farias
  (74,  75, 21, 'Ativo'),   -- Wesley Tavares

  -- Turma 5 · TDS 1ª Fase (2026.2)
  (75,  22, 5,  'Ativo'),   -- Vinicius Costa
  (76,  23, 5,  'Ativo'),   -- Livia Rocha
  (77,  24, 5,  'Ativo'),   -- Gabriel Souza
  (78,  25, 5,  'Ativo'),   -- Leticia Gomes
  (79,  26, 5,  'Ativo'),   -- Guilherme Castro
  (80,  27, 5,  'Ativo'),   -- Pietra Cardoso
  (81,  28, 5,  'Ativo'),   -- Davi Lucca Amaral
  (82,  29, 5,  'Ativo'),   -- Mirela Santana
  (83,  41, 5,  'Ativo'),   -- Matheus Ribeiro

  -- Turma 6 · TDS 2ª Fase (2026.2)
  (84,  9,  6,  'Ativo'),   -- Carlos Henrique Souza · dependência: só Banco de Dados
  (85,  13, 6,  'Ativo'),   -- Rafael Augusto Neves
  (86,  14, 6,  'Ativo'),   -- Isabela Rocha Martins
  (87,  15, 6,  'Ativo'),   -- Thiago Alves Pereira
  (88,  16, 6,  'Ativo'),   -- Camila Dias Santos
  (89,  17, 6,  'Ativo'),   -- Gabriel Souza
  (90,  18, 6,  'Ativo'),   -- Larissa Fernandes
  (91,  19, 6,  'Inativo'),  -- Bruna Teixeira · trancada
  (92,  20, 6,  'Ativo'),   -- Nathan Guedes
  (93,  21, 6,  'Ativo'),   -- Ester Machado

  -- Turma 7 · TDS 3ª Fase (2026.2)
  (94,  5,  7,  'Ativo'),   -- Murilo Teles · dependência: só Engenharia de Software
  (95,  7,  7,  'Ativo'),   -- Ana Beatriz Ferreira
  (96,  8,  7,  'Ativo'),   -- João Pedro Silva
  (97,  9,  7,  'Ativo'),   -- Carlos Henrique Souza
  (98,  10, 7,  'Ativo'),   -- Maria Eduarda Oliveira
  (99,  11, 7,  'Ativo'),   -- Lucas Mendes Costa
  (100, 12, 7,  'Ativo'),   -- Fernanda Costa Lima

  -- Turma 8 · MEC 1ª Fase (2026.2)
  (101, 37, 8,  'Ativo'),   -- Beatriz Oliveira · dependência: só Eletrônica Digital
  (102, 42, 8,  'Ativo'),   -- Eduardo Pereira
  (103, 43, 8,  'Ativo'),   -- Sophia Barbosa
  (104, 44, 8,  'Ativo'),   -- Lara Carvalho
  (105, 45, 8,  'Ativo'),   -- Enzo Gabriel Ramos
  (106, 46, 8,  'Ativo'),   -- Manuela Araujo
  (107, 47, 8,  'Ativo'),   -- Igor Medeiros
  (108, 48, 8,  'Ativo'),   -- Valentina Couto
  (109, 49, 8,  'Ativo'),   -- Bernardo Siqueira

  -- Turma 9 · MEC 2ª Fase (2026.2)
  (110, 35, 9,  'Ativo'),   -- Kauã Ferraz · voltou do trancamento
  (111, 36, 9,  'Ativo'),   -- Felipe Santos
  (112, 37, 9,  'Ativo'),   -- Beatriz Oliveira
  (113, 38, 9,  'Ativo'),   -- Rodrigo Silva
  (114, 39, 9,  'Ativo'),   -- Amanda Martins
  (115, 40, 9,  'Ativo'),   -- Pedro Henrique Dias
  (116, 41, 9,  'Inativo'),  -- Matheus Ribeiro · transferido antes do início das aulas

  -- Turma 17 · MEC 3ª Fase (2026.2)
  (117, 30, 17, 'Ativo'),   -- Caio Henrique Melo
  (118, 31, 17, 'Ativo'),   -- Lívia Monteiro
  (119, 32, 17, 'Ativo'),   -- Arthur Nascimento
  (120, 33, 17, 'Ativo'),   -- Débora Kaminski
  (121, 34, 17, 'Ativo'),   -- João Victor Prado

  -- Turma 24 · MEC 4ª Fase (2026.2)

  -- Turma 10 · ADM 1ª Fase (2026.2)
  (122, 55, 10, 'Ativo'),   -- Vitor Hugo Souza
  (123, 56, 10, 'Ativo'),   -- Alice Ferreira
  (124, 57, 10, 'Ativo'),   -- Leonardo Lopes
  (125, 58, 10, 'Ativo'),   -- Laura Cardoso
  (126, 59, 10, 'Ativo'),   -- Luan Soares
  (127, 60, 10, 'Ativo'),   -- Yuri Campos
  (128, 61, 10, 'Ativo'),   -- Joana Ribas
  (129, 62, 10, 'Ativo'),   -- Ícaro Mendes

  -- Turma 11 · ADM 2ª Fase (2026.2)
  (130, 52, 11, 'Ativo'),   -- Sabrina Lopes · dependência: só Administração Financeira
  (131, 63, 11, 'Ativo'),   -- Mariana Freitas
  (132, 64, 11, 'Ativo'),   -- Bruno Marques
  (133, 65, 11, 'Ativo'),   -- Gabriela Fernandes
  (134, 66, 11, 'Ativo'),   -- Gustavo Nogueira
  (135, 67, 11, 'Ativo'),   -- Rafaela Machado
  (136, 68, 11, 'Ativo'),   -- Tiago Rangel
  (137, 69, 11, 'Ativo'),   -- Viviane Sales

  -- Turma 12 · ENF 1ª Fase (2026.2)
  (138, 76, 12, 'Ativo'),   -- Daniel Andrade
  (139, 77, 12, 'Ativo'),   -- Luana Nunes
  (140, 78, 12, 'Ativo'),   -- Thais Vieira
  (141, 79, 12, 'Ativo'),   -- Natalia Pires
  (142, 80, 12, 'Ativo'),   -- Jessica Rocha
  (143, 81, 12, 'Ativo'),   -- Patricia Moraes
  (144, 82, 12, 'Ativo'),   -- Raissa Lima
  (145, 83, 12, 'Ativo'),   -- Diogo Freitas
  (146, 84, 12, 'Ativo'),   -- Lorena Paiva

  -- Turma 23 · ENF 1ª Fase - Noturno (2026.2)
  (147, 85, 23, 'Ativo'),   -- Rosana Figueiredo
  (148, 86, 23, 'Ativo'),   -- Edson Barreto
  (149, 87, 23, 'Ativo'),   -- Kelly Araújo
  (150, 88, 23, 'Ativo'),   -- Fabiana Rocha
  (151, 89, 23, 'Ativo'),   -- Marcos Vinícius Leal
  (152, 90, 23, 'Ativo'),   -- Cristiane Moura

  -- Turma 22 · ENF 2ª Fase (2026.2)
  (153, 70, 22, 'Ativo'),   -- Heloísa Barros
  (154, 71, 22, 'Ativo'),   -- Samuel Pacheco
  (155, 72, 22, 'Ativo'),   -- Clara Peixoto
  (156, 73, 22, 'Ativo'),   -- Rogério Vasconcelos
  (157, 74, 22, 'Ativo'),   -- Melissa Farias
  (158, 75, 22, 'Ativo');   -- Wesley Tavares

-- =====================================================================
-- 4. DIÁRIOS, NOTAS E FREQUÊNCIAS
-- Código do diário no padrão da importação. Sem horas lançadas, a tela calcula as faltas pela infrequência.
-- =====================================================================

INSERT IGNORE INTO diarios (id, codigo, disciplina_id, turma_id, professor_id, carga_horaria, aulas_previstas) VALUES
  -- Turma 1 · TDS 1ª Fase (2025.2)
  (1,  'TDS101-2025.2-T1',  1,  1,  2,    '80h', 96),   -- Algoritmos e Programação · Professor Exemplo
  (2,  'TDS102-2025.2-T1',  2,  1,  12,   '40h', 48),   -- Matemática Aplicada à Computação · Rafael Moreira

  -- Turma 13 · TDS 2ª Fase (2025.2)
  (3,  'TDS201-2025.2-T13', 3,  13, 8,    '60h', 72),   -- Banco de Dados · Carlos Silva
  (4,  'TDS202-2025.2-T13', 4,  13, 2,    '80h', 96),   -- Programação Web · Professor Exemplo

  -- Turma 15 · MEC 1ª Fase (2025.2)
  (5,  'MEC101-2025.2-T15', 7,  15, 9,    '60h', 72),   -- Eletrônica Digital · Ana Souza
  (6,  'MEC102-2025.2-T15', 8,  15, 12,   '40h', 48),   -- Matemática Aplicada · Rafael Moreira

  -- Turma 18 · ADM 1ª Fase (2025.2)
  (7,  'ADM101-2025.2-T18', 13, 18, 10,   '60h', 72),   -- Contabilidade Básica · Roberto Santos
  (8,  'ADM102-2025.2-T18', 14, 18, 13,   '40h', 48),   -- Comunicação Empresarial · Beatriz Antunes

  -- Turma 2 · TDS 1ª Fase (2026.1)
  (9,  'TDS101-2026.1-T2',  1,  2,  2,    '80h', 96),   -- Algoritmos e Programação · Professor Exemplo
  (10, 'TDS102-2026.1-T2',  2,  2,  12,   '40h', 48),   -- Matemática Aplicada à Computação · Rafael Moreira

  -- Turma 3 · TDS 2ª Fase (2026.1)
  (11, 'TDS201-2026.1-T3',  3,  3,  8,    '60h', 72),   -- Banco de Dados · Carlos Silva
  (12, 'TDS202-2026.1-T3',  4,  3,  2,    '80h', 96),   -- Programação Web · Professor Exemplo

  -- Turma 14 · TDS 3ª Fase (2026.1)
  (13, 'TDS301-2026.1-T14', 5,  14, 8,    '60h', 72),   -- Engenharia de Software · Carlos Silva
  (14, 'TDS302-2026.1-T14', 6,  14, 3,    '80h', 96),   -- Desenvolvimento Mobile · Coordenador Exemplo

  -- Turma 4 · MEC 1ª Fase (2026.1)
  (15, 'MEC101-2026.1-T4',  7,  4,  9,    '60h', 72),   -- Eletrônica Digital · Ana Souza
  (16, 'MEC102-2026.1-T4',  8,  4,  12,   '40h', 48),   -- Matemática Aplicada · Rafael Moreira

  -- Turma 16 · MEC 2ª Fase (2026.1)
  (17, 'MEC201-2026.1-T16', 9,  16, 5,    '60h', 72),   -- Hidráulica e Pneumática · Marcos Teixeira
  (18, 'MEC202-2026.1-T16', 10, 16, 9,    '80h', 96),   -- Controladores Lógicos Programáveis · Ana Souza

  -- Turma 20 · ADM 1ª Fase (2026.1)
  (19, 'ADM101-2026.1-T20', 13, 20, 10,   '60h', 72),   -- Contabilidade Básica · Roberto Santos
  (20, 'ADM102-2026.1-T20', 14, 20, 21,   '40h', 48),   -- Comunicação Empresarial · Paulo Vidal

  -- Turma 19 · ADM 2ª Fase (2026.1)
  (21, 'ADM201-2026.1-T19', 15, 19, 6,    '60h', 72),   -- Gestão de Pessoas · Patrícia Nunes
  (22, 'ADM202-2026.1-T19', 16, 19, 10,   '60h', 72),   -- Administração Financeira · Roberto Santos

  -- Turma 21 · ENF 1ª Fase (2026.1)
  (23, 'ENF101-2026.1-T21', 17, 21, 11,   '80h', 96),   -- Anatomia e Fisiologia Humana · Juliana Lima
  (24, 'ENF102-2026.1-T21', 18, 21, 20,   '40h', 48),   -- Biossegurança · Simone Batista

  -- Turma 5 · TDS 1ª Fase (2026.2)
  (25, 'TDS101-2026.2-T5',  1,  5,  2,    '80h', 96),   -- Algoritmos e Programação · Professor Exemplo
  (26, 'TDS102-2026.2-T5',  2,  5,  12,   '40h', 48),   -- Matemática Aplicada à Computação · Rafael Moreira

  -- Turma 6 · TDS 2ª Fase (2026.2)
  (27, 'TDS201-2026.2-T6',  3,  6,  8,    '60h', 72),   -- Banco de Dados · Carlos Silva
  (28, 'TDS202-2026.2-T6',  4,  6,  2,    '80h', 96),   -- Programação Web · Professor Exemplo

  -- Turma 7 · TDS 3ª Fase (2026.2)
  (29, 'TDS301-2026.2-T7',  5,  7,  8,    '60h', 72),   -- Engenharia de Software · Carlos Silva
  (30, 'TDS302-2026.2-T7',  6,  7,  3,    '80h', 96),   -- Desenvolvimento Mobile · Coordenador Exemplo

  -- Turma 8 · MEC 1ª Fase (2026.2)
  (31, 'MEC101-2026.2-T8',  7,  8,  9,    '60h', 72),   -- Eletrônica Digital · Ana Souza
  (32, 'MEC102-2026.2-T8',  8,  8,  12,   '40h', 48),   -- Matemática Aplicada · Rafael Moreira

  -- Turma 9 · MEC 2ª Fase (2026.2)
  (33, 'MEC201-2026.2-T9',  9,  9,  5,    '60h', 72),   -- Hidráulica e Pneumática · Marcos Teixeira
  (34, 'MEC202-2026.2-T9',  10, 9,  9,    '80h', 96),   -- Controladores Lógicos Programáveis · Ana Souza

  -- Turma 17 · MEC 3ª Fase (2026.2)
  (35, 'MEC301-2026.2-T17', 11, 17, 19,   '60h', 72),   -- Robótica Industrial · Diego Fontana
  (36, 'MEC302-2026.2-T17', 12, 17, 19,   '80h', 96),   -- Automação Industrial · Diego Fontana

  -- Turma 24 · MEC 4ª Fase (2026.2)

  -- Turma 10 · ADM 1ª Fase (2026.2)
  (37, 'ADM101-2026.2-T10', 13, 10, 10,   '60h', 72),   -- Contabilidade Básica · Roberto Santos
  (38, 'ADM102-2026.2-T10', 14, 10, 13,   '40h', 48),   -- Comunicação Empresarial · Beatriz Antunes

  -- Turma 11 · ADM 2ª Fase (2026.2)
  (39, 'ADM201-2026.2-T11', 15, 11, 6,    '60h', 72),   -- Gestão de Pessoas · Patrícia Nunes
  (40, 'ADM202-2026.2-T11', 16, 11, 10,   '60h', 72),   -- Administração Financeira · Roberto Santos

  -- Turma 12 · ENF 1ª Fase (2026.2)
  (41, 'ENF101-2026.2-T12', 17, 12, 11,   '80h', 96),   -- Anatomia e Fisiologia Humana · Juliana Lima
  (42, 'ENF102-2026.2-T12', 18, 12, NULL, NULL,  NULL),  -- Biossegurança · sem professor (criado pela importação)

  -- Turma 23 · ENF 1ª Fase - Noturno (2026.2)
  (43, 'ENF101-2026.2-T23', 17, 23, 20,   '80h', 96),   -- Anatomia e Fisiologia Humana · Simone Batista
  (44, 'ENF102-2026.2-T23', 18, 23, 20,   '40h', 48),   -- Biossegurança · Simone Batista

  -- Turma 22 · ENF 2ª Fase (2026.2)
  (45, 'ENF201-2026.2-T22', 19, 22, 11,   '60h', 72),   -- Farmacologia Aplicada · Juliana Lima
  (46, 'ENF202-2026.2-T22', 20, 22, 7,    '80h', 96);   -- Fundamentos de Enfermagem · Helena Prado

INSERT IGNORE INTO notas_frequencias (id, matricula_id, diario_id, media, infrequencia, presencas, faltas_justificadas, faltas_nao_justificadas) VALUES
  -- Turma 1 · TDS 1ª Fase (2025.2)
  (1,   1,   1,  9.2,  2,     0,  0,  0),  -- Ana Beatriz Ferreira · ALG
  (2,   1,   2,  8.8,  4,     0,  0,  0),  -- Ana Beatriz Ferreira · MAT
  (3,   2,   1,  7.5,  8,     0,  0,  0),  -- João Pedro Silva · ALG
  (4,   2,   2,  7.0,  6,     0,  0,  0),  -- João Pedro Silva · MAT
  (5,   3,   1,  6.5,  12,    0,  0,  0),  -- Carlos Henrique Souza · ALG
  (6,   3,   2,  6.1,  10,    0,  0,  0),  -- Carlos Henrique Souza · MAT
  (7,   4,   1,  8.0,  6,     0,  0,  0),  -- Maria Eduarda Oliveira · ALG
  (8,   4,   2,  7.6,  5,     0,  0,  0),  -- Maria Eduarda Oliveira · MAT
  (9,   5,   1,  6.2,  18,    0,  0,  0),  -- Lucas Mendes Costa · ALG
  (10,  5,   2,  6.0,  22,    0,  0,  0),  -- Lucas Mendes Costa · MAT
  (11,  6,   1,  5.8,  4,     0,  0,  0),  -- Fernanda Costa Lima · ALG · retificada para 6,0 no conselho 2
  (12,  6,   2,  8.4,  2,     0,  0,  0),  -- Fernanda Costa Lima · MAT
  (13,  7,   1,  3.5,  30,    0,  0,  0),  -- Rafael Augusto Neves · ALG
  (14,  7,   2,  4.8,  26,    0,  0,  0),  -- Rafael Augusto Neves · MAT

  -- Turma 13 · TDS 2ª Fase (2025.2)
  (15,  8,   3,  8.1,  4,     0,  0,  0),  -- Otávio Brandão · BD
  (16,  8,   4,  8.4,  2,     0,  0,  0),  -- Otávio Brandão · PW
  (17,  9,   3,  9.3,  0,     0,  0,  0),  -- Yasmin Carvalho · BD
  (18,  9,   4,  9.0,  2,     0,  0,  0),  -- Yasmin Carvalho · PW
  (19,  10,  3,  6.2,  14,    0,  0,  0),  -- Henrique Bastos · BD
  (20,  10,  4,  6.5,  12,    0,  0,  0),  -- Henrique Bastos · PW
  (21,  11,  3,  7.4,  6,     0,  0,  0),  -- Renata Lacerda · BD
  (22,  11,  4,  7.0,  8,     0,  0,  0),  -- Renata Lacerda · PW
  (23,  12,  3,  6.0,  16,    0,  0,  0),  -- Murilo Teles · BD
  (24,  12,  4,  6.4,  14,    0,  0,  0),  -- Murilo Teles · PW
  (25,  13,  3,  8.6,  2,     0,  0,  0),  -- Nicole Prates · BD
  (26,  13,  4,  8.2,  4,     0,  0,  0),  -- Nicole Prates · PW

  -- Turma 15 · MEC 1ª Fase (2025.2)
  (27,  14,  5,  7.2,  8,     0,  0,  0),  -- Caio Henrique Melo · ELE
  (28,  14,  6,  7.6,  6,     0,  0,  0),  -- Caio Henrique Melo · MAP
  (29,  15,  5,  9.0,  2,     0,  0,  0),  -- Lívia Monteiro · ELE
  (30,  15,  6,  9.3,  0,     0,  0,  0),  -- Lívia Monteiro · MAP
  (31,  16,  5,  6.5,  10,    0,  0,  0),  -- Arthur Nascimento · ELE
  (32,  16,  6,  6.0,  12,    0,  0,  0),  -- Arthur Nascimento · MAP
  (33,  17,  5,  8.0,  4,     0,  0,  0),  -- Débora Kaminski · ELE
  (34,  17,  6,  7.4,  6,     0,  0,  0),  -- Débora Kaminski · MAP
  (35,  18,  5,  7.0,  8,     0,  0,  0),  -- João Victor Prado · ELE
  (36,  18,  6,  6.6,  10,    0,  0,  0),  -- João Victor Prado · MAP
  (37,  19,  5,  6.8,  10,    0,  0,  0),  -- Kauã Ferraz · ELE
  (38,  19,  6,  7.1,  8,     0,  0,  0),  -- Kauã Ferraz · MAP

  -- Turma 18 · ADM 1ª Fase (2025.2)
  (39,  20,  7,  8.2,  4,     0,  0,  0),  -- Priscila Duarte · CONT
  (40,  20,  8,  8.8,  2,     0,  0,  0),  -- Priscila Duarte · COM
  (41,  21,  7,  5.8,  8,     0,  0,  0),  -- Fábio Rezende · CONT · retificada para 6,0 no conselho 15
  (42,  21,  8,  7.4,  6,     0,  0,  0),  -- Fábio Rezende · COM
  (43,  22,  7,  6.4,  12,    0,  0,  0),  -- Sabrina Lopes · CONT
  (44,  22,  8,  7.0,  8,     0,  0,  0),  -- Sabrina Lopes · COM
  (45,  23,  7,  7.8,  4,     0,  0,  0),  -- Marcelo Antunes · CONT
  (46,  23,  8,  8.0,  4,     0,  0,  0),  -- Marcelo Antunes · COM
  (47,  24,  7,  6.9,  10,    0,  0,  0),  -- Elaine Cordeiro · CONT
  (48,  24,  8,  7.3,  8,     0,  0,  0),  -- Elaine Cordeiro · COM

  -- Turma 2 · TDS 1ª Fase (2026.1)
  (49,  25,  9,  6.4,  10,    0,  0,  0),  -- Rafael Augusto Neves · ALG
  (50,  25,  10, 6.0,  12,    0,  0,  0),  -- Rafael Augusto Neves · MAT
  (51,  26,  9,  8.9,  2,     0,  0,  0),  -- Isabela Rocha Martins · ALG
  (52,  26,  10, 9.2,  0,     0,  0,  0),  -- Isabela Rocha Martins · MAT
  (53,  27,  9,  7.8,  6,     0,  0,  0),  -- Thiago Alves Pereira · ALG
  (54,  27,  10, 7.1,  8,     0,  0,  0),  -- Thiago Alves Pereira · MAT
  (55,  28,  9,  6.1,  14,    0,  0,  0),  -- Camila Dias Santos · ALG
  (56,  28,  10, 6.0,  16,    0,  0,  0),  -- Camila Dias Santos · MAT
  (57,  29,  9,  7.0,  8,     0,  0,  0),  -- Gabriel Souza · ALG
  (58,  29,  10, 6.6,  10,    0,  0,  0),  -- Gabriel Souza · MAT
  (59,  30,  9,  8.2,  4,     0,  0,  0),  -- Larissa Fernandes · ALG
  (60,  30,  10, 7.5,  6,     0,  0,  0),  -- Larissa Fernandes · MAT
  (61,  31,  9,  7.2,  8,     0,  0,  0),  -- Bruna Teixeira · ALG
  (62,  31,  10, 6.8,  10,    0,  0,  0),  -- Bruna Teixeira · MAT
  (63,  32,  9,  7.4,  6,     0,  0,  0),  -- Nathan Guedes · ALG
  (64,  32,  10, 7.9,  4,     0,  0,  0),  -- Nathan Guedes · MAT
  (65,  33,  9,  6.3,  12,    0,  0,  0),  -- Ester Machado · ALG
  (66,  33,  10, 5.6,  10,    0,  0,  0),  -- Ester Machado · MAT · retificada para 6,0 no conselho 4

  -- Turma 3 · TDS 2ª Fase (2026.1)
  (67,  34,  11, 9.0,  3,     0,  0,  0),  -- Ana Beatriz Ferreira · BD
  (68,  34,  12, 9.4,  0,     0,  0,  0),  -- Ana Beatriz Ferreira · PW
  (69,  35,  11, 7.2,  10,    0,  0,  0),  -- João Pedro Silva · BD
  (70,  35,  12, 5.5,  12,    0,  0,  0),  -- João Pedro Silva · PW · retificada para 6,0 no conselho 4
  (71,  36,  11, 4.2,  18,    0,  0,  0),  -- Carlos Henrique Souza · BD
  (72,  36,  12, 6.3,  14,    0,  0,  0),  -- Carlos Henrique Souza · PW
  (73,  37,  11, 7.0,  25,    0,  0,  0),  -- Maria Eduarda Oliveira · BD · abono de 6 h no conselho 4
  (74,  37,  12, 7.8,  18,    0,  0,  0),  -- Maria Eduarda Oliveira · PW
  (75,  38,  11, 5.6,  24,    0,  0,  0),  -- Lucas Mendes Costa · BD · retificada para 6,0 no conselho 4
  (76,  38,  12, 6.0,  22,    0,  0,  0),  -- Lucas Mendes Costa · PW
  (77,  39,  11, 8.1,  4,     0,  0,  0),  -- Fernanda Costa Lima · BD
  (78,  39,  12, 8.6,  2,     0,  0,  0),  -- Fernanda Costa Lima · PW

  -- Turma 14 · TDS 3ª Fase (2026.1)
  (79,  40,  13, 8.0,  4,     0,  0,  0),  -- Otávio Brandão · ES
  (80,  40,  14, 8.7,  2,     0,  0,  0),  -- Otávio Brandão · DM
  (81,  41,  13, 9.4,  2,     0,  0,  0),  -- Yasmin Carvalho · ES
  (82,  41,  14, 9.1,  0,     0,  0,  0),  -- Yasmin Carvalho · DM
  (83,  42,  13, 6.4,  10,    0,  0,  0),  -- Henrique Bastos · ES
  (84,  42,  14, 6.0,  14,    0,  0,  0),  -- Henrique Bastos · DM
  (85,  43,  13, 7.6,  6,     0,  0,  0),  -- Renata Lacerda · ES
  (86,  43,  14, 7.2,  8,     0,  0,  0),  -- Renata Lacerda · DM
  (87,  44,  13, 4.5,  20,    0,  0,  0),  -- Murilo Teles · ES
  (88,  44,  14, 6.1,  12,    0,  0,  0),  -- Murilo Teles · DM
  (89,  45,  13, 8.4,  2,     0,  0,  0),  -- Nicole Prates · ES
  (90,  45,  14, 8.9,  4,     0,  0,  0),  -- Nicole Prates · DM

  -- Turma 4 · MEC 1ª Fase (2026.1)
  (91,  46,  15, 7.4,  6,     0,  0,  0),  -- Felipe Santos · ELE
  (92,  46,  16, 7.0,  8,     0,  0,  0),  -- Felipe Santos · MAP
  (93,  47,  15, 4.4,  12,    0,  0,  0),  -- Beatriz Oliveira · ELE
  (94,  47,  16, 6.5,  10,    0,  0,  0),  -- Beatriz Oliveira · MAP
  (95,  48,  15, 8.6,  2,     0,  0,  0),  -- Rodrigo Silva · ELE
  (96,  48,  16, 8.9,  4,     0,  0,  0),  -- Rodrigo Silva · MAP
  (97,  49,  15, 6.8,  16,    0,  0,  0),  -- Amanda Martins · ELE
  (98,  49,  16, 6.4,  18,    0,  0,  0),  -- Amanda Martins · MAP
  (99,  50,  15, 7.9,  4,     0,  0,  0),  -- Pedro Henrique Dias · ELE
  (100, 50,  16, 7.3,  15,    0,  0,  0),  -- Pedro Henrique Dias · MAP · abono de 4 h no conselho 5
  (101, 51,  15, 6.0,  14,    0,  0,  0),  -- Matheus Ribeiro · ELE
  (102, 51,  16, 5.2,  16,    0,  0,  0),  -- Matheus Ribeiro · MAP

  -- Turma 16 · MEC 2ª Fase (2026.1)
  (103, 52,  17, 7.0,  8,     0,  0,  0),  -- Caio Henrique Melo · HID
  (104, 52,  18, 7.4,  6,     0,  0,  0),  -- Caio Henrique Melo · CLP
  (105, 53,  17, 8.8,  2,     0,  0,  0),  -- Lívia Monteiro · HID
  (106, 53,  18, 9.2,  2,     0,  0,  0),  -- Lívia Monteiro · CLP
  (107, 54,  17, 6.1,  14,    0,  0,  0),  -- Arthur Nascimento · HID
  (108, 54,  18, 5.8,  16,    0,  0,  0),  -- Arthur Nascimento · CLP
  (109, 55,  17, 7.9,  4,     0,  0,  0),  -- Débora Kaminski · HID
  (110, 55,  18, 8.2,  4,     0,  0,  0),  -- Débora Kaminski · CLP
  (111, 56,  17, 6.9,  22,    0,  0,  0),  -- João Victor Prado · HID · abono de 6 h no conselho 5
  (112, 56,  18, 7.3,  12,    0,  0,  0),  -- João Victor Prado · CLP

  -- Turma 20 · ADM 1ª Fase (2026.1)
  (113, 57,  19, 9.2,  2,     0,  0,  0),  -- Mariana Freitas · CONT
  (114, 57,  20, 8.9,  0,     0,  0,  0),  -- Mariana Freitas · COM
  (115, 58,  19, 7.0,  8,     0,  0,  0),  -- Bruno Marques · CONT
  (116, 58,  20, 7.6,  6,     0,  0,  0),  -- Bruno Marques · COM · abono de 2 h no conselho 17
  (117, 59,  19, 6.8,  6,     0,  0,  0),  -- Gabriela Fernandes · CONT
  (118, 59,  20, 7.9,  4,     0,  0,  0),  -- Gabriela Fernandes · COM
  (119, 60,  19, 7.5,  6,     0,  0,  0),  -- Gustavo Nogueira · CONT
  (120, 60,  20, 7.2,  8,     0,  0,  0),  -- Gustavo Nogueira · COM
  (121, 61,  19, 5.4,  10,    0,  0,  0),  -- Rafaela Machado · CONT · retificada para 6,0 no conselho 17
  (122, 61,  20, 6.2,  12,    0,  0,  0),  -- Rafaela Machado · COM
  (123, 62,  19, 7.9,  4,     0,  0,  0),  -- Tiago Rangel · CONT
  (124, 62,  20, 8.3,  2,     0,  0,  0),  -- Tiago Rangel · COM
  (125, 63,  19, 6.6,  14,    0,  0,  0),  -- Viviane Sales · CONT
  (126, 63,  20, 6.9,  12,    0,  0,  0),  -- Viviane Sales · COM

  -- Turma 19 · ADM 2ª Fase (2026.1)
  (127, 64,  21, 8.5,  2,     0,  0,  0),  -- Priscila Duarte · RH
  (128, 64,  22, 7.9,  4,     0,  0,  0),  -- Priscila Duarte · FIN
  (129, 65,  21, 7.2,  6,     0,  0,  0),  -- Fábio Rezende · RH
  (130, 65,  22, 6.8,  8,     0,  0,  0),  -- Fábio Rezende · FIN
  (131, 66,  21, 6.6,  10,    0,  0,  0),  -- Sabrina Lopes · RH
  (132, 66,  22, 4.1,  18,    0,  0,  0),  -- Sabrina Lopes · FIN
  (133, 67,  21, 8.1,  4,     0,  0,  0),  -- Marcelo Antunes · RH
  (134, 67,  22, 7.6,  6,     0,  0,  0),  -- Marcelo Antunes · FIN
  (135, 68,  21, NULL, 64,    0,  0,  0),  -- Elaine Cordeiro · RH · média não lançada
  (136, 68,  22, NULL, 70,    0,  0,  0),  -- Elaine Cordeiro · FIN · média não lançada

  -- Turma 21 · ENF 1ª Fase (2026.1)
  (137, 69,  23, 8.3,  2,     0,  0,  0),  -- Heloísa Barros · ANA
  (138, 69,  24, 8.8,  0,     0,  0,  0),  -- Heloísa Barros · BIO
  (139, 70,  23, 6.1,  12,    0,  0,  0),  -- Samuel Pacheco · ANA
  (140, 70,  24, 7.0,  8,     0,  0,  0),  -- Samuel Pacheco · BIO
  (141, 71,  23, 9.0,  0,     0,  0,  0),  -- Clara Peixoto · ANA
  (142, 71,  24, 9.5,  2,     0,  0,  0),  -- Clara Peixoto · BIO
  (143, 72,  23, 7.2,  6,     0,  0,  0),  -- Rogério Vasconcelos · ANA · abono de 4 h no conselho 19
  (144, 72,  24, 7.8,  4,     0,  0,  0),  -- Rogério Vasconcelos · BIO
  (145, 73,  23, 7.6,  4,     0,  0,  0),  -- Melissa Farias · ANA
  (146, 73,  24, 8.1,  2,     0,  0,  0),  -- Melissa Farias · BIO
  (147, 74,  23, 5.0,  20,    0,  0,  0),  -- Wesley Tavares · ANA · retificada para 6,0 no conselho 19
  (148, 74,  24, 6.2,  16,    0,  0,  0),  -- Wesley Tavares · BIO

  -- Turma 5 · TDS 1ª Fase (2026.2)
  (149, 75,  25, 8.5,  4,     0,  0,  0),  -- Vinicius Costa · ALG
  (150, 75,  26, 7.9,  6,     0,  0,  0),  -- Vinicius Costa · MAT
  (151, 76,  25, 9.3,  0,     0,  0,  0),  -- Livia Rocha · ALG
  (152, 76,  26, 9.0,  2,     0,  0,  0),  -- Livia Rocha · MAT
  (153, 77,  25, 6.8,  10,    0,  0,  0),  -- Gabriel Souza · ALG
  (154, 77,  26, 6.2,  12,    0,  0,  0),  -- Gabriel Souza · MAT
  (155, 78,  25, 6.6,  8,     0,  0,  0),  -- Leticia Gomes · ALG
  (156, 78,  26, 4.6,  10,    0,  0,  0),  -- Leticia Gomes · MAT
  (157, 79,  25, 7.6,  6,     0,  0,  0),  -- Guilherme Castro · ALG
  (158, 79,  26, 7.2,  4,     0,  0,  0),  -- Guilherme Castro · MAT
  (159, 80,  25, 8.0,  4,     0,  0,  0),  -- Pietra Cardoso · ALG
  (160, 80,  26, 7.4,  6,     0,  0,  0),  -- Pietra Cardoso · MAT
  (161, 81,  25, 5.2,  16,    0,  0,  0),  -- Davi Lucca Amaral · ALG
  (162, 81,  26, 5.8,  14,    0,  0,  0),  -- Davi Lucca Amaral · MAT
  (163, 82,  25, 7.3,  8,     0,  0,  0),  -- Mirela Santana · ALG
  (164, 82,  26, 8.1,  4,     0,  0,  0),  -- Mirela Santana · MAT
  (165, 83,  25, 7.0,  9,     0,  0,  0),  -- Matheus Ribeiro · ALG
  (166, 83,  26, 6.4,  11,    0,  0,  0),  -- Matheus Ribeiro · MAT

  -- Turma 6 · TDS 2ª Fase (2026.2)
  (167, 84,  27, 7.1,  8,     0,  0,  0),  -- Carlos Henrique Souza · BD
  (168, 85,  27, 6.6,  9,     0,  0,  0),  -- Rafael Augusto Neves · BD
  (169, 85,  28, 7.0,  8,     0,  0,  0),  -- Rafael Augusto Neves · PW
  (170, 86,  27, 9.0,  2,     0,  0,  0),  -- Isabela Rocha Martins · BD
  (171, 86,  28, 8.7,  4,     0,  0,  0),  -- Isabela Rocha Martins · PW
  (172, 87,  27, 7.5,  6,     0,  0,  0),  -- Thiago Alves Pereira · BD
  (173, 87,  28, 8.0,  4,     0,  0,  0),  -- Thiago Alves Pereira · PW
  (174, 88,  27, 3.2,  26,    0,  0,  0),  -- Camila Dias Santos · BD
  (175, 88,  28, 4.0,  22,    0,  0,  0),  -- Camila Dias Santos · PW
  (176, 89,  27, 6.9,  8,     0,  0,  0),  -- Gabriel Souza · BD
  (177, 89,  28, 7.3,  6,     0,  0,  0),  -- Gabriel Souza · PW
  (178, 90,  27, 6.5,  10,    0,  0,  0),  -- Larissa Fernandes · BD
  (179, 90,  28, 5.8,  12,    0,  0,  0),  -- Larissa Fernandes · PW
  (180, 91,  27, NULL, 45,    0,  0,  0),  -- Bruna Teixeira · BD · média não lançada
  (181, 91,  28, 2.5,  48,    0,  0,  0),  -- Bruna Teixeira · PW
  (182, 92,  27, 7.7,  6,     0,  0,  0),  -- Nathan Guedes · BD
  (183, 92,  28, 8.2,  2,     0,  0,  0),  -- Nathan Guedes · PW
  (184, 93,  27, 6.1,  12,    0,  0,  0),  -- Ester Machado · BD
  (185, 93,  28, 6.6,  10,    0,  0,  0),  -- Ester Machado · PW

  -- Turma 7 · TDS 3ª Fase (2026.2)
  (186, 94,  29, 6.8,  10,    0,  0,  0),  -- Murilo Teles · ES
  (187, 95,  29, 9.1,  2,     0,  0,  0),  -- Ana Beatriz Ferreira · ES
  (188, 95,  30, 9.5,  3,     0,  0,  0),  -- Ana Beatriz Ferreira · DM
  (189, 96,  29, 7.4,  8,     0,  0,  0),  -- João Pedro Silva · ES
  (190, 96,  30, 6.8,  10,    0,  0,  0),  -- João Pedro Silva · DM
  (191, 97,  29, 6.4,  12,    0,  0,  0),  -- Carlos Henrique Souza · ES
  (192, 97,  30, 5.6,  16,    0,  0,  0),  -- Carlos Henrique Souza · DM
  (193, 98,  29, 8.2,  6,     0,  0,  0),  -- Maria Eduarda Oliveira · ES
  (194, 98,  30, 7.9,  4,     0,  0,  0),  -- Maria Eduarda Oliveira · DM
  (195, 99,  29, 6.1,  16.67, 50, 3,  7),  -- Lucas Mendes Costa · ES
  (196, 99,  30, 5.9,  19,    0,  0,  0),  -- Lucas Mendes Costa · DM
  (197, 100, 29, 8.8,  2,     0,  0,  0),  -- Fernanda Costa Lima · ES
  (198, 100, 30, 9.0,  0,     0,  0,  0),  -- Fernanda Costa Lima · DM

  -- Turma 8 · MEC 1ª Fase (2026.2)
  (199, 101, 31, 5.1,  14,    0,  0,  0),  -- Beatriz Oliveira · ELE
  (200, 102, 31, 7.7,  6,     0,  0,  0),  -- Eduardo Pereira · ELE
  (201, 102, 32, 8.1,  4,     0,  0,  0),  -- Eduardo Pereira · MAP
  (202, 103, 31, 8.9,  2,     0,  0,  0),  -- Sophia Barbosa · ELE
  (203, 103, 32, 9.4,  0,     0,  0,  0),  -- Sophia Barbosa · MAP
  (204, 104, 31, 6.3,  12,    0,  0,  0),  -- Lara Carvalho · ELE
  (205, 104, 32, 5.4,  14,    0,  0,  0),  -- Lara Carvalho · MAP
  (206, 105, 31, 5.6,  16,    0,  0,  0),  -- Enzo Gabriel Ramos · ELE
  (207, 105, 32, 6.1,  13,    0,  0,  0),  -- Enzo Gabriel Ramos · MAP
  (208, 106, 31, 7.2,  8,     0,  0,  0),  -- Manuela Araujo · ELE
  (209, 106, 32, 6.9,  10,    0,  0,  0),  -- Manuela Araujo · MAP
  (210, 107, 31, 6.9,  8,     0,  0,  0),  -- Igor Medeiros · ELE
  (211, 107, 32, 7.4,  6,     0,  0,  0),  -- Igor Medeiros · MAP
  (212, 108, 31, 8.2,  4,     0,  0,  0),  -- Valentina Couto · ELE
  (213, 108, 32, 8.6,  2,     0,  0,  0),  -- Valentina Couto · MAP
  (214, 109, 31, 4.9,  18,    0,  0,  0),  -- Bernardo Siqueira · ELE
  (215, 109, 32, 5.5,  16,    0,  0,  0),  -- Bernardo Siqueira · MAP

  -- Turma 9 · MEC 2ª Fase (2026.2)
  (216, 110, 33, 6.4,  12,    0,  0,  0),  -- Kauã Ferraz · HID
  (217, 110, 34, 6.0,  14,    0,  0,  0),  -- Kauã Ferraz · CLP
  (218, 111, 33, 7.8,  4,     0,  0,  0),  -- Felipe Santos · HID
  (219, 111, 34, 7.1,  6,     0,  0,  0),  -- Felipe Santos · CLP
  (220, 112, 33, 6.9,  8,     0,  0,  0),  -- Beatriz Oliveira · HID
  (221, 112, 34, 6.0,  10,    0,  0,  0),  -- Beatriz Oliveira · CLP
  (222, 113, 33, 9.0,  2,     0,  0,  0),  -- Rodrigo Silva · HID
  (223, 113, 34, 8.4,  4,     0,  0,  0),  -- Rodrigo Silva · CLP
  (224, 114, 33, 5.9,  24,    0,  0,  0),  -- Amanda Martins · HID
  (225, 114, 34, 6.2,  21,    0,  0,  0),  -- Amanda Martins · CLP
  (226, 115, 33, 8.1,  4,     0,  0,  0),  -- Pedro Henrique Dias · HID
  (227, 115, 34, 7.6,  6,     0,  0,  0),  -- Pedro Henrique Dias · CLP

  -- Turma 17 · MEC 3ª Fase (2026.2)
  (228, 117, 35, 7.8,  6,     0,  0,  0),  -- Caio Henrique Melo · ROB
  (229, 117, 36, 7.5,  4,     0,  0,  0),  -- Caio Henrique Melo · AUT
  (230, 118, 35, 9.1,  0,     0,  0,  0),  -- Lívia Monteiro · ROB
  (231, 118, 36, 9.4,  2,     0,  0,  0),  -- Lívia Monteiro · AUT
  (232, 119, 35, 4.8,  18,    0,  0,  0),  -- Arthur Nascimento · ROB
  (233, 119, 36, 5.3,  20,    0,  0,  0),  -- Arthur Nascimento · AUT
  (234, 120, 35, 8.4,  2,     0,  0,  0),  -- Débora Kaminski · ROB
  (235, 120, 36, 8.0,  6,     0,  0,  0),  -- Débora Kaminski · AUT
  (236, 121, 35, 7.1,  8,     0,  0,  0),  -- João Victor Prado · ROB
  (237, 121, 36, 6.8,  10,    0,  0,  0),  -- João Victor Prado · AUT

  -- Turma 24 · MEC 4ª Fase (2026.2)

  -- Turma 10 · ADM 1ª Fase (2026.2)
  (238, 122, 37, 7.5,  6,     0,  0,  0),  -- Vitor Hugo Souza · CONT
  (239, 122, 38, 8.0,  4,     0,  0,  0),  -- Vitor Hugo Souza · COM
  (240, 123, 37, 8.8,  2,     0,  0,  0),  -- Alice Ferreira · CONT
  (241, 123, 38, 9.1,  2,     0,  0,  0),  -- Alice Ferreira · COM
  (242, 124, 37, 6.4,  12,    0,  0,  0),  -- Leonardo Lopes · CONT
  (243, 124, 38, 7.0,  8,     0,  0,  0),  -- Leonardo Lopes · COM
  (244, 125, 37, 2.8,  58,    0,  0,  0),  -- Laura Cardoso · CONT
  (245, 125, 38, 3.5,  52,    0,  0,  0),  -- Laura Cardoso · COM
  (246, 126, 37, 5.9,  10,    0,  0,  0),  -- Luan Soares · CONT
  (247, 126, 38, 6.8,  8,     0,  0,  0),  -- Luan Soares · COM
  (248, 127, 37, 7.1,  6,     0,  0,  0),  -- Yuri Campos · CONT
  (249, 127, 38, 7.6,  4,     0,  0,  0),  -- Yuri Campos · COM
  (250, 128, 37, 8.4,  2,     0,  0,  0),  -- Joana Ribas · CONT
  (251, 128, 38, 8.9,  2,     0,  0,  0),  -- Joana Ribas · COM
  (252, 129, 37, 6.0,  14,    0,  0,  0),  -- Ícaro Mendes · CONT
  (253, 129, 38, 6.5,  12,    0,  0,  0),  -- Ícaro Mendes · COM

  -- Turma 11 · ADM 2ª Fase (2026.2)
  (254, 130, 40, 6.3,  10,    0,  0,  0),  -- Sabrina Lopes · FIN
  (255, 131, 39, 9.0,  2,     0,  0,  0),  -- Mariana Freitas · RH
  (256, 131, 40, 8.6,  4,     0,  0,  0),  -- Mariana Freitas · FIN
  (257, 132, 39, 7.2,  8,     0,  0,  0),  -- Bruno Marques · RH
  (258, 132, 40, 6.9,  10,    0,  0,  0),  -- Bruno Marques · FIN
  (259, 133, 39, 7.4,  6,     0,  0,  0),  -- Gabriela Fernandes · RH
  (260, 133, 40, 5.7,  8,     0,  0,  0),  -- Gabriela Fernandes · FIN · retificada para 6,0 no conselho 10
  (261, 134, 39, 7.8,  30,    42, 4,  14),  -- Gustavo Nogueira · RH · abono de 8 h no conselho 10
  (262, 134, 40, 7.1,  10,    0,  0,  0),  -- Gustavo Nogueira · FIN
  (263, 135, 39, 4.6,  12,    0,  0,  0),  -- Rafaela Machado · RH
  (264, 135, 40, 5.2,  14,    0,  0,  0),  -- Rafaela Machado · FIN
  (265, 136, 39, 7.6,  4,     0,  0,  0),  -- Tiago Rangel · RH
  (266, 136, 40, 7.0,  8,     0,  0,  0),  -- Tiago Rangel · FIN
  (267, 137, 39, 6.0,  18,    0,  0,  0),  -- Viviane Sales · RH
  (268, 137, 40, 5.8,  20,    0,  0,  0),  -- Viviane Sales · FIN

  -- Turma 12 · ENF 1ª Fase (2026.2)
  (269, 138, 41, 7.9,  4,     0,  0,  0),  -- Daniel Andrade · ANA
  (270, 138, 42, NULL, 2,     0,  0,  0),  -- Daniel Andrade · BIO · média não lançada
  (271, 139, 41, 8.4,  2,     0,  0,  0),  -- Luana Nunes · ANA
  (272, 139, 42, NULL, 0,     0,  0,  0),  -- Luana Nunes · BIO · média não lançada
  (273, 140, 41, 5.5,  10,    0,  0,  0),  -- Thais Vieira · ANA
  (274, 140, 42, NULL, 8,     0,  0,  0),  -- Thais Vieira · BIO · média não lançada
  (275, 141, 41, 6.9,  18,    0,  0,  0),  -- Natalia Pires · ANA
  (276, 141, 42, NULL, 22,    0,  0,  0),  -- Natalia Pires · BIO · média não lançada
  (277, 142, 41, 9.1,  0,     0,  0,  0),  -- Jessica Rocha · ANA
  (278, 142, 42, NULL, 2,     0,  0,  0),  -- Jessica Rocha · BIO · média não lançada
  (279, 143, 41, 6.2,  6,     0,  0,  0),  -- Patricia Moraes · ANA
  (280, 143, 42, NULL, 4,     0,  0,  0),  -- Patricia Moraes · BIO · média não lançada
  (281, 144, 41, 7.4,  6,     0,  0,  0),  -- Raissa Lima · ANA
  (282, 144, 42, NULL, 4,     0,  0,  0),  -- Raissa Lima · BIO · média não lançada
  (283, 145, 41, 6.6,  10,    0,  0,  0),  -- Diogo Freitas · ANA
  (284, 145, 42, NULL, 12,    0,  0,  0),  -- Diogo Freitas · BIO · média não lançada
  (285, 146, 41, 8.0,  2,     0,  0,  0),  -- Lorena Paiva · ANA
  (286, 146, 42, NULL, 0,     0,  0,  0),  -- Lorena Paiva · BIO · média não lançada

  -- Turma 23 · ENF 1ª Fase - Noturno (2026.2)
  (287, 147, 43, 7.8,  6,     0,  0,  0),  -- Rosana Figueiredo · ANA
  (288, 147, 44, 8.2,  4,     0,  0,  0),  -- Rosana Figueiredo · BIO
  (289, 148, 43, 6.4,  12,    0,  0,  0),  -- Edson Barreto · ANA
  (290, 148, 44, 6.9,  10,    0,  0,  0),  -- Edson Barreto · BIO
  (291, 149, 43, 8.9,  2,     0,  0,  0),  -- Kelly Araújo · ANA
  (292, 149, 44, 9.0,  0,     0,  0,  0),  -- Kelly Araújo · BIO
  (293, 150, 43, 5.1,  22,    0,  0,  0),  -- Fabiana Rocha · ANA
  (294, 150, 44, 5.6,  18,    0,  0,  0),  -- Fabiana Rocha · BIO
  (295, 151, 43, 7.0,  8,     0,  0,  0),  -- Marcos Vinícius Leal · ANA
  (296, 151, 44, 7.5,  6,     0,  0,  0),  -- Marcos Vinícius Leal · BIO
  (297, 152, 43, 6.8,  10,    0,  0,  0),  -- Cristiane Moura · ANA
  (298, 152, 44, 7.1,  8,     0,  0,  0),  -- Cristiane Moura · BIO

  -- Turma 22 · ENF 2ª Fase (2026.2)
  (299, 153, 45, 8.0,  4,     0,  0,  0),  -- Heloísa Barros · FAR
  (300, 153, 46, 8.6,  2,     0,  0,  0),  -- Heloísa Barros · FUND
  (301, 154, 45, 5.2,  14,    0,  0,  0),  -- Samuel Pacheco · FAR
  (302, 154, 46, 6.0,  16,    0,  0,  0),  -- Samuel Pacheco · FUND
  (303, 155, 45, 9.2,  2,     0,  0,  0),  -- Clara Peixoto · FAR
  (304, 155, 46, 9.4,  0,     0,  0,  0),  -- Clara Peixoto · FUND
  (305, 156, 45, 7.4,  6,     0,  0,  0),  -- Rogério Vasconcelos · FAR
  (306, 156, 46, 7.0,  17.5,  66, 10, 4),  -- Rogério Vasconcelos · FUND
  (307, 157, 45, 6.9,  10,    0,  0,  0),  -- Melissa Farias · FAR
  (308, 157, 46, 7.3,  8,     0,  0,  0),  -- Melissa Farias · FUND
  (309, 158, 45, 4.4,  24,    0,  0,  0),  -- Wesley Tavares · FAR
  (310, 158, 46, 5.1,  22,    0,  0,  0);  -- Wesley Tavares · FUND

-- =====================================================================
-- 5. CONSELHOS DE CLASSE
-- tipo: 1 = Intermediário, 2 = Final. presente: intermediário e final (NULL = ainda não registrada).
-- =====================================================================

INSERT IGNORE INTO conselhos_lista (id, nome, tipo, status, conselho_origem_id, data_criacao, data_realizacao) VALUES
  -- Histórico 2025.2: encerrados (ata disponível)
  (1,  'Conselho Intermediário — TDS 2025.2',                 1, 'encerrado',    NULL, '2025-10-08 13:30:00', NULL),
  (2,  'Conselho Final — TDS 2025.2',                         2, 'encerrado',    1,    '2025-10-20 10:00:00', '2025-12-12 09:00:00'),
  (12, 'Conselho Intermediário — Mecatrônica 2025.2',         1, 'encerrado',    NULL, '2025-10-15 14:00:00', NULL),
  (13, 'Conselho Final — Mecatrônica 2025.2',                 2, 'encerrado',    12,   '2025-10-27 09:00:00', '2025-12-15 14:00:00'),
  (14, 'Conselho Intermediário — Administração 2025.2',       1, 'encerrado',    NULL, '2025-10-09 15:00:00', NULL),
  (15, 'Conselho Final — Administração 2025.2',               2, 'encerrado',    14,   '2025-10-21 10:00:00', '2025-12-11 15:00:00'),

  -- Histórico 2026.1: encerrados (ata disponível)
  (3,  'Conselho Intermediário — TDS 2026.1',                 1, 'encerrado',    NULL, '2026-04-15 13:30:00', NULL),
  (4,  'Conselho Final — TDS 2026.1',                         2, 'encerrado',    3,    '2026-05-04 09:00:00', '2026-07-08 09:00:00'),
  (5,  'Conselho Final — Mecatrônica 2026.1',                 2, 'encerrado',    NULL, '2026-06-20 11:00:00', '2026-07-10 14:00:00'),  -- final sem intermediário de origem
  (16, 'Conselho Intermediário — Administração 2026.1',       1, 'encerrado',    NULL, '2026-04-22 15:00:00', NULL),
  (17, 'Conselho Final — Administração 2026.1',               2, 'encerrado',    16,   '2026-05-06 10:00:00', '2026-07-09 15:00:00'),
  (18, 'Conselho Intermediário — Enfermagem 2026.1',          1, 'encerrado',    NULL, '2026-04-28 14:00:00', NULL),
  (19, 'Conselho Final — Enfermagem 2026.1',                  2, 'encerrado',    18,   '2026-05-12 09:00:00', '2026-07-13 10:00:00'),

  -- Período ativo (2026.2)
  (6,  'Conselho Intermediário — TDS 2026.2',                 1, 'em_andamento', NULL, '2026-11-25 13:30:00', NULL),                  -- em andamento, com rascunho salvo
  (7,  'Conselho Intermediário — Mecatrônica 2026.2',         1, 'encerrado',    NULL, '2026-10-20 14:00:00', NULL),
  (8,  'Conselho Final — Mecatrônica 2026.2',                 2, 'agendado',     7,    '2026-10-28 10:15:00', '2026-12-10 14:00:00'),  -- a iniciar
  (22, 'Conselho Intermediário — Mecatrônica 3ª Fase 2026.2', 1, 'em_andamento', NULL, '2026-11-27 13:30:00', NULL),                  -- em andamento, com demanda e registros
  (9,  'Conselho Intermediário — Administração 2026.2',       1, 'encerrado',    NULL, '2026-10-14 15:00:00', NULL),
  (10, 'Conselho Final — Administração 2026.2',               2, 'em_andamento', 9,    '2026-10-22 09:30:00', '2026-12-02 14:00:00'),  -- iniciado, com dados parciais
  (11, 'Conselho Intermediário — Enfermagem Diurno 2026.2',   1, 'em_andamento', NULL, '2026-12-02 16:40:00', NULL),                  -- recém-criado, nada preenchido
  (20, 'Conselho Intermediário — Enfermagem Noturno 2026.2',  1, 'encerrado',    NULL, '2026-10-29 19:00:00', NULL),
  (21, 'Conselho Final — Enfermagem Noturno 2026.2',          2, 'agendado',     20,   '2026-11-05 10:00:00', '2026-12-01 19:00:00');  -- agendado para 01/12 e ainda não iniciado (atrasado)

INSERT IGNORE INTO conselhos_turmas (conselho_id, turma_id) VALUES
  (1,  1),  -- TDS 1ª Fase (2025.2)
  (1,  13),  -- TDS 2ª Fase (2025.2)
  (2,  1),  -- TDS 1ª Fase (2025.2)
  (2,  13),  -- TDS 2ª Fase (2025.2)
  (12, 15),  -- MEC 1ª Fase (2025.2)
  (13, 15),  -- MEC 1ª Fase (2025.2)
  (14, 18),  -- ADM 1ª Fase (2025.2)
  (15, 18),  -- ADM 1ª Fase (2025.2)
  (3,  2),  -- TDS 1ª Fase (2026.1)
  (3,  3),  -- TDS 2ª Fase (2026.1)
  (3,  14),  -- TDS 3ª Fase (2026.1)
  (4,  2),  -- TDS 1ª Fase (2026.1)
  (4,  3),  -- TDS 2ª Fase (2026.1)
  (4,  14),  -- TDS 3ª Fase (2026.1)
  (5,  4),  -- MEC 1ª Fase (2026.1)
  (5,  16),  -- MEC 2ª Fase (2026.1)
  (16, 19),  -- ADM 2ª Fase (2026.1)
  (16, 20),  -- ADM 1ª Fase (2026.1)
  (17, 19),  -- ADM 2ª Fase (2026.1)
  (17, 20),  -- ADM 1ª Fase (2026.1)
  (18, 21),  -- ENF 1ª Fase (2026.1)
  (19, 21),  -- ENF 1ª Fase (2026.1)
  (6,  5),  -- TDS 1ª Fase (2026.2)
  (6,  6),  -- TDS 2ª Fase (2026.2)
  (6,  7),  -- TDS 3ª Fase (2026.2)
  (7,  8),  -- MEC 1ª Fase (2026.2)
  (7,  9),  -- MEC 2ª Fase (2026.2)
  (8,  8),  -- MEC 1ª Fase (2026.2)
  (8,  9),  -- MEC 2ª Fase (2026.2)
  (22, 17),  -- MEC 3ª Fase (2026.2)
  (9,  10),  -- ADM 1ª Fase (2026.2)
  (9,  11),  -- ADM 2ª Fase (2026.2)
  (10, 10),  -- ADM 1ª Fase (2026.2)
  (10, 11),  -- ADM 2ª Fase (2026.2)
  (11, 12),  -- ENF 1ª Fase (2026.2)
  (11, 22),  -- ENF 2ª Fase (2026.2)
  (20, 23),  -- ENF 1ª Fase - Noturno (2026.2)
  (21, 23);  -- ENF 1ª Fase - Noturno (2026.2)

INSERT IGNORE INTO conselhos_servidores (conselho_id, usuario_id, presente) VALUES
  (1,  3,  TRUE),  -- Coordenador Exemplo
  (1,  2,  TRUE),  -- Professor Exemplo
  (1,  8,  TRUE),  -- Carlos Silva
  (1,  12, TRUE),  -- Rafael Moreira
  (1,  4,  TRUE),  -- Equipe Pedagógica
  (1,  14, FALSE),  -- Mariana Costa
  (2,  3,  TRUE),  -- Coordenador Exemplo
  (2,  2,  TRUE),  -- Professor Exemplo
  (2,  8,  TRUE),  -- Carlos Silva
  (2,  12, TRUE),  -- Rafael Moreira
  (2,  4,  TRUE),  -- Equipe Pedagógica
  (2,  14, FALSE),  -- Mariana Costa
  (12, 5,  TRUE),  -- Marcos Teixeira
  (12, 9,  TRUE),  -- Ana Souza
  (12, 12, FALSE),  -- Rafael Moreira
  (12, 14, TRUE),  -- Mariana Costa
  (13, 5,  TRUE),  -- Marcos Teixeira
  (13, 9,  TRUE),  -- Ana Souza
  (13, 12, FALSE),  -- Rafael Moreira
  (13, 14, TRUE),  -- Mariana Costa
  (14, 6,  TRUE),  -- Patrícia Nunes
  (14, 10, TRUE),  -- Roberto Santos
  (14, 13, TRUE),  -- Beatriz Antunes
  (14, 16, TRUE),  -- Lucas Martins
  (15, 6,  TRUE),  -- Patrícia Nunes
  (15, 10, TRUE),  -- Roberto Santos
  (15, 13, TRUE),  -- Beatriz Antunes
  (15, 16, TRUE),  -- Lucas Martins
  (3,  3,  TRUE),  -- Coordenador Exemplo
  (3,  2,  TRUE),  -- Professor Exemplo
  (3,  8,  TRUE),  -- Carlos Silva
  (3,  12, TRUE),  -- Rafael Moreira
  (3,  4,  TRUE),  -- Equipe Pedagógica
  (3,  14, TRUE),  -- Mariana Costa
  (3,  16, FALSE),  -- Lucas Martins
  (4,  3,  TRUE),  -- Coordenador Exemplo
  (4,  2,  TRUE),  -- Professor Exemplo
  (4,  8,  TRUE),  -- Carlos Silva
  (4,  12, FALSE),  -- Rafael Moreira
  (4,  4,  TRUE),  -- Equipe Pedagógica
  (4,  14, TRUE),  -- Mariana Costa
  (4,  16, TRUE),  -- Lucas Martins
  (5,  5,  TRUE),  -- Marcos Teixeira
  (5,  9,  TRUE),  -- Ana Souza
  (5,  12, TRUE),  -- Rafael Moreira
  (5,  14, TRUE),  -- Mariana Costa
  (16, 6,  TRUE),  -- Patrícia Nunes
  (16, 10, TRUE),  -- Roberto Santos
  (16, 13, TRUE),  -- Beatriz Antunes
  (16, 21, TRUE),  -- Paulo Vidal
  (16, 4,  TRUE),  -- Equipe Pedagógica
  (16, 16, FALSE),  -- Lucas Martins
  (17, 6,  TRUE),  -- Patrícia Nunes
  (17, 10, TRUE),  -- Roberto Santos
  (17, 13, FALSE),  -- Beatriz Antunes
  (17, 21, TRUE),  -- Paulo Vidal
  (17, 4,  TRUE),  -- Equipe Pedagógica
  (17, 16, TRUE),  -- Lucas Martins
  (18, 7,  TRUE),  -- Helena Prado
  (18, 11, TRUE),  -- Juliana Lima
  (18, 20, TRUE),  -- Simone Batista
  (18, 14, TRUE),  -- Mariana Costa
  (18, 22, FALSE),  -- Tatiane Moura
  (19, 7,  TRUE),  -- Helena Prado
  (19, 11, TRUE),  -- Juliana Lima
  (19, 20, TRUE),  -- Simone Batista
  (19, 14, TRUE),  -- Mariana Costa
  (19, 22, TRUE),  -- Tatiane Moura
  (6,  3,  TRUE),  -- Coordenador Exemplo
  (6,  2,  TRUE),  -- Professor Exemplo
  (6,  8,  TRUE),  -- Carlos Silva
  (6,  12, NULL),  -- Rafael Moreira
  (6,  4,  TRUE),  -- Equipe Pedagógica
  (6,  14, NULL),  -- Mariana Costa
  (6,  15, NULL),  -- Fernanda Oliveira
  (6,  17, NULL),  -- Camila Rodrigues
  (7,  5,  TRUE),  -- Marcos Teixeira
  (7,  9,  TRUE),  -- Ana Souza
  (7,  12, TRUE),  -- Rafael Moreira
  (7,  14, TRUE),  -- Mariana Costa
  (7,  16, FALSE),  -- Lucas Martins
  (8,  5,  NULL),  -- Marcos Teixeira
  (8,  9,  NULL),  -- Ana Souza
  (8,  12, NULL),  -- Rafael Moreira
  (8,  14, NULL),  -- Mariana Costa
  (8,  16, NULL),  -- Lucas Martins
  (22, 5,  TRUE),  -- Marcos Teixeira
  (22, 19, TRUE),  -- Diego Fontana
  (22, 23, TRUE),  -- Gisele Ramos
  (22, 14, NULL),  -- Mariana Costa
  (9,  6,  FALSE),  -- Patrícia Nunes · coordenadora ausente (não pode assinar a ata)
  (9,  10, TRUE),  -- Roberto Santos
  (9,  13, TRUE),  -- Beatriz Antunes
  (9,  4,  TRUE),  -- Equipe Pedagógica
  (9,  16, TRUE),  -- Lucas Martins
  (10, 6,  TRUE),  -- Patrícia Nunes
  (10, 10, TRUE),  -- Roberto Santos
  (10, 13, NULL),  -- Beatriz Antunes
  (10, 4,  TRUE),  -- Equipe Pedagógica
  (10, 16, NULL),  -- Lucas Martins
  (11, 7,  NULL),  -- Helena Prado
  (11, 11, NULL),  -- Juliana Lima
  (11, 14, NULL),  -- Mariana Costa
  (20, 7,  TRUE),  -- Helena Prado
  (20, 20, TRUE),  -- Simone Batista
  (20, 16, TRUE),  -- Lucas Martins
  (21, 7,  NULL),  -- Helena Prado
  (21, 20, NULL),  -- Simone Batista
  (21, 16, NULL);  -- Lucas Martins

INSERT IGNORE INTO conselhos_demandas (id, conselho_id, turma_id, aluno_representante_id, sintese_diagnostico, pontos_positivos, dificuldades_apontadas, registros_observacoes) VALUES
  (1, 1, 1, 7, 'Turma participativa, com dificuldade concentrada em Algoritmos: três alunos abaixo da média na disciplina.', '["Alta participação nas aulas","Bom relacionamento entre os alunos"]', '["Conteúdo muito difícil","Dificuldades com atividades avaliativas"]', 'Professores sugerem monitoria de Algoritmos às quartas-feiras.'),  -- TDS 1ª Fase (2025.2)
  (2, 1, 13, 2, 'Turma com bom rendimento; Henrique e Murilo têm dificuldade com consultas SQL.', '["Facilidade de aprendizagem","Boa didática dos professores"]', '["Dificuldades com atividades avaliativas"]', NULL),  -- TDS 2ª Fase (2025.2)
  (3, 14, 18, 50, 'Turma participativa, com dificuldade nos cálculos de Contabilidade.', '["Alta participação nas aulas"]', '["Conteúdo muito difícil"]', 'Professores sugerem revisar matemática básica no início das aulas.'),  -- ADM 1ª Fase (2025.2)
  (4, 12, 15, 31, 'Primeira turma no novo laboratório de Mecatrônica. Kauã cogita trancar por questões financeiras.', '["Boa infraestrutura da sala","Facilidade de aprendizagem"]', '["Dificuldades socioeconômicas"]', NULL),  -- MEC 1ª Fase (2025.2)
  (5, 3, 2, 14, 'Turma nova, com boa adaptação. Rafael, que refaz a fase, tem ajudado os colegas nas práticas.', '["Facilidade de aprendizagem","Boa didática dos professores"]', '["Falta de material didático"]', NULL),  -- TDS 1ª Fase (2026.1)
  (6, 3, 3, 7, 'Queda de rendimento em Banco de Dados e infrequência alta de dois alunos.', '["Progressos visíveis no período"]', '["Alta taxa de faltas","Conteúdo muito difícil","Dificuldades socioeconômicas"]', 'A coordenação vai rever o cronograma das avaliações de Banco de Dados.'),  -- TDS 2ª Fase (2026.1)
  (7, 3, 14, 6, 'Turma concluinte, focada no projeto final. Murilo está atrasado nas entregas de Engenharia de Software.', '["Alta participação nas aulas","Progressos visíveis no período"]', '["Dificuldades com atividades avaliativas"]', 'Definir as bancas do projeto final até junho.'),  -- TDS 3ª Fase (2026.1)
  (8, 16, 20, 63, 'Turma nova e engajada; Rafaela tem dificuldade em Contabilidade.', '["Facilidade de aprendizagem","Boa didática dos professores"]', '["Conteúdo muito difícil"]', NULL),  -- ADM 1ª Fase (2026.1)
  (9, 16, 19, 53, 'Turma concluinte. Uma aluna não comparece desde abril e outra tem dificuldade em Administração Financeira.', '["Bom relacionamento entre os alunos"]', '["Alta taxa de faltas","Dificuldades com atividades avaliativas"]', NULL),  -- ADM 2ª Fase (2026.1)
  (10, 18, 21, 72, 'Turma dedicada; Wesley acumula faltas e notas baixas em Anatomia.', '["Alta participação nas aulas","Boa didática dos professores"]', '["Conteúdo muito difícil","Alta taxa de faltas"]', 'Laboratório de anatomia aberto também às sextas para estudo.'),  -- ENF 1ª Fase (2026.1)
  (11, 9, 10, 56, 'Turma heterogênea; uma aluna não comparece desde setembro.', '["Boa didática dos professores"]', '["Alta taxa de faltas"]', NULL),  -- ADM 1ª Fase (2026.2)
  (12, 9, 11, 63, 'Rendimento bom no geral, com dificuldade em Administração Financeira.', '["Alta participação nas aulas","Bom relacionamento entre os alunos"]', '["Dificuldades com atividades avaliativas"]', 'Sugerida lista extra de exercícios de matemática financeira.'),  -- ADM 2ª Fase (2026.2)
  (13, 7, 8, 43, 'Boa turma; a maior dificuldade é Eletrônica Digital.', '["Boa infraestrutura da sala","Bom relacionamento entre os alunos"]', '["Conteúdo muito difícil"]', NULL),  -- MEC 1ª Fase (2026.2)
  (14, 7, 9, 38, 'Rendimento bom; Amanda acumula faltas por conflito com o horário de trabalho.', '["Facilidade de aprendizagem"]', '["Alta taxa de faltas","Dificuldades socioeconômicas"]', NULL),  -- MEC 2ª Fase (2026.2)
  (15, 20, 23, 85, 'Turma noturna, a maioria trabalha durante o dia; atrasos frequentes na primeira aula.', '["Bom relacionamento entre os alunos","Alta participação nas aulas"]', '["Alta taxa de faltas","Dificuldades socioeconômicas"]', 'Avaliar o início da primeira aula às 19h15.'),  -- ENF 1ª Fase - Noturno (2026.2)
  (16, 6, 6, NULL, 'Rendimento caiu em relação ao semestre passado; Camila e Larissa preocupam.', '[]', '["Dificuldades com atividades avaliativas","Problemas de relacionamento entre alunos"]', NULL),  -- TDS 2ª Fase (2026.2) · preenchida em parte
  (17, 6, 7, 7, 'Turma madura e engajada no projeto final. Carlos concilia a 3ª fase com a dependência de Banco de Dados.', '["Alta participação nas aulas","Progressos visíveis no período","Parceria com empresa no projeto final"]', '["Falta de material didático"]', 'Pedir celulares Android para os testes de Desenvolvimento Mobile.'),  -- TDS 3ª Fase (2026.2)
  (18, 22, 17, 31, 'Turma pequena e experiente; Arthur caiu de rendimento em Robótica.', '["Facilidade de aprendizagem","Boa infraestrutura da sala"]', '["Conteúdo muito difícil"]', NULL);  -- MEC 3ª Fase (2026.2)

INSERT IGNORE INTO conselhos_demandas_gerais (id, conselho_demanda_id, situacao, gravidade) VALUES
  (1,  1,  'Laboratório 2 sem a IDE instalada nos computadores',             'urgente'),
  (2,  1,  'Solicitar monitor para Algoritmos e Programação',                'nao-urgente'),
  (3,  2,  'Projetor do laboratório 4 com defeito',                          'nao-urgente'),
  (4,  4,  'Aluno com risco de trancamento por motivo financeiro',           'urgente'),
  (5,  5,  'Faltam apostilas de Matemática para seis alunos',                'nao-urgente'),
  (6,  6,  'Avaliações de Banco de Dados e Programação Web na mesma semana', 'urgente'),
  (7,  6,  'Aluno falta para cuidar de familiar no contraturno',             'critica'),
  (8,  7,  'Agendar a apresentação dos projetos finais para a comunidade',   'nao-urgente'),
  (9,  8,  'Sala 12 sem ventilação adequada',                                'urgente'),
  (10, 9,  'Aluna sem comparecer desde abril',                               'critica'),
  (11, 10, 'Faltam modelos anatômicos para as aulas práticas',               'nao-urgente'),
  (12, 11, 'Aluna sem contato com a escola há mais de 30 dias',              'critica'),
  (13, 13, 'Bancada 3 do laboratório de eletrônica com a fonte queimada',    'urgente'),
  (14, 14, 'Aluna trabalhadora sem auxílio permanência',                     'critica'),
  (15, 15, 'Metade da turma chega atrasada à primeira aula',                 'urgente'),
  (16, 16, 'Conflito entre grupos no projeto integrador',                    'urgente'),
  (17, 17, 'Faltam celulares Android para testes',                           'nao-urgente'),
  (18, 18, 'Braço robótico do laboratório aguardando manutenção',            'urgente');

-- =====================================================================
-- 6. ENCAMINHAMENTOS
-- status: pendente, em-andamento, finalizado. A linha do tempo começa sempre pela criação.
-- =====================================================================

INSERT IGNORE INTO encaminhamentos (id, aluno_id, turma_id, conselho_id, titulo, categoria, origem, servidor_responsavel_id, descricao_inicial, status, urgente, prazo, data_criacao) VALUES
  (1, 13, 1, 1, 'Reforço em lógica de programação', 'Dificuldade de aprendizagem', 'Conselho de Classe', 14, 'Não consegue estruturar laços de repetição. Indicar monitoria de Algoritmos.', 'finalizado', FALSE, '2025-11-14', '2025-10-08 15:10:00'),  -- Rafael Augusto Neves
  (2, 11, 1, 1, 'Faltas recorrentes às sextas-feiras', 'Baixa frequência', 'Conselho de Classe', 16, 'Falta quase todas as sextas-feiras. Verificar a situação com a família.', 'finalizado', FALSE, '2025-11-30', '2025-10-08 15:20:00'),  -- Lucas Mendes Costa
  (3, 9, 3, 3, 'Plano de estudos em Banco de Dados', 'Desempenho acadêmico', 'Conselho de Classe', 14, 'Não entrega as atividades de modelagem. Montar plano de estudos com o professor.', 'finalizado', FALSE, '2026-05-29', '2026-04-15 15:30:00'),  -- Carlos Henrique Souza
  (4, 11, 3, 3, 'Infrequência e risco de evasão', 'Baixa frequência', 'Conselho de Classe', 16, 'Infrequência acima de 20% em todas as disciplinas, como no semestre anterior.', 'em-andamento', TRUE, '2026-06-30', '2026-04-15 15:40:00'),  -- Lucas Mendes Costa · aberto desde 2026.1 e com prazo vencido: aparece como turma anterior no conselho de 2026.2
  (5, 16, 2, NULL, 'Isolamento e queda de rendimento', 'Relacionamento interpessoal', 'Painel de Risco', 15, 'Aluna isolada nas atividades em grupo, com notas em queda.', 'finalizado', FALSE, '2026-06-15', '2026-05-12 10:00:00'),  -- Camila Dias Santos
  (6, 39, 9, 7, 'Conflito entre o trabalho e o horário das aulas', 'Questões socioeconômicas', 'Conselho de Classe', 16, 'Trabalha em turno que coincide com as últimas aulas. Avaliar o auxílio permanência.', 'em-andamento', FALSE, '2026-12-18', '2026-10-20 16:00:00'),  -- Amanda Martins
  (7, 37, 8, 7, 'Monitoria de Eletrônica Digital', 'Dificuldade de aprendizagem', 'Conselho de Classe', 9, 'Segue com dificuldade em Eletrônica Digital na dependência.', 'em-andamento', FALSE, '2026-11-30', '2026-10-20 16:10:00'),  -- Beatriz Oliveira
  (8, 16, 6, 6, 'Queda acentuada de rendimento e faltas', 'Desempenho acadêmico', 'Conselho de Classe', 15, 'Média 3,2 em Banco de Dados e infrequência acima de 20%. Já teve acompanhamento psicológico em 2026.1.', 'pendente', TRUE, '2026-12-11', '2026-11-25 15:20:00'),  -- Camila Dias Santos
  (9, 26, 5, 6, 'Intérprete de Libras nas aulas práticas', 'Outros', 'Conselho de Classe', 17, 'O aluno acompanha bem as aulas teóricas com a intérprete, mas fica sem apoio nas práticas de laboratório.', 'pendente', FALSE, '2026-12-15', '2026-11-25 15:35:00'),  -- Guilherme Castro
  (10, 58, 10, 9, 'Busca ativa: ausente desde setembro', 'Baixa frequência', 'Conselho de Classe', 16, 'Não comparece desde o início de setembro e não responde às mensagens da turma.', 'em-andamento', TRUE, '2026-10-30', '2026-10-14 16:30:00'),  -- Laura Cardoso
  (11, 19, 6, NULL, 'Risco de evasão', 'Baixa frequência', 'Painel de Risco', 16, 'Infrequência acima de 40% desde agosto.', 'finalizado', FALSE, '2026-10-09', '2026-09-15 09:00:00'),  -- Bruna Teixeira
  (12, 25, 5, NULL, 'Nivelamento em Matemática', 'Dificuldade de aprendizagem', 'Painel de Risco', NULL, 'Média 4,6 em Matemática Aplicada à Computação; as demais notas estão boas.', 'pendente', FALSE, NULL, '2026-11-28 10:20:00'),  -- Leticia Gomes · sem responsável: aguarda triagem
  (13, 5, 14, 3, 'Plano de recuperação em Engenharia de Software', 'Desempenho acadêmico', 'Conselho de Classe', 14, 'Atrasou três entregas do projeto de Engenharia de Software. Combinar um cronograma de recuperação.', 'finalizado', FALSE, '2026-06-12', '2026-04-15 15:50:00'),  -- Murilo Teles
  (14, 35, 15, 12, 'Risco de trancamento por questões financeiras', 'Questões socioeconômicas', 'Conselho de Classe', 16, 'Comentou com o professor que pode trancar no próximo semestre para trabalhar.', 'finalizado', FALSE, '2025-11-28', '2025-10-15 15:30:00'),  -- Kauã Ferraz
  (15, 54, 19, 16, 'Busca ativa: ausente desde abril', 'Baixa frequência', 'Conselho de Classe', 16, 'Não comparece desde o início de abril.', 'finalizado', TRUE, '2026-05-15', '2026-04-22 16:10:00'),  -- Elaine Cordeiro
  (16, 52, 19, 16, 'Monitoria de matemática financeira', 'Dificuldade de aprendizagem', 'Conselho de Classe', 14, 'Notas baixas em Administração Financeira por dificuldade com juros e porcentagem.', 'finalizado', FALSE, '2026-06-19', '2026-04-22 16:20:00'),  -- Sabrina Lopes
  (17, 75, 21, 18, 'Acompanhamento de rendimento e frequência', 'Desempenho acadêmico', 'Conselho de Classe', 22, 'Faltas frequentes e notas baixas em Anatomia desde o início do semestre.', 'em-andamento', TRUE, '2026-08-31', '2026-04-28 15:30:00'),  -- Wesley Tavares · aberto desde 2026.1: aparece como turma anterior no conselho de Enfermagem de 2026.2
  (18, 88, 23, 20, 'Atrasos por conflito com o horário de trabalho', 'Baixa frequência', 'Conselho de Classe', 16, 'Chega depois do início da primeira aula quase todos os dias e perde a chamada.', 'em-andamento', FALSE, '2026-12-18', '2026-10-29 19:40:00'),  -- Fabiana Rocha
  (19, 32, 17, 22, 'Queda de rendimento na 3ª fase', 'Desempenho acadêmico', 'Conselho de Classe', 23, 'Médias abaixo de 6 em Robótica e Automação, depois de duas fases sem dificuldade.', 'pendente', FALSE, '2026-12-14', '2026-11-27 15:30:00'),  -- Arthur Nascimento
  (20, 28, 5, 6, 'Reforço em lógica de programação', 'Dificuldade de aprendizagem', 'Conselho de Classe', 14, 'Não acompanha os exercícios de laços e funções.', 'pendente', FALSE, '2026-12-12', '2026-11-25 15:45:00'),  -- Davi Lucca Amaral
  (21, 49, 8, 7, 'Monitoria de Eletrônica Digital', 'Dificuldade de aprendizagem', 'Conselho de Classe', 9, 'Média abaixo de 5 em Eletrônica Digital no primeiro bimestre.', 'em-andamento', FALSE, '2026-12-04', '2026-10-20 16:20:00'),  -- Bernardo Siqueira
  (22, 69, 11, 9, 'Faltas frequentes em Gestão de Pessoas', 'Baixa frequência', 'Conselho de Classe', 16, 'Infrequência perto de 20% em Gestão de Pessoas e Administração Financeira.', 'em-andamento', FALSE, '2026-11-27', '2026-10-14 16:40:00'),  -- Viviane Sales
  (23, 71, 22, NULL, 'Risco em Farmacologia', 'Desempenho acadêmico', 'Painel de Risco', 22, 'Média 5,2 em Farmacologia Aplicada e infrequência em alta.', 'em-andamento', FALSE, '2026-12-16', '2026-11-12 09:30:00'),  -- Samuel Pacheco
  (24, 79, 12, NULL, 'Infrequência acima de 20% em Biossegurança', 'Baixa frequência', 'Painel de Risco', NULL, 'Infrequência de 22% em Biossegurança e 18% em Anatomia.', 'pendente', TRUE, '2026-12-09', '2026-12-01 08:40:00');  -- Natalia Pires · urgente e sem responsável

INSERT IGNORE INTO encaminhamentos_acompanhamento (id, encaminhamento_id, autor_id, tipo, relato, data_registro) VALUES
  -- Encaminhamento 1 · Rafael Augusto Neves · finalizado
  (1, 1, 2, 'criacao', 'Não consegue estruturar laços de repetição. Indicar monitoria de Algoritmos.', '2025-10-08 15:10:00'),
  (2, 1, 14, 'triagem', 'Encaminhado à monitoria de Algoritmos (quartas, 13h30).', '2025-10-10 09:00:00'),
  (3, 1, 14, 'relato', 'Frequentou 4 das 5 monitorias; ainda com dificuldade em vetores.', '2025-11-05 16:00:00'),
  (4, 1, 14, 'conclusao', 'Acompanhamento concluído. Mesmo com a monitoria o aluno não atingiu a média; a decisão fica com o conselho final.', '2025-12-05 11:00:00'),

  -- Encaminhamento 2 · Lucas Mendes Costa · finalizado
  (5, 2, 12, 'criacao', 'Falta quase todas as sextas-feiras. Verificar a situação com a família.', '2025-10-08 15:20:00'),
  (6, 2, 16, 'triagem', 'Contato com a família agendado.', '2025-10-13 10:00:00'),
  (7, 2, 16, 'conclusao', 'A família relatou dificuldade com o transporte às sextas. Aluno incluído no auxílio transporte; frequência normalizada.', '2025-11-28 14:00:00'),

  -- Encaminhamento 3 · Carlos Henrique Souza · finalizado
  (8, 3, 8, 'criacao', 'Não entrega as atividades de modelagem. Montar plano de estudos com o professor.', '2026-04-15 15:30:00'),
  (9, 3, 14, 'triagem', 'Plano de estudos combinado com o professor Carlos Silva: uma lista por semana.', '2026-04-17 10:30:00'),
  (10, 3, 8, 'relato', 'Entregou 2 das 4 listas de modelagem.', '2026-05-15 17:00:00'),
  (11, 3, 14, 'conclusao', 'Plano cumprido em parte. Reprovado em Banco de Dados; cursará a disciplina em dependência em 2026.2.', '2026-07-01 09:00:00'),

  -- Encaminhamento 4 · Lucas Mendes Costa · em-andamento
  (12, 4, 2, 'criacao', 'Infrequência acima de 20% em todas as disciplinas, como no semestre anterior.', '2026-04-15 15:40:00'),
  (13, 4, 16, 'triagem', 'Assistente social assume o caso; visita domiciliar a agendar.', '2026-04-20 09:30:00'),
  (14, 4, 16, 'relato', 'Atendimento com o aluno: cuida do irmão mais novo no contraturno.', '2026-05-06 11:30:00'),
  (15, 4, 16, 'relato', 'A família conseguiu vaga na creche para o irmão; o aluno retomou a rotina.', '2026-08-18 10:00:00'),
  (16, 4, 3, 'relato', 'Relatado no Conselho Intermediário 2026.2: a frequência melhorou, mas segue acima de 15%.', '2026-11-25 15:00:00'),

  -- Encaminhamento 5 · Camila Dias Santos · finalizado
  (17, 5, 4, 'criacao', 'Aluna isolada nas atividades em grupo, com notas em queda.', '2026-05-12 10:00:00'),
  (18, 5, 15, 'triagem', 'Atendimentos semanais com a psicóloga a partir de 20/05.', '2026-05-14 14:00:00'),
  (19, 5, 15, 'relato', 'A aluna relata ansiedade nas apresentações em grupo; trabalhando estratégias.', '2026-06-02 15:00:00'),
  (20, 5, 15, 'conclusao', 'Atendimentos concluídos; a aluna relata melhor integração com a turma.', '2026-07-01 16:00:00'),

  -- Encaminhamento 6 · Amanda Martins · em-andamento
  (21, 6, 9, 'criacao', 'Trabalha em turno que coincide com as últimas aulas. Avaliar o auxílio permanência.', '2026-10-20 16:00:00'),
  (22, 6, 16, 'triagem', 'Orientada a se inscrever no edital do auxílio permanência.', '2026-10-22 09:00:00'),
  (23, 6, 16, 'relato', 'Documentação entregue; aguarda o resultado do edital.', '2026-10-27 18:45:00'),

  -- Encaminhamento 7 · Beatriz Oliveira · em-andamento
  (24, 7, 9, 'criacao', 'Segue com dificuldade em Eletrônica Digital na dependência.', '2026-10-20 16:10:00'),
  (25, 7, 14, 'triagem', 'Inscrita na monitoria de Eletrônica Digital (terças-feiras).', '2026-10-23 11:00:00'),
  (26, 7, 9, 'relato', 'Frequenta a monitoria e melhorou nas listas de exercícios.', '2026-11-17 17:30:00'),

  -- Encaminhamento 8 · Camila Dias Santos · pendente
  (27, 8, 8, 'criacao', 'Média 3,2 em Banco de Dados e infrequência acima de 20%. Já teve acompanhamento psicológico em 2026.1.', '2026-11-25 15:20:00'),

  -- Encaminhamento 9 · Guilherme Castro · pendente
  (28, 9, 2, 'criacao', 'O aluno acompanha bem as aulas teóricas com a intérprete, mas fica sem apoio nas práticas de laboratório.', '2026-11-25 15:35:00'),

  -- Encaminhamento 10 · Laura Cardoso · em-andamento
  (29, 10, 10, 'criacao', 'Não comparece desde o início de setembro e não responde às mensagens da turma.', '2026-10-14 16:30:00'),
  (30, 10, 16, 'triagem', 'Busca ativa iniciada pelo NAE.', '2026-10-15 08:30:00'),
  (31, 10, 16, 'relato', 'Três tentativas de contato por telefone, sem retorno.', '2026-10-21 14:00:00'),
  (32, 10, 4, 'relato', 'Contato com a mãe: a aluna começou a trabalhar no horário das aulas. Conversa com a aluna agendada.', '2026-11-10 11:30:00'),

  -- Encaminhamento 11 · Bruna Teixeira · finalizado
  (33, 11, 4, 'criacao', 'Infrequência acima de 40% desde agosto.', '2026-09-15 09:00:00'),
  (34, 11, 16, 'triagem', 'Contato com a aluna por telefone.', '2026-09-16 10:00:00'),
  (35, 11, 16, 'conclusao', 'A aluna trancou a matrícula por mudança de cidade. Orientada sobre o retorno em 2027.1.', '2026-10-05 15:00:00'),

  -- Encaminhamento 12 · Leticia Gomes · pendente
  (36, 12, 4, 'criacao', 'Média 4,6 em Matemática Aplicada à Computação; as demais notas estão boas.', '2026-11-28 10:20:00'),

  -- Encaminhamento 13 · Murilo Teles · finalizado
  (37, 13, 8, 'criacao', 'Atrasou três entregas do projeto de Engenharia de Software. Combinar um cronograma de recuperação.', '2026-04-15 15:50:00'),
  (38, 13, 14, 'triagem', 'Cronograma de entregas quinzenais combinado com o aluno e o professor.', '2026-04-20 10:00:00'),
  (39, 13, 8, 'relato', 'Cumpriu duas das quatro entregas do cronograma.', '2026-05-29 16:00:00'),
  (40, 13, 14, 'conclusao', 'Não recuperou: reprovado em Engenharia de Software. Cursará a disciplina em dependência em 2026.2 para concluir o curso.', '2026-07-02 09:30:00'),

  -- Encaminhamento 14 · Kauã Ferraz · finalizado
  (41, 14, 9, 'criacao', 'Comentou com o professor que pode trancar no próximo semestre para trabalhar.', '2025-10-15 15:30:00'),
  (42, 14, 16, 'triagem', 'Orientado sobre o auxílio permanência; edital abre em fevereiro.', '2025-10-20 14:00:00'),
  (43, 14, 16, 'relato', 'O aluno conseguiu emprego em turno integral até julho.', '2025-12-03 10:00:00'),
  (44, 14, 16, 'conclusao', 'Trancou 2026.1 para trabalhar e pretende voltar no 2º semestre. Orientado sobre a rematrícula.', '2026-02-20 11:00:00'),

  -- Encaminhamento 15 · Elaine Cordeiro · finalizado
  (45, 15, 6, 'criacao', 'Não comparece desde o início de abril.', '2026-04-22 16:10:00'),
  (46, 15, 16, 'triagem', 'Busca ativa iniciada pelo NAE.', '2026-04-23 09:00:00'),
  (47, 15, 16, 'conclusao', 'A aluna informou que desistiu do curso (mudou de área). Matrícula encerrada pela secretaria.', '2026-05-20 15:00:00'),

  -- Encaminhamento 16 · Sabrina Lopes · finalizado
  (48, 16, 10, 'criacao', 'Notas baixas em Administração Financeira por dificuldade com juros e porcentagem.', '2026-04-22 16:20:00'),
  (49, 16, 14, 'triagem', 'Inscrita na monitoria de matemática financeira (quintas-feiras).', '2026-04-24 10:00:00'),
  (50, 16, 14, 'conclusao', 'Frequentou a monitoria, mas não atingiu a média em Administração Financeira; cursa a dependência em 2026.2.', '2026-07-03 14:00:00'),

  -- Encaminhamento 17 · Wesley Tavares · em-andamento
  (51, 17, 11, 'criacao', 'Faltas frequentes e notas baixas em Anatomia desde o início do semestre.', '2026-04-28 15:30:00'),
  (52, 17, 22, 'triagem', 'Plano de estudos semanal e acompanhamento quinzenal com a técnica em assuntos educacionais.', '2026-05-04 09:00:00'),
  (53, 17, 22, 'relato', 'Relata cansaço por trabalhar à noite; faltas concentradas nas segundas-feiras.', '2026-05-14 11:00:00'),
  (54, 17, 22, 'relato', 'No 2º semestre as notas voltaram a cair em Farmacologia.', '2026-09-10 11:00:00'),

  -- Encaminhamento 18 · Fabiana Rocha · em-andamento
  (55, 18, 20, 'criacao', 'Chega depois do início da primeira aula quase todos os dias e perde a chamada.', '2026-10-29 19:40:00'),
  (56, 18, 16, 'triagem', 'Conversa com a aluna e pedido de declaração do horário de trabalho.', '2026-11-03 18:30:00'),
  (57, 18, 16, 'relato', 'Declaração entregue; a coordenação avalia mudar o horário da primeira aula.', '2026-11-05 19:00:00'),

  -- Encaminhamento 19 · Arthur Nascimento · pendente
  (58, 19, 19, 'criacao', 'Médias abaixo de 6 em Robótica e Automação, depois de duas fases sem dificuldade.', '2026-11-27 15:30:00'),

  -- Encaminhamento 20 · Davi Lucca Amaral · pendente
  (59, 20, 2, 'criacao', 'Não acompanha os exercícios de laços e funções.', '2026-11-25 15:45:00'),

  -- Encaminhamento 21 · Bernardo Siqueira · em-andamento
  (60, 21, 9, 'criacao', 'Média abaixo de 5 em Eletrônica Digital no primeiro bimestre.', '2026-10-20 16:20:00'),
  (61, 21, 14, 'triagem', 'Inscrito na monitoria de Eletrônica Digital (terças-feiras), junto com a dependência.', '2026-10-23 11:10:00'),
  (62, 21, 14, 'relato', 'Frequentou só uma monitoria; nova conversa com o aluno marcada.', '2026-11-12 14:00:00'),

  -- Encaminhamento 22 · Viviane Sales · em-andamento
  (63, 22, 6, 'criacao', 'Infrequência perto de 20% em Gestão de Pessoas e Administração Financeira.', '2026-10-14 16:40:00'),
  (64, 22, 16, 'triagem', 'Atendimento com a aluna agendado.', '2026-10-16 09:00:00'),
  (65, 22, 16, 'relato', 'A mãe está internada e a aluna acompanha no hospital em parte das noites.', '2026-10-22 18:30:00'),

  -- Encaminhamento 23 · Samuel Pacheco · em-andamento
  (66, 23, 4, 'criacao', 'Média 5,2 em Farmacologia Aplicada e infrequência em alta.', '2026-11-12 09:30:00'),
  (67, 23, 22, 'triagem', 'Grupo de estudos de Farmacologia indicado ao aluno.', '2026-11-16 10:00:00'),

  -- Encaminhamento 24 · Natalia Pires · pendente
  (68, 24, 4, 'criacao', 'Infrequência de 22% em Biossegurança e 18% em Anatomia.', '2026-12-01 08:40:00');

-- =====================================================================
-- 7. REGISTROS DOCENTES E AVALIAÇÃO DOS CONSELHOS FINAIS
-- Abonos e retificações não alteram notas_frequencias: a tela e o painel de risco aplicam na exibição.
-- =====================================================================

INSERT IGNORE INTO registros_docentes (id, conselho_id, aluno_id, docente_id, data_registro, turma_id, titulo, categoria, registro, encaminhamento_id) VALUES
  (1, 1, 13, 2, '2025-10-08', 1, 'Dificuldade em lógica de programação', 'Dificuldade de aprendizagem', 'Não consegue estruturar laços de repetição e entrega os exercícios incompletos.', 1),  -- Rafael Augusto Neves · por Professor Exemplo
  (2, 1, 11, 12, '2025-10-08', 1, 'Faltas recorrentes às sextas-feiras', 'Baixa frequência', 'Faltou em 6 das 8 aulas de sexta-feira do bimestre.', 2),  -- Lucas Mendes Costa · por Rafael Moreira
  (3, 1, 3, 8, '2025-10-08', 13, 'Dificuldade com junções em SQL', 'Desempenho acadêmico', 'Erra as junções entre tabelas nas listas; média parcial 5,5 em Banco de Dados.', NULL),  -- Henrique Bastos · por Carlos Silva
  (4, 14, 52, 10, '2025-10-09', 18, 'Dificuldade com cálculos percentuais', 'Dificuldade de aprendizagem', 'Erra os cálculos de porcentagem nos lançamentos; média parcial 5,6 em Contabilidade Básica.', NULL),  -- Sabrina Lopes · por Roberto Santos
  (5, 12, 35, 9, '2025-10-15', 15, 'Pode trancar para trabalhar', 'Questões socioeconômicas', 'Comentou que pode trancar no próximo semestre para ajudar em casa. Rendimento dentro da média.', 14),  -- Kauã Ferraz · por Ana Souza
  (6, 3, 9, 8, '2026-04-15', 3, 'Não entrega as atividades de modelagem', 'Desempenho acadêmico', 'Entregou 1 de 5 atividades de modelagem de dados; nota da primeira prova 3,0.', 3),  -- Carlos Henrique Souza · por Carlos Silva
  (7, 3, 11, 2, '2026-04-15', 3, 'Infrequência crescente', 'Baixa frequência', 'Infrequência de 22% em Programação Web até o momento.', 4),  -- Lucas Mendes Costa · por Professor Exemplo
  (8, 3, 16, 12, '2026-04-15', 2, 'Isolamento durante as atividades em grupo', 'Relacionamento interpessoal', 'Prefere fazer os trabalhos sozinha e evita apresentar. Rendimento ainda dentro da média.', NULL),  -- Camila Dias Santos · por Rafael Moreira
  (9, 3, 5, 8, '2026-04-15', 14, 'Atraso nas entregas do projeto', 'Desempenho acadêmico', 'Atrasou três entregas do projeto de Engenharia de Software e não apresentou a versão parcial.', 13),  -- Murilo Teles · por Carlos Silva
  (10, 3, 21, 12, '2026-04-15', 2, 'Dificuldade com funções e gráficos', 'Dificuldade de aprendizagem', 'Nota 4,5 na primeira prova de Matemática; pede ajuda, mas não vai ao atendimento extraclasse.', NULL),  -- Ester Machado · por Rafael Moreira
  (11, 16, 54, 6, '2026-04-22', 19, 'Ausente desde abril', 'Baixa frequência', 'Última presença em 01/04; não fez a primeira avaliação de Gestão de Pessoas.', 15),  -- Elaine Cordeiro · por Patrícia Nunes
  (12, 16, 52, 10, '2026-04-22', 19, 'Notas baixas em Administração Financeira', 'Desempenho acadêmico', 'Nota 3,8 na primeira prova; dificuldade com juros compostos.', 16),  -- Sabrina Lopes · por Roberto Santos
  (13, 16, 67, 10, '2026-04-22', 20, 'Dificuldade em Contabilidade', 'Dificuldade de aprendizagem', 'Confunde débito e crédito nos lançamentos; média parcial 5,0 em Contabilidade Básica.', NULL),  -- Rafaela Machado · por Roberto Santos
  (14, 18, 75, 11, '2026-04-28', 21, 'Faltas e notas baixas em Anatomia', 'Baixa frequência', 'Faltou a 5 das 12 aulas práticas e tirou 4,0 na primeira avaliação de Anatomia.', 17),  -- Wesley Tavares · por Juliana Lima
  (15, 9, 58, 10, '2026-10-14', 10, 'Ausente desde setembro', 'Baixa frequência', 'Última presença em 02/09. Não fez a primeira avaliação.', 10),  -- Laura Cardoso · por Roberto Santos
  (16, 9, 67, 6, '2026-10-14', 11, 'Baixo rendimento nas avaliações', 'Desempenho acadêmico', 'Participa das aulas, mas tem notas baixas nas provas escritas.', NULL),  -- Rafaela Machado · por Patrícia Nunes
  (17, 9, 69, 6, '2026-10-14', 11, 'Faltas frequentes em Gestão de Pessoas', 'Baixa frequência', 'Infrequência de 18% em Gestão de Pessoas, com faltas concentradas às segundas e terças.', 22),  -- Viviane Sales · por Patrícia Nunes
  (18, 7, 39, 9, '2026-10-20', 9, 'Faltas por conflito com o horário de trabalho', 'Questões socioeconômicas', 'Sai antes do fim das aulas de Controladores Lógicos duas vezes por semana.', 6),  -- Amanda Martins · por Ana Souza
  (19, 7, 37, 9, '2026-10-20', 8, 'Dificuldade persistente em Eletrônica Digital', 'Dificuldade de aprendizagem', 'Na dependência, continua com dificuldade em mapas de Karnaugh.', 7),  -- Beatriz Oliveira · por Ana Souza
  (20, 7, 49, 9, '2026-10-20', 8, 'Média abaixo de 5 em Eletrônica Digital', 'Dificuldade de aprendizagem', 'Média 4,2 no primeiro bimestre de Eletrônica Digital; não faz as listas de exercícios.', 21),  -- Bernardo Siqueira · por Ana Souza
  (21, 20, 88, 20, '2026-10-29', 23, 'Atrasos na primeira aula', 'Baixa frequência', 'Chega depois das 19h30 quase todos os dias e perde a chamada da primeira aula.', 18),  -- Fabiana Rocha · por Simone Batista
  (22, 20, 86, 20, '2026-10-29', 23, 'Dificuldade com a terminologia anatômica', 'Dificuldade de aprendizagem', 'Confunde a nomenclatura anatômica nas avaliações; foi indicado o laboratório aberto às sextas.', NULL),  -- Edson Barreto · por Simone Batista
  (23, 6, 16, 8, '2026-11-25', 6, 'Média muito baixa e faltas', 'Desempenho acadêmico', 'Média 3,2 em Banco de Dados e faltas frequentes desde outubro.', 8),  -- Camila Dias Santos · por Carlos Silva
  (24, 6, 9, 8, '2026-11-25', 6, 'Bom progresso na dependência de Banco de Dados', 'Desempenho acadêmico', 'Entrega todas as atividades da dependência; média parcial 7,1.', NULL),  -- Carlos Henrique Souza · por Carlos Silva
  (25, 6, 26, 2, '2026-11-25', 5, 'Intérprete de Libras nas aulas práticas', 'Outros', 'Nas aulas de laboratório o aluno fica sem intérprete e perde as explicações individuais.', 9),  -- Guilherme Castro · por Professor Exemplo
  (26, 6, 11, 3, '2026-11-25', 7, 'Frequência melhorou após o acompanhamento', 'Baixa frequência', 'Faltas caíram desde agosto, mas a infrequência em Desenvolvimento Mobile ainda é de 19%.', 4),  -- Lucas Mendes Costa · por Coordenador Exemplo
  (27, 6, 41, 12, '2026-11-25', 5, 'Adaptação após a transferência de curso', 'Outros', 'Veio da Mecatrônica e se adaptou bem; tem base de Matemática acima da turma.', NULL),  -- Matheus Ribeiro · por Rafael Moreira
  (28, 6, 28, 2, '2026-11-25', 5, 'Dificuldade com laços e funções', 'Dificuldade de aprendizagem', 'Não acompanha os exercícios de laços e funções; média parcial 5,2 em Algoritmos.', 20),  -- Davi Lucca Amaral · por Professor Exemplo
  (29, 6, 5, 8, '2026-11-25', 7, 'Dependência de Engenharia de Software em dia', 'Desempenho acadêmico', 'Entrega as atividades da dependência no prazo; média parcial 6,8. É a única disciplina que falta para concluir o curso.', NULL),  -- Murilo Teles · por Carlos Silva
  (30, 22, 32, 19, '2026-11-27', 17, 'Queda de rendimento em Robótica', 'Desempenho acadêmico', 'Média 4,8 em Robótica Industrial; não entregou o relatório da prática de programação do braço robótico.', 19),  -- Arthur Nascimento · por Diego Fontana
  (31, 22, 34, 19, '2026-11-27', 17, 'Destaque no projeto de automação', 'Outros', 'Liderou o grupo no projeto de automação da esteira e ajuda os colegas nas práticas de CLP.', NULL),  -- João Victor Prado · por Diego Fontana
  (32, 10, 66, 6, '2026-12-02', 11, 'Afastamento médico comprovado', 'Saúde / Bem-estar', 'Apresentou atestado de 4 dias (cirurgia). As faltas do período foram abonadas no conselho.', NULL);  -- Gustavo Nogueira · por Patrícia Nunes

INSERT IGNORE INTO conselhos_deliberacoes (id, conselho_id, aluno_id, turma_id, alteracoes_realizadas, data_registro) VALUES
  (1, 15, 51, 18, 'Aprovado. Média de Contabilidade Básica retificada de 5,8 para 6,0.', '2025-12-11 15:20:00'),  -- Fábio Rezende
  (2, 15, 52, 18, 'Aprovada. Manter o apoio em matemática financeira na 2ª fase.', '2025-12-11 15:35:00'),  -- Sabrina Lopes
  (3, 2, 13, 1, 'Reprovado na 1ª fase (Algoritmos 3,5 e Matemática 4,8, infrequência acima de 25%). Refará a fase em 2026.1, com monitoria.', '2025-12-12 09:35:00'),  -- Rafael Augusto Neves
  (4, 2, 12, 1, 'Aprovada. Média de Algoritmos retificada de 5,8 para 6,0, considerando o desempenho no projeto final.', '2025-12-12 09:50:00'),  -- Fernanda Costa Lima
  (5, 2, 11, 1, 'Aprovado. Manter o acompanhamento de frequência no próximo semestre.', '2025-12-12 10:05:00'),  -- Lucas Mendes Costa
  (6, 2, 3, 13, 'Aprovado. Recomendado reforço em consultas SQL antes da 3ª fase.', '2025-12-12 10:15:00'),  -- Henrique Bastos
  (7, 13, 31, 15, 'Aprovada com destaque em todas as disciplinas.', '2025-12-15 14:20:00'),  -- Lívia Monteiro
  (8, 13, 35, 15, 'Aprovado. Informou que vai trancar 2026.1 para trabalhar; orientado sobre a rematrícula em 2026.2.', '2025-12-15 14:35:00'),  -- Kauã Ferraz
  (9, 4, 9, 3, 'Reprovado em Banco de Dados (4,2). Promovido à 3ª fase com dependência em Banco de Dados em 2026.2.', '2026-07-08 09:30:00'),  -- Carlos Henrique Souza
  (10, 4, 10, 3, 'Aprovada. Abonadas 6 horas-aula de Banco de Dados (atestado médico).', '2026-07-08 09:45:00'),  -- Maria Eduarda Oliveira
  (11, 4, 11, 3, 'Aprovado pelo conselho: média de Banco de Dados retificada para 6,0, considerando a evolução no 2º bimestre. O encaminhamento de frequência continua.', '2026-07-08 10:05:00'),  -- Lucas Mendes Costa
  (12, 4, 8, 3, 'Aprovado. Média de Programação Web retificada de 5,5 para 6,0.', '2026-07-08 10:12:00'),  -- João Pedro Silva
  (13, 4, 21, 2, 'Aprovada. Média de Matemática Aplicada à Computação retificada de 5,6 para 6,0, considerando a recuperação paralela.', '2026-07-08 10:20:00'),  -- Ester Machado
  (14, 4, 16, 2, 'Aprovada. Acompanhamento psicológico concluído com bons resultados.', '2026-07-08 10:30:00'),  -- Camila Dias Santos
  (15, 4, 1, 14, 'Aprovado. Concluiu o curso.', '2026-07-08 10:40:00'),  -- Otávio Brandão
  (16, 4, 2, 14, 'Aprovada com destaque. Concluiu o curso; projeto final indicado para a mostra de trabalhos.', '2026-07-08 10:45:00'),  -- Yasmin Carvalho
  (17, 4, 5, 14, 'Reprovado em Engenharia de Software (4,5). Cursará a disciplina em dependência em 2026.2 para concluir o curso.', '2026-07-08 10:55:00'),  -- Murilo Teles
  (18, 17, 50, 19, 'Aprovada. Concluiu o curso.', '2026-07-09 15:15:00'),  -- Priscila Duarte
  (19, 17, 52, 19, 'Reprovada em Administração Financeira (4,1). Cursará a disciplina em dependência em 2026.2 para concluir o curso.', '2026-07-09 15:30:00'),  -- Sabrina Lopes
  (20, 17, 54, 19, 'Desistente desde abril, com a matrícula encerrada. Sem avaliação final.', '2026-07-09 15:40:00'),  -- Elaine Cordeiro
  (21, 17, 67, 20, 'Aprovada. Média de Contabilidade Básica retificada de 5,4 para 6,0, considerando a evolução nas listas.', '2026-07-09 15:55:00'),  -- Rafaela Machado
  (22, 17, 64, 20, 'Aprovado. Abonadas 2 horas-aula de Comunicação Empresarial (luto).', '2026-07-09 16:05:00'),  -- Bruno Marques
  (23, 5, 37, 4, 'Reprovada em Eletrônica Digital (4,4). Promovida à 2ª fase com dependência em Eletrônica Digital.', '2026-07-10 14:20:00'),  -- Beatriz Oliveira
  (24, 5, 40, 4, 'Aprovado. Abonadas 4 horas-aula de Matemática Aplicada (serviço militar).', '2026-07-10 14:30:00'),  -- Pedro Henrique Dias
  (25, 5, 34, 16, 'Aprovado. Abonadas 6 horas-aula de Hidráulica e Pneumática (atestado médico).', '2026-07-10 14:45:00'),  -- João Victor Prado
  (26, 19, 75, 21, 'Aprovado pelo conselho: média de Anatomia retificada de 5,0 para 6,0. Segue em acompanhamento com o NAE em 2026.2.', '2026-07-13 10:20:00'),  -- Wesley Tavares
  (27, 19, 71, 21, 'Aprovado. Atenção à frequência em Anatomia na próxima fase.', '2026-07-13 10:35:00'),  -- Samuel Pacheco
  (28, 19, 73, 21, 'Aprovado. Abonadas 4 horas-aula de Anatomia (representação discente no colegiado).', '2026-07-13 10:45:00'),  -- Rogério Vasconcelos
  (29, 10, 63, 11, 'Aprovada.', '2026-12-02 14:15:00'),  -- Mariana Freitas
  (30, 10, 66, 11, 'Aprovado. Abonadas 8 horas-aula de Gestão de Pessoas (atestado médico).', '2026-12-02 14:25:00'),  -- Gustavo Nogueira
  (31, 10, 65, 11, 'Aprovada. Média de Administração Financeira retificada de 5,7 para 6,0.', '2026-12-02 14:40:00'),  -- Gabriela Fernandes
  (32, 10, 68, 11, 'Aprovado.', '2026-12-02 14:50:00');  -- Tiago Rangel

INSERT IGNORE INTO conselhos_abonos (id, conselho_id, nota_frequencia_id, horas, tipo, fundamentacao, usuario_id, data_registro) VALUES
  (1, 4, 73, 6, 'Atestado Médico', 'Atestado de 3 dias (procedimento cirúrgico) entregue à coordenação.', 3, '2026-07-08 09:40:00'),  -- Maria Eduarda Oliveira · Banco de Dados
  (2, 17, 116, 2, 'Luto', 'Falecimento do avô; certidão de óbito entregue à secretaria.', 6, '2026-07-09 16:02:00'),  -- Bruno Marques · Comunicação Empresarial
  (3, 5, 100, 4, 'Serviço Militar', 'Convocação para apresentação ao Tiro de Guerra.', 5, '2026-07-10 14:28:00'),  -- Pedro Henrique Dias · Matemática Aplicada
  (4, 5, 111, 6, 'Atestado Médico', 'Atestado de 3 dias (fratura no punho).', 5, '2026-07-10 14:42:00'),  -- João Victor Prado · Hidráulica e Pneumática
  (5, 19, 143, 4, 'Representação Discente', 'Reuniões do colegiado do curso como representante discente.', 7, '2026-07-13 10:42:00'),  -- Rogério Vasconcelos · Anatomia e Fisiologia Humana
  (6, 10, 261, 8, 'Atestado Médico', 'Atestado de 4 dias após cirurgia.', 6, '2026-12-02 14:22:00');  -- Gustavo Nogueira · Gestão de Pessoas

INSERT IGNORE INTO conselhos_retificacoes (id, conselho_id, nota_frequencia_id, media_retificada, usuario_id, data_registro) VALUES
  (1, 15, 41,  6.00, 6, '2025-12-11 15:18:00'),  -- Fábio Rezende · Contabilidade Básica: 5.8 → 6.0
  (2, 2,  11,  6.00, 3, '2025-12-12 09:48:00'),  -- Fernanda Costa Lima · Algoritmos e Programação: 5.8 → 6.0
  (3, 4,  75,  6.00, 3, '2026-07-08 10:03:00'),  -- Lucas Mendes Costa · Banco de Dados: 5.6 → 6.0
  (4, 4,  70,  6.00, 3, '2026-07-08 10:10:00'),  -- João Pedro Silva · Programação Web: 5.5 → 6.0
  (5, 4,  66,  6.00, 3, '2026-07-08 10:18:00'),  -- Ester Machado · Matemática Aplicada à Computação: 5.6 → 6.0
  (6, 17, 121, 6.00, 6, '2026-07-09 15:52:00'),  -- Rafaela Machado · Contabilidade Básica: 5.4 → 6.0
  (7, 19, 147, 6.00, 7, '2026-07-13 10:17:00'),  -- Wesley Tavares · Anatomia e Fisiologia Humana: 5.0 → 6.0
  (8, 10, 260, 6.00, 6, '2026-12-02 14:38:00');  -- Gabriela Fernandes · Administração Financeira: 5.7 → 6.0

-- =====================================================================
-- 8. ATAS CONGELADAS E ASSINATURAS ELETRÔNICAS
-- Snapshot JSON congelado no encerramento (com hash SHA-256) e assinaturas dos membros presentes.
-- =====================================================================

INSERT IGNORE INTO conselhos_atas (conselho_id, dados_snapshot, hash_sha256, gerada_em, gerada_por) VALUES
  (1, '{"conselho":{"id":1,"nome":"Conselho Intermediário — TDS 2025.2","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2025-10-08T16:30:00.000Z","data_realizacao":null,"turmaIds":[1,13],"servidores":[{"usuarioId":2,"presente":true},{"usuarioId":3,"presente":true},{"usuarioId":4,"presente":true},{"usuarioId":8,"presente":true},{"usuarioId":12,"presente":true},{"usuarioId":14,"presente":false}]},"registro":{"inicio":"2025-10-08T16:30:00.000Z","encerramento":"2025-10-08T18:05:00.000Z","responsavel":{"id":3,"nome":"Coordenador Exemplo"}},"encaminhamentos":[{"titulo":"Reforço em lógica de programação","categoria":"Dificuldade de aprendizagem","status":"finalizado","urgente":false,"prazo":"2025-11-14","aluno":"Rafael Augusto Neves","matricula":"202520806007","responsavel":"Mariana Costa"},{"titulo":"Faltas recorrentes às sextas-feiras","categoria":"Baixa frequência","status":"finalizado","urgente":false,"prazo":"2025-11-30","aluno":"Lucas Mendes Costa","matricula":"202520806005","responsavel":"Lucas Martins"}],"numeroAta":1,"campus":null,"turmas":[{"id":1,"nome":"Técnico em Desenvolvimento de Sistemas - 1ª Fase"},{"id":13,"nome":"Técnico em Desenvolvimento de Sistemas - 2ª Fase"}],"servidores":[{"id":2,"siape":"2222222","nome":"Professor Exemplo","cargo":"Professor"},{"id":3,"siape":"4343434","nome":"Coordenador Exemplo","cargo":"Coordenador de Curso"},{"id":4,"siape":"7654321","nome":"Equipe Pedagógica","cargo":"Equipe Pedagógica/NAE"},{"id":8,"siape":"1010101","nome":"Carlos Silva","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":7,"nome":"Ana Beatriz Ferreira","matricula":"202520806001"},{"id":2,"nome":"Yasmin Carvalho","matricula":"202510806002"}],"demandas":[{"id":1,"conselho_id":1,"turma_id":1,"aluno_representante_id":7,"sintese_diagnostico":"Turma participativa, com dificuldade concentrada em Algoritmos: três alunos abaixo da média na disciplina.","pontos_positivos":["Alta participação nas aulas","Bom relacionamento entre os alunos"],"dificuldades_apontadas":["Conteúdo muito difícil","Dificuldades com atividades avaliativas"],"registros_observacoes":"Professores sugerem monitoria de Algoritmos às quartas-feiras.","demandasGerais":[{"id":1,"situacao":"Laboratório 2 sem a IDE instalada nos computadores","gravidade":"urgente"},{"id":2,"situacao":"Solicitar monitor para Algoritmos e Programação","gravidade":"nao-urgente"}]},{"id":2,"conselho_id":1,"turma_id":13,"aluno_representante_id":2,"sintese_diagnostico":"Turma com bom rendimento; Henrique e Murilo têm dificuldade com consultas SQL.","pontos_positivos":["Facilidade de aprendizagem","Boa didática dos professores"],"dificuldades_apontadas":["Dificuldades com atividades avaliativas"],"registros_observacoes":null,"demandasGerais":[{"id":3,"situacao":"Projetor do laboratório 4 com defeito","gravidade":"nao-urgente"}]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":1,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2025.2"},{"turma_id":13,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2025.2"}],"matriculados":[[1,7],[13,6]],"riscosPorTurma":[[1,[{"id":11,"matricula":"202520806005","nome":"Lucas Mendes Costa","turma":"Técnico em Desenvolvimento de Sistemas - 1ª Fase","media":6.1,"infrequencia":20,"risco":"alto","fatores":["Risco alto de evasão"]},{"id":13,"matricula":"202520806007","nome":"Rafael Augusto Neves","turma":"Técnico em Desenvolvimento de Sistemas - 1ª Fase","media":4.2,"infrequencia":28,"risco":"critico","fatores":["Média baixa","Risco alto de evasão"]}]],[13,[]]]}', 'b7d64c7db35184a3fdfff123498bf5558a6d55a9e599098856904e34ceb36929', '2025-10-08 15:05:00', 3),
  (2, '{"conselho":{"id":2,"nome":"Conselho Final — TDS 2025.2","tipo":2,"status":"encerrado","conselho_origem_id":1,"data_criacao":"2025-10-20T13:00:00.000Z","data_realizacao":"2025-12-12T12:00:00.000Z","turmaIds":[1,13],"servidores":[{"usuarioId":2,"presente":true},{"usuarioId":3,"presente":true},{"usuarioId":4,"presente":true},{"usuarioId":8,"presente":true},{"usuarioId":12,"presente":true},{"usuarioId":14,"presente":false}]},"registro":{"inicio":"2025-12-12T12:00:00.000Z","encerramento":"2025-12-12T13:35:00.000Z","responsavel":{"id":3,"nome":"Coordenador Exemplo"}},"encaminhamentos":[],"numeroAta":5,"campus":null,"turmas":[{"id":1,"nome":"Técnico em Desenvolvimento de Sistemas - 1ª Fase"},{"id":13,"nome":"Técnico em Desenvolvimento de Sistemas - 2ª Fase"}],"servidores":[{"id":2,"siape":"2222222","nome":"Professor Exemplo","cargo":"Professor"},{"id":3,"siape":"4343434","nome":"Coordenador Exemplo","cargo":"Coordenador de Curso"},{"id":4,"siape":"7654321","nome":"Equipe Pedagógica","cargo":"Equipe Pedagógica/NAE"},{"id":8,"siape":"1010101","nome":"Carlos Silva","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":13,"nome":"Rafael Augusto Neves","matricula":"202520806007"},{"id":12,"nome":"Fernanda Costa Lima","matricula":"202520806006"},{"id":11,"nome":"Lucas Mendes Costa","matricula":"202520806005"},{"id":3,"nome":"Henrique Bastos","matricula":"202510806003"}],"demandas":[],"deliberacoes":[{"id":3,"conselho_id":2,"aluno_id":13,"turma_id":1,"alteracoes_realizadas":"Reprovado na 1ª fase (Algoritmos 3,5 e Matemática 4,8, infrequência acima de 25%). Refará a fase em 2026.1, com monitoria.","data_registro":"2025-12-12T12:35:00.000Z"},{"id":4,"conselho_id":2,"aluno_id":12,"turma_id":1,"alteracoes_realizadas":"Aprovada. Média de Algoritmos retificada de 5,8 para 6,0, considerando o desempenho no projeto final.","data_registro":"2025-12-12T12:50:00.000Z"},{"id":5,"conselho_id":2,"aluno_id":11,"turma_id":1,"alteracoes_realizadas":"Aprovado. Manter o acompanhamento de frequência no próximo semestre.","data_registro":"2025-12-12T13:05:00.000Z"},{"id":6,"conselho_id":2,"aluno_id":3,"turma_id":13,"alteracoes_realizadas":"Aprovado. Recomendado reforço em consultas SQL antes da 3ª fase.","data_registro":"2025-12-12T13:15:00.000Z"}],"retificacoes":[{"media_retificada":6,"media_original":5.8,"aluno":"Fernanda Costa Lima","matricula":"202520806006","disciplina":"Algoritmos e Programação"}],"abonos":[],"coordenacao":[{"turma_id":1,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2025.2"},{"turma_id":13,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2025.2"}],"matriculados":[[1,7],[13,6]],"riscosPorTurma":[[1,[{"id":11,"matricula":"202520806005","nome":"Lucas Mendes Costa","turma":"Técnico em Desenvolvimento de Sistemas - 1ª Fase","media":6.1,"infrequencia":20,"risco":"alto","fatores":["Risco alto de evasão"]},{"id":13,"matricula":"202520806007","nome":"Rafael Augusto Neves","turma":"Técnico em Desenvolvimento de Sistemas - 1ª Fase","media":4.2,"infrequencia":28,"risco":"critico","fatores":["Média baixa","Risco alto de evasão"]}]],[13,[]]]}', '8776cda8b3170547b98b553783a56b2823ef2ec360332d183b3bd77980422464', '2025-12-12 10:35:00', 3),
  (3, '{"conselho":{"id":3,"nome":"Conselho Intermediário — TDS 2026.1","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2026-04-15T16:30:00.000Z","data_realizacao":null,"turmaIds":[2,3,14],"servidores":[{"usuarioId":2,"presente":true},{"usuarioId":3,"presente":true},{"usuarioId":4,"presente":true},{"usuarioId":8,"presente":true},{"usuarioId":12,"presente":true},{"usuarioId":14,"presente":true},{"usuarioId":16,"presente":false}]},"registro":{"inicio":"2026-04-15T16:30:00.000Z","encerramento":"2026-04-15T18:05:00.000Z","responsavel":{"id":3,"nome":"Coordenador Exemplo"}},"encaminhamentos":[{"titulo":"Plano de estudos em Banco de Dados","categoria":"Desempenho acadêmico","status":"finalizado","urgente":false,"prazo":"2026-05-29","aluno":"Carlos Henrique Souza","matricula":"202520806003","responsavel":"Mariana Costa"},{"titulo":"Infrequência e risco de evasão","categoria":"Baixa frequência","status":"em-andamento","urgente":true,"prazo":"2026-06-30","aluno":"Lucas Mendes Costa","matricula":"202520806005","responsavel":"Lucas Martins"},{"titulo":"Plano de recuperação em Engenharia de Software","categoria":"Desempenho acadêmico","status":"finalizado","urgente":false,"prazo":"2026-06-12","aluno":"Murilo Teles","matricula":"202510806005","responsavel":"Mariana Costa"}],"numeroAta":1,"campus":null,"turmas":[{"id":2,"nome":"Técnico em Desenvolvimento de Sistemas - 1ª Fase"},{"id":3,"nome":"Técnico em Desenvolvimento de Sistemas - 2ª Fase"},{"id":14,"nome":"Técnico em Desenvolvimento de Sistemas - 3ª Fase"}],"servidores":[{"id":2,"siape":"2222222","nome":"Professor Exemplo","cargo":"Professor"},{"id":3,"siape":"4343434","nome":"Coordenador Exemplo","cargo":"Coordenador de Curso"},{"id":4,"siape":"7654321","nome":"Equipe Pedagógica","cargo":"Equipe Pedagógica/NAE"},{"id":8,"siape":"1010101","nome":"Carlos Silva","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":14,"nome":"Isabela Rocha Martins","matricula":"202610806001"},{"id":7,"nome":"Ana Beatriz Ferreira","matricula":"202520806001"},{"id":6,"nome":"Nicole Prates","matricula":"202510806006"}],"demandas":[{"id":5,"conselho_id":3,"turma_id":2,"aluno_representante_id":14,"sintese_diagnostico":"Turma nova, com boa adaptação. Rafael, que refaz a fase, tem ajudado os colegas nas práticas.","pontos_positivos":["Facilidade de aprendizagem","Boa didática dos professores"],"dificuldades_apontadas":["Falta de material didático"],"registros_observacoes":null,"demandasGerais":[{"id":5,"situacao":"Faltam apostilas de Matemática para seis alunos","gravidade":"nao-urgente"}]},{"id":6,"conselho_id":3,"turma_id":3,"aluno_representante_id":7,"sintese_diagnostico":"Queda de rendimento em Banco de Dados e infrequência alta de dois alunos.","pontos_positivos":["Progressos visíveis no período"],"dificuldades_apontadas":["Alta taxa de faltas","Conteúdo muito difícil","Dificuldades socioeconômicas"],"registros_observacoes":"A coordenação vai rever o cronograma das avaliações de Banco de Dados.","demandasGerais":[{"id":6,"situacao":"Avaliações de Banco de Dados e Programação Web na mesma semana","gravidade":"urgente"},{"id":7,"situacao":"Aluno falta para cuidar de familiar no contraturno","gravidade":"critica"}]},{"id":7,"conselho_id":3,"turma_id":14,"aluno_representante_id":6,"sintese_diagnostico":"Turma concluinte, focada no projeto final. Murilo está atrasado nas entregas de Engenharia de Software.","pontos_positivos":["Alta participação nas aulas","Progressos visíveis no período"],"dificuldades_apontadas":["Dificuldades com atividades avaliativas"],"registros_observacoes":"Definir as bancas do projeto final até junho.","demandasGerais":[{"id":8,"situacao":"Agendar a apresentação dos projetos finais para a comunidade","gravidade":"nao-urgente"}]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":2,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2026.1"},{"turma_id":3,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2026.1"},{"turma_id":14,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2026.1"}],"matriculados":[[2,9],[3,6],[14,6]],"riscosPorTurma":[[2,[{"id":21,"matricula":"202610806008","nome":"Ester Machado","turma":"Técnico em Desenvolvimento de Sistemas - 1ª Fase","media":5.9,"infrequencia":11,"risco":"medio","fatores":["Baixo rendimento"]}]],[3,[{"id":9,"matricula":"202520806003","nome":"Carlos Henrique Souza","turma":"Técnico em Desenvolvimento de Sistemas - 2ª Fase","media":5.3,"infrequencia":16,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]},{"id":11,"matricula":"202520806005","nome":"Lucas Mendes Costa","turma":"Técnico em Desenvolvimento de Sistemas - 2ª Fase","media":5.8,"infrequencia":23,"risco":"alto","fatores":["Baixo rendimento","Risco alto de evasão"]}]],[14,[{"id":5,"matricula":"202510806005","nome":"Murilo Teles","turma":"Técnico em Desenvolvimento de Sistemas - 3ª Fase","media":5.3,"infrequencia":16,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]}]]]}', '0bfeaccd01f81b9fccb62f7f88264926a7a583a990c70872b4283264ac23a619', '2026-04-15 15:05:00', 3),
  (4, '{"conselho":{"id":4,"nome":"Conselho Final — TDS 2026.1","tipo":2,"status":"encerrado","conselho_origem_id":3,"data_criacao":"2026-05-04T12:00:00.000Z","data_realizacao":"2026-07-08T12:00:00.000Z","turmaIds":[2,3,14],"servidores":[{"usuarioId":2,"presente":true},{"usuarioId":3,"presente":true},{"usuarioId":4,"presente":true},{"usuarioId":8,"presente":true},{"usuarioId":12,"presente":false},{"usuarioId":14,"presente":true},{"usuarioId":16,"presente":true}]},"registro":{"inicio":"2026-07-08T12:00:00.000Z","encerramento":"2026-07-08T13:35:00.000Z","responsavel":{"id":3,"nome":"Coordenador Exemplo"}},"encaminhamentos":[],"numeroAta":4,"campus":null,"turmas":[{"id":2,"nome":"Técnico em Desenvolvimento de Sistemas - 1ª Fase"},{"id":3,"nome":"Técnico em Desenvolvimento de Sistemas - 2ª Fase"},{"id":14,"nome":"Técnico em Desenvolvimento de Sistemas - 3ª Fase"}],"servidores":[{"id":2,"siape":"2222222","nome":"Professor Exemplo","cargo":"Professor"},{"id":3,"siape":"4343434","nome":"Coordenador Exemplo","cargo":"Coordenador de Curso"},{"id":4,"siape":"7654321","nome":"Equipe Pedagógica","cargo":"Equipe Pedagógica/NAE"},{"id":8,"siape":"1010101","nome":"Carlos Silva","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":9,"nome":"Carlos Henrique Souza","matricula":"202520806003"},{"id":10,"nome":"Maria Eduarda Oliveira","matricula":"202520806004"},{"id":11,"nome":"Lucas Mendes Costa","matricula":"202520806005"},{"id":8,"nome":"João Pedro Silva","matricula":"202520806002"},{"id":21,"nome":"Ester Machado","matricula":"202610806008"},{"id":16,"nome":"Camila Dias Santos","matricula":"202610806003"},{"id":1,"nome":"Otávio Brandão","matricula":"202510806001"},{"id":2,"nome":"Yasmin Carvalho","matricula":"202510806002"},{"id":5,"nome":"Murilo Teles","matricula":"202510806005"}],"demandas":[],"deliberacoes":[{"id":9,"conselho_id":4,"aluno_id":9,"turma_id":3,"alteracoes_realizadas":"Reprovado em Banco de Dados (4,2). Promovido à 3ª fase com dependência em Banco de Dados em 2026.2.","data_registro":"2026-07-08T12:30:00.000Z"},{"id":10,"conselho_id":4,"aluno_id":10,"turma_id":3,"alteracoes_realizadas":"Aprovada. Abonadas 6 horas-aula de Banco de Dados (atestado médico).","data_registro":"2026-07-08T12:45:00.000Z"},{"id":11,"conselho_id":4,"aluno_id":11,"turma_id":3,"alteracoes_realizadas":"Aprovado pelo conselho: média de Banco de Dados retificada para 6,0, considerando a evolução no 2º bimestre. O encaminhamento de frequência continua.","data_registro":"2026-07-08T13:05:00.000Z"},{"id":12,"conselho_id":4,"aluno_id":8,"turma_id":3,"alteracoes_realizadas":"Aprovado. Média de Programação Web retificada de 5,5 para 6,0.","data_registro":"2026-07-08T13:12:00.000Z"},{"id":13,"conselho_id":4,"aluno_id":21,"turma_id":2,"alteracoes_realizadas":"Aprovada. Média de Matemática Aplicada à Computação retificada de 5,6 para 6,0, considerando a recuperação paralela.","data_registro":"2026-07-08T13:20:00.000Z"},{"id":14,"conselho_id":4,"aluno_id":16,"turma_id":2,"alteracoes_realizadas":"Aprovada. Acompanhamento psicológico concluído com bons resultados.","data_registro":"2026-07-08T13:30:00.000Z"},{"id":15,"conselho_id":4,"aluno_id":1,"turma_id":14,"alteracoes_realizadas":"Aprovado. Concluiu o curso.","data_registro":"2026-07-08T13:40:00.000Z"},{"id":16,"conselho_id":4,"aluno_id":2,"turma_id":14,"alteracoes_realizadas":"Aprovada com destaque. Concluiu o curso; projeto final indicado para a mostra de trabalhos.","data_registro":"2026-07-08T13:45:00.000Z"},{"id":17,"conselho_id":4,"aluno_id":5,"turma_id":14,"alteracoes_realizadas":"Reprovado em Engenharia de Software (4,5). Cursará a disciplina em dependência em 2026.2 para concluir o curso.","data_registro":"2026-07-08T13:55:00.000Z"}],"retificacoes":[{"media_retificada":6,"media_original":5.6,"aluno":"Ester Machado","matricula":"202610806008","disciplina":"Matemática Aplicada à Computação"},{"media_retificada":6,"media_original":5.5,"aluno":"João Pedro Silva","matricula":"202520806002","disciplina":"Programação Web"},{"media_retificada":6,"media_original":5.6,"aluno":"Lucas Mendes Costa","matricula":"202520806005","disciplina":"Banco de Dados"}],"abonos":[{"horas":6,"tipo":"Atestado Médico","fundamentacao":"Atestado de 3 dias (procedimento cirúrgico) entregue à coordenação.","aluno":"Maria Eduarda Oliveira","matricula":"202520806004","disciplina":"Banco de Dados"}],"coordenacao":[{"turma_id":2,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2026.1"},{"turma_id":3,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2026.1"},{"turma_id":14,"curso":"Técnico em Desenvolvimento de Sistemas","coordenador_id":3,"coordenador":"Coordenador Exemplo","periodo":"2026.1"}],"matriculados":[[2,9],[3,6],[14,6]],"riscosPorTurma":[[2,[{"id":21,"matricula":"202610806008","nome":"Ester Machado","turma":"Técnico em Desenvolvimento de Sistemas - 1ª Fase","media":5.9,"infrequencia":11,"risco":"medio","fatores":["Baixo rendimento"]}]],[3,[{"id":9,"matricula":"202520806003","nome":"Carlos Henrique Souza","turma":"Técnico em Desenvolvimento de Sistemas - 2ª Fase","media":5.3,"infrequencia":16,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]},{"id":11,"matricula":"202520806005","nome":"Lucas Mendes Costa","turma":"Técnico em Desenvolvimento de Sistemas - 2ª Fase","media":5.8,"infrequencia":23,"risco":"alto","fatores":["Baixo rendimento","Risco alto de evasão"]}]],[14,[{"id":5,"matricula":"202510806005","nome":"Murilo Teles","turma":"Técnico em Desenvolvimento de Sistemas - 3ª Fase","media":5.3,"infrequencia":16,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]}]]]}', 'eefdbf8c50e8c430380487dc7417b84897172bc15e7455f1c9c559811e4efb51', '2026-07-08 10:35:00', 3),
  (5, '{"conselho":{"id":5,"nome":"Conselho Final — Mecatrônica 2026.1","tipo":2,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2026-06-20T14:00:00.000Z","data_realizacao":"2026-07-10T17:00:00.000Z","turmaIds":[4,16],"servidores":[{"usuarioId":5,"presente":true},{"usuarioId":9,"presente":true},{"usuarioId":12,"presente":true},{"usuarioId":14,"presente":true}]},"registro":{"inicio":"2026-07-10T17:00:00.000Z","encerramento":"2026-07-10T18:35:00.000Z","responsavel":{"id":5,"nome":"Marcos Teixeira"}},"encaminhamentos":[],"numeroAta":6,"campus":null,"turmas":[{"id":4,"nome":"Técnico em Mecatrônica - 1ª Fase"},{"id":16,"nome":"Técnico em Mecatrônica - 2ª Fase"}],"servidores":[{"id":5,"siape":"5555555","nome":"Marcos Teixeira","cargo":"Coordenador de Curso"},{"id":9,"siape":"1111111","nome":"Ana Souza","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":37,"nome":"Beatriz Oliveira","matricula":"202610807002"},{"id":40,"nome":"Pedro Henrique Dias","matricula":"202610807005"},{"id":34,"nome":"João Victor Prado","matricula":"202520807005"}],"demandas":[],"deliberacoes":[{"id":23,"conselho_id":5,"aluno_id":37,"turma_id":4,"alteracoes_realizadas":"Reprovada em Eletrônica Digital (4,4). Promovida à 2ª fase com dependência em Eletrônica Digital.","data_registro":"2026-07-10T17:20:00.000Z"},{"id":24,"conselho_id":5,"aluno_id":40,"turma_id":4,"alteracoes_realizadas":"Aprovado. Abonadas 4 horas-aula de Matemática Aplicada (serviço militar).","data_registro":"2026-07-10T17:30:00.000Z"},{"id":25,"conselho_id":5,"aluno_id":34,"turma_id":16,"alteracoes_realizadas":"Aprovado. Abonadas 6 horas-aula de Hidráulica e Pneumática (atestado médico).","data_registro":"2026-07-10T17:45:00.000Z"}],"retificacoes":[],"abonos":[{"horas":6,"tipo":"Atestado Médico","fundamentacao":"Atestado de 3 dias (fratura no punho).","aluno":"João Victor Prado","matricula":"202520807005","disciplina":"Hidráulica e Pneumática"},{"horas":4,"tipo":"Serviço Militar","fundamentacao":"Convocação para apresentação ao Tiro de Guerra.","aluno":"Pedro Henrique Dias","matricula":"202610807005","disciplina":"Matemática Aplicada"}],"coordenacao":[{"turma_id":4,"curso":"Técnico em Mecatrônica","coordenador_id":5,"coordenador":"Marcos Teixeira","periodo":"2026.1"},{"turma_id":16,"curso":"Técnico em Mecatrônica","coordenador_id":5,"coordenador":"Marcos Teixeira","periodo":"2026.1"}],"matriculados":[[4,6],[16,5]],"riscosPorTurma":[[4,[{"id":39,"matricula":"202610807004","nome":"Amanda Martins","turma":"Técnico em Mecatrônica - 1ª Fase","media":6.6,"infrequencia":17,"risco":"medio","fatores":["Baixa frequência"]},{"id":37,"matricula":"202610807002","nome":"Beatriz Oliveira","turma":"Técnico em Mecatrônica - 1ª Fase","media":5.5,"infrequencia":11,"risco":"medio","fatores":["Baixo rendimento"]},{"id":41,"matricula":"202610807006","nome":"Matheus Ribeiro","turma":"Técnico em Mecatrônica - 1ª Fase","media":5.6,"infrequencia":15,"risco":"medio","fatores":["Baixo rendimento"]}]],[16,[{"id":32,"matricula":"202520807003","nome":"Arthur Nascimento","turma":"Técnico em Mecatrônica - 2ª Fase","media":5.9,"infrequencia":15,"risco":"medio","fatores":["Baixo rendimento"]}]]]}', 'cedd0e22b57372b637f444a36f43d1b3d503a7185be3accbf926d37740e2cfbc', '2026-07-10 15:35:00', 5),
  (7, '{"conselho":{"id":7,"nome":"Conselho Intermediário — Mecatrônica 2026.2","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2026-10-20T17:00:00.000Z","data_realizacao":null,"turmaIds":[8,9],"servidores":[{"usuarioId":5,"presente":true},{"usuarioId":9,"presente":true},{"usuarioId":12,"presente":true},{"usuarioId":14,"presente":true},{"usuarioId":16,"presente":false}]},"registro":{"inicio":"2026-10-20T17:00:00.000Z","encerramento":"2026-10-20T18:35:00.000Z","responsavel":{"id":5,"nome":"Marcos Teixeira"}},"encaminhamentos":[{"titulo":"Conflito entre o trabalho e o horário das aulas","categoria":"Questões socioeconômicas","status":"em-andamento","urgente":false,"prazo":"2026-12-18","aluno":"Amanda Martins","matricula":"202610807004","responsavel":"Lucas Martins"},{"titulo":"Monitoria de Eletrônica Digital","categoria":"Dificuldade de aprendizagem","status":"em-andamento","urgente":false,"prazo":"2026-11-30","aluno":"Beatriz Oliveira","matricula":"202610807002","responsavel":"Ana Souza"},{"titulo":"Monitoria de Eletrônica Digital","categoria":"Dificuldade de aprendizagem","status":"em-andamento","urgente":false,"prazo":"2026-12-04","aluno":"Bernardo Siqueira","matricula":"202620807008","responsavel":"Ana Souza"}],"numeroAta":9,"campus":null,"turmas":[{"id":8,"nome":"Técnico em Mecatrônica - 1ª Fase"},{"id":9,"nome":"Técnico em Mecatrônica - 2ª Fase"}],"servidores":[{"id":5,"siape":"5555555","nome":"Marcos Teixeira","cargo":"Coordenador de Curso"},{"id":9,"siape":"1111111","nome":"Ana Souza","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":43,"nome":"Sophia Barbosa","matricula":"202620807002"},{"id":38,"nome":"Rodrigo Silva","matricula":"202610807003"}],"demandas":[{"id":13,"conselho_id":7,"turma_id":8,"aluno_representante_id":43,"sintese_diagnostico":"Boa turma; a maior dificuldade é Eletrônica Digital.","pontos_positivos":["Boa infraestrutura da sala","Bom relacionamento entre os alunos"],"dificuldades_apontadas":["Conteúdo muito difícil"],"registros_observacoes":null,"demandasGerais":[{"id":13,"situacao":"Bancada 3 do laboratório de eletrônica com a fonte queimada","gravidade":"urgente"}]},{"id":14,"conselho_id":7,"turma_id":9,"aluno_representante_id":38,"sintese_diagnostico":"Rendimento bom; Amanda acumula faltas por conflito com o horário de trabalho.","pontos_positivos":["Facilidade de aprendizagem"],"dificuldades_apontadas":["Alta taxa de faltas","Dificuldades socioeconômicas"],"registros_observacoes":null,"demandasGerais":[{"id":14,"situacao":"Aluna trabalhadora sem auxílio permanência","gravidade":"critica"}]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":8,"curso":"Técnico em Mecatrônica","coordenador_id":5,"coordenador":"Marcos Teixeira","periodo":"2026.2"},{"turma_id":9,"curso":"Técnico em Mecatrônica","coordenador_id":5,"coordenador":"Marcos Teixeira","periodo":"2026.2"}],"matriculados":[[8,9],[9,6]],"riscosPorTurma":[[8,[{"id":37,"matricula":"202610807002","nome":"Beatriz Oliveira","turma":"Técnico em Mecatrônica - 1ª Fase","media":5.1,"infrequencia":14,"risco":"medio","fatores":["Baixo rendimento"]},{"id":49,"matricula":"202620807008","nome":"Bernardo Siqueira","turma":"Técnico em Mecatrônica - 1ª Fase","media":5.2,"infrequencia":17,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]},{"id":45,"matricula":"202620807004","nome":"Enzo Gabriel Ramos","turma":"Técnico em Mecatrônica - 1ª Fase","media":5.9,"infrequencia":14.5,"risco":"medio","fatores":["Baixo rendimento"]},{"id":44,"matricula":"202620807003","nome":"Lara Carvalho","turma":"Técnico em Mecatrônica - 1ª Fase","media":5.9,"infrequencia":13,"risco":"medio","fatores":["Baixo rendimento"]}]],[9,[{"id":39,"matricula":"202610807004","nome":"Amanda Martins","turma":"Técnico em Mecatrônica - 2ª Fase","media":6.1,"infrequencia":22.5,"risco":"alto","fatores":["Risco alto de evasão"]}]]]}', '043ff549d3094a594eb5488893471614cb1f1ecea0e0e3b3e3edbd0bcb6bc65a', '2026-10-20 15:35:00', 5),
  (9, '{"conselho":{"id":9,"nome":"Conselho Intermediário — Administração 2026.2","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2026-10-14T18:00:00.000Z","data_realizacao":null,"turmaIds":[10,11],"servidores":[{"usuarioId":4,"presente":true},{"usuarioId":6,"presente":false},{"usuarioId":10,"presente":true},{"usuarioId":13,"presente":true},{"usuarioId":16,"presente":true}]},"registro":{"inicio":"2026-10-14T18:00:00.000Z","encerramento":"2026-10-14T19:35:00.000Z","responsavel":{"id":4,"nome":"Equipe Pedagógica"}},"encaminhamentos":[{"titulo":"Busca ativa: ausente desde setembro","categoria":"Baixa frequência","status":"em-andamento","urgente":true,"prazo":"2026-10-30","aluno":"Laura Cardoso","matricula":"202620808004","responsavel":"Lucas Martins"},{"titulo":"Faltas frequentes em Gestão de Pessoas","categoria":"Baixa frequência","status":"em-andamento","urgente":false,"prazo":"2026-11-27","aluno":"Viviane Sales","matricula":"202610808007","responsavel":"Lucas Martins"}],"numeroAta":8,"campus":null,"turmas":[{"id":10,"nome":"Técnico em Administração - 1ª Fase"},{"id":11,"nome":"Técnico em Administração - 2ª Fase"}],"servidores":[{"id":4,"siape":"7654321","nome":"Equipe Pedagógica","cargo":"Equipe Pedagógica/NAE"},{"id":6,"siape":"6666666","nome":"Patrícia Nunes","cargo":"Coordenador de Curso"},{"id":10,"siape":"1212121","nome":"Roberto Santos","cargo":"Professor"},{"id":13,"siape":"2020202","nome":"Beatriz Antunes","cargo":"Professor"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":56,"nome":"Alice Ferreira","matricula":"202620808002"},{"id":63,"nome":"Mariana Freitas","matricula":"202610808001"}],"demandas":[{"id":11,"conselho_id":9,"turma_id":10,"aluno_representante_id":56,"sintese_diagnostico":"Turma heterogênea; uma aluna não comparece desde setembro.","pontos_positivos":["Boa didática dos professores"],"dificuldades_apontadas":["Alta taxa de faltas"],"registros_observacoes":null,"demandasGerais":[{"id":12,"situacao":"Aluna sem contato com a escola há mais de 30 dias","gravidade":"critica"}]},{"id":12,"conselho_id":9,"turma_id":11,"aluno_representante_id":63,"sintese_diagnostico":"Rendimento bom no geral, com dificuldade em Administração Financeira.","pontos_positivos":["Alta participação nas aulas","Bom relacionamento entre os alunos"],"dificuldades_apontadas":["Dificuldades com atividades avaliativas"],"registros_observacoes":"Sugerida lista extra de exercícios de matemática financeira.","demandasGerais":[]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":10,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2026.2"},{"turma_id":11,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2026.2"}],"matriculados":[[10,8],[11,8]],"riscosPorTurma":[[10,[{"id":58,"matricula":"202620808004","nome":"Laura Cardoso","turma":"Técnico em Administração - 1ª Fase","media":3.2,"infrequencia":55,"risco":"critico","fatores":["Média muito baixa","Risco alto de evasão"]}]],[11,[{"id":67,"matricula":"202610808005","nome":"Rafaela Machado","turma":"Técnico em Administração - 2ª Fase","media":4.9,"infrequencia":13,"risco":"alto","fatores":["Média baixa"]},{"id":69,"matricula":"202610808007","nome":"Viviane Sales","turma":"Técnico em Administração - 2ª Fase","media":5.9,"infrequencia":19,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]}]]]}', '0cb8b7d7e2f3913c2886f1329d84cbe5bc71104391dde3e9bd47d3bc9038c5bc', '2026-10-14 16:35:00', 4),
  (12, '{"conselho":{"id":12,"nome":"Conselho Intermediário — Mecatrônica 2025.2","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2025-10-15T17:00:00.000Z","data_realizacao":null,"turmaIds":[15],"servidores":[{"usuarioId":5,"presente":true},{"usuarioId":9,"presente":true},{"usuarioId":12,"presente":false},{"usuarioId":14,"presente":true}]},"registro":{"inicio":"2025-10-15T17:00:00.000Z","encerramento":"2025-10-15T18:35:00.000Z","responsavel":{"id":5,"nome":"Marcos Teixeira"}},"encaminhamentos":[{"titulo":"Risco de trancamento por questões financeiras","categoria":"Questões socioeconômicas","status":"finalizado","urgente":false,"prazo":"2025-11-28","aluno":"Kauã Ferraz","matricula":"202520807006","responsavel":"Lucas Martins"}],"numeroAta":3,"campus":null,"turmas":[{"id":15,"nome":"Técnico em Mecatrônica - 1ª Fase"}],"servidores":[{"id":5,"siape":"5555555","nome":"Marcos Teixeira","cargo":"Coordenador de Curso"},{"id":9,"siape":"1111111","nome":"Ana Souza","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":31,"nome":"Lívia Monteiro","matricula":"202520807002"}],"demandas":[{"id":4,"conselho_id":12,"turma_id":15,"aluno_representante_id":31,"sintese_diagnostico":"Primeira turma no novo laboratório de Mecatrônica. Kauã cogita trancar por questões financeiras.","pontos_positivos":["Boa infraestrutura da sala","Facilidade de aprendizagem"],"dificuldades_apontadas":["Dificuldades socioeconômicas"],"registros_observacoes":null,"demandasGerais":[{"id":4,"situacao":"Aluno com risco de trancamento por motivo financeiro","gravidade":"urgente"}]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":15,"curso":"Técnico em Mecatrônica","coordenador_id":5,"coordenador":"Marcos Teixeira","periodo":"2025.2"}],"matriculados":[[15,6]],"riscosPorTurma":[[15,[]]]}', '4938d0198441fd55bc59ff174ff62013262c280622ef119c616a212144dee4b5', '2025-10-15 15:35:00', 5),
  (13, '{"conselho":{"id":13,"nome":"Conselho Final — Mecatrônica 2025.2","tipo":2,"status":"encerrado","conselho_origem_id":12,"data_criacao":"2025-10-27T12:00:00.000Z","data_realizacao":"2025-12-15T17:00:00.000Z","turmaIds":[15],"servidores":[{"usuarioId":5,"presente":true},{"usuarioId":9,"presente":true},{"usuarioId":12,"presente":false},{"usuarioId":14,"presente":true}]},"registro":{"inicio":"2025-12-15T17:00:00.000Z","encerramento":"2025-12-15T18:35:00.000Z","responsavel":{"id":5,"nome":"Marcos Teixeira"}},"encaminhamentos":[],"numeroAta":6,"campus":null,"turmas":[{"id":15,"nome":"Técnico em Mecatrônica - 1ª Fase"}],"servidores":[{"id":5,"siape":"5555555","nome":"Marcos Teixeira","cargo":"Coordenador de Curso"},{"id":9,"siape":"1111111","nome":"Ana Souza","cargo":"Professor"},{"id":12,"siape":"1919191","nome":"Rafael Moreira","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":31,"nome":"Lívia Monteiro","matricula":"202520807002"},{"id":35,"nome":"Kauã Ferraz","matricula":"202520807006"}],"demandas":[],"deliberacoes":[{"id":7,"conselho_id":13,"aluno_id":31,"turma_id":15,"alteracoes_realizadas":"Aprovada com destaque em todas as disciplinas.","data_registro":"2025-12-15T17:20:00.000Z"},{"id":8,"conselho_id":13,"aluno_id":35,"turma_id":15,"alteracoes_realizadas":"Aprovado. Informou que vai trancar 2026.1 para trabalhar; orientado sobre a rematrícula em 2026.2.","data_registro":"2025-12-15T17:35:00.000Z"}],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":15,"curso":"Técnico em Mecatrônica","coordenador_id":5,"coordenador":"Marcos Teixeira","periodo":"2025.2"}],"matriculados":[[15,6]],"riscosPorTurma":[[15,[]]]}', '79013c83659e6ed63179321967af1deca1a5e8b1836cfda6d7acfb0c787d4e0e', '2025-12-15 15:35:00', 5),
  (14, '{"conselho":{"id":14,"nome":"Conselho Intermediário — Administração 2025.2","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2025-10-09T18:00:00.000Z","data_realizacao":null,"turmaIds":[18],"servidores":[{"usuarioId":6,"presente":true},{"usuarioId":10,"presente":true},{"usuarioId":13,"presente":true},{"usuarioId":16,"presente":true}]},"registro":{"inicio":"2025-10-09T18:00:00.000Z","encerramento":"2025-10-09T19:35:00.000Z","responsavel":{"id":6,"nome":"Patrícia Nunes"}},"encaminhamentos":[],"numeroAta":2,"campus":null,"turmas":[{"id":18,"nome":"Técnico em Administração - 1ª Fase"}],"servidores":[{"id":6,"siape":"6666666","nome":"Patrícia Nunes","cargo":"Coordenador de Curso"},{"id":10,"siape":"1212121","nome":"Roberto Santos","cargo":"Professor"},{"id":13,"siape":"2020202","nome":"Beatriz Antunes","cargo":"Professor"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":50,"nome":"Priscila Duarte","matricula":"202520808001"}],"demandas":[{"id":3,"conselho_id":14,"turma_id":18,"aluno_representante_id":50,"sintese_diagnostico":"Turma participativa, com dificuldade nos cálculos de Contabilidade.","pontos_positivos":["Alta participação nas aulas"],"dificuldades_apontadas":["Conteúdo muito difícil"],"registros_observacoes":"Professores sugerem revisar matemática básica no início das aulas.","demandasGerais":[]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":18,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2025.2"}],"matriculados":[[18,5]],"riscosPorTurma":[[18,[]]]}', '971d71f5b421d33487f0cf461d9dcff9109c1e5f963f5f72bbb4f9632e68686b', '2025-10-09 16:35:00', 6),
  (15, '{"conselho":{"id":15,"nome":"Conselho Final — Administração 2025.2","tipo":2,"status":"encerrado","conselho_origem_id":14,"data_criacao":"2025-10-21T13:00:00.000Z","data_realizacao":"2025-12-11T18:00:00.000Z","turmaIds":[18],"servidores":[{"usuarioId":6,"presente":true},{"usuarioId":10,"presente":true},{"usuarioId":13,"presente":true},{"usuarioId":16,"presente":true}]},"registro":{"inicio":"2025-12-11T18:00:00.000Z","encerramento":"2025-12-11T19:35:00.000Z","responsavel":{"id":6,"nome":"Patrícia Nunes"}},"encaminhamentos":[],"numeroAta":4,"campus":null,"turmas":[{"id":18,"nome":"Técnico em Administração - 1ª Fase"}],"servidores":[{"id":6,"siape":"6666666","nome":"Patrícia Nunes","cargo":"Coordenador de Curso"},{"id":10,"siape":"1212121","nome":"Roberto Santos","cargo":"Professor"},{"id":13,"siape":"2020202","nome":"Beatriz Antunes","cargo":"Professor"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":51,"nome":"Fábio Rezende","matricula":"202520808002"},{"id":52,"nome":"Sabrina Lopes","matricula":"202520808003"}],"demandas":[],"deliberacoes":[{"id":1,"conselho_id":15,"aluno_id":51,"turma_id":18,"alteracoes_realizadas":"Aprovado. Média de Contabilidade Básica retificada de 5,8 para 6,0.","data_registro":"2025-12-11T18:20:00.000Z"},{"id":2,"conselho_id":15,"aluno_id":52,"turma_id":18,"alteracoes_realizadas":"Aprovada. Manter o apoio em matemática financeira na 2ª fase.","data_registro":"2025-12-11T18:35:00.000Z"}],"retificacoes":[{"media_retificada":6,"media_original":5.8,"aluno":"Fábio Rezende","matricula":"202520808002","disciplina":"Contabilidade Básica"}],"abonos":[],"coordenacao":[{"turma_id":18,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2025.2"}],"matriculados":[[18,5]],"riscosPorTurma":[[18,[]]]}', '42d8873cc9ca1dee710e35e6da2decd0448dbd528a93144a1d37ab72c7f3d239', '2025-12-11 16:35:00', 6),
  (16, '{"conselho":{"id":16,"nome":"Conselho Intermediário — Administração 2026.1","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2026-04-22T18:00:00.000Z","data_realizacao":null,"turmaIds":[19,20],"servidores":[{"usuarioId":4,"presente":true},{"usuarioId":6,"presente":true},{"usuarioId":10,"presente":true},{"usuarioId":13,"presente":true},{"usuarioId":16,"presente":false},{"usuarioId":21,"presente":true}]},"registro":{"inicio":"2026-04-22T18:00:00.000Z","encerramento":"2026-04-22T19:35:00.000Z","responsavel":{"id":6,"nome":"Patrícia Nunes"}},"encaminhamentos":[{"titulo":"Busca ativa: ausente desde abril","categoria":"Baixa frequência","status":"finalizado","urgente":true,"prazo":"2026-05-15","aluno":"Elaine Cordeiro","matricula":"202520808005","responsavel":"Lucas Martins"},{"titulo":"Monitoria de matemática financeira","categoria":"Dificuldade de aprendizagem","status":"finalizado","urgente":false,"prazo":"2026-06-19","aluno":"Sabrina Lopes","matricula":"202520808003","responsavel":"Mariana Costa"}],"numeroAta":2,"campus":null,"turmas":[{"id":19,"nome":"Técnico em Administração - 2ª Fase"},{"id":20,"nome":"Técnico em Administração - 1ª Fase"}],"servidores":[{"id":4,"siape":"7654321","nome":"Equipe Pedagógica","cargo":"Equipe Pedagógica/NAE"},{"id":6,"siape":"6666666","nome":"Patrícia Nunes","cargo":"Coordenador de Curso"},{"id":10,"siape":"1212121","nome":"Roberto Santos","cargo":"Professor"},{"id":13,"siape":"2020202","nome":"Beatriz Antunes","cargo":"Professor"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"},{"id":21,"siape":"2424242","nome":"Paulo Vidal","cargo":"Professor"}],"alunos":[{"id":63,"nome":"Mariana Freitas","matricula":"202610808001"},{"id":53,"nome":"Marcelo Antunes","matricula":"202520808004"}],"demandas":[{"id":8,"conselho_id":16,"turma_id":20,"aluno_representante_id":63,"sintese_diagnostico":"Turma nova e engajada; Rafaela tem dificuldade em Contabilidade.","pontos_positivos":["Facilidade de aprendizagem","Boa didática dos professores"],"dificuldades_apontadas":["Conteúdo muito difícil"],"registros_observacoes":null,"demandasGerais":[{"id":9,"situacao":"Sala 12 sem ventilação adequada","gravidade":"urgente"}]},{"id":9,"conselho_id":16,"turma_id":19,"aluno_representante_id":53,"sintese_diagnostico":"Turma concluinte. Uma aluna não comparece desde abril e outra tem dificuldade em Administração Financeira.","pontos_positivos":["Bom relacionamento entre os alunos"],"dificuldades_apontadas":["Alta taxa de faltas","Dificuldades com atividades avaliativas"],"registros_observacoes":null,"demandasGerais":[{"id":10,"situacao":"Aluna sem comparecer desde abril","gravidade":"critica"}]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":19,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2026.1"},{"turma_id":20,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2026.1"}],"matriculados":[[19,4],[20,7]],"riscosPorTurma":[[19,[{"id":52,"matricula":"202520808003","nome":"Sabrina Lopes","turma":"Técnico em Administração - 2ª Fase","media":5.4,"infrequencia":14,"risco":"medio","fatores":["Baixo rendimento"]}]],[20,[{"id":67,"matricula":"202610808005","nome":"Rafaela Machado","turma":"Técnico em Administração - 1ª Fase","media":5.8,"infrequencia":11,"risco":"medio","fatores":["Baixo rendimento"]}]]]}', '52b6a9f370446f3ceb3eaee2b28e9c1a8e6cf2299fa7dbaa66854920f5bcf344', '2026-04-22 16:35:00', 6),
  (17, '{"conselho":{"id":17,"nome":"Conselho Final — Administração 2026.1","tipo":2,"status":"encerrado","conselho_origem_id":16,"data_criacao":"2026-05-06T13:00:00.000Z","data_realizacao":"2026-07-09T18:00:00.000Z","turmaIds":[19,20],"servidores":[{"usuarioId":4,"presente":true},{"usuarioId":6,"presente":true},{"usuarioId":10,"presente":true},{"usuarioId":13,"presente":false},{"usuarioId":16,"presente":true},{"usuarioId":21,"presente":true}]},"registro":{"inicio":"2026-07-09T18:00:00.000Z","encerramento":"2026-07-09T19:35:00.000Z","responsavel":{"id":6,"nome":"Patrícia Nunes"}},"encaminhamentos":[],"numeroAta":5,"campus":null,"turmas":[{"id":19,"nome":"Técnico em Administração - 2ª Fase"},{"id":20,"nome":"Técnico em Administração - 1ª Fase"}],"servidores":[{"id":4,"siape":"7654321","nome":"Equipe Pedagógica","cargo":"Equipe Pedagógica/NAE"},{"id":6,"siape":"6666666","nome":"Patrícia Nunes","cargo":"Coordenador de Curso"},{"id":10,"siape":"1212121","nome":"Roberto Santos","cargo":"Professor"},{"id":13,"siape":"2020202","nome":"Beatriz Antunes","cargo":"Professor"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"},{"id":21,"siape":"2424242","nome":"Paulo Vidal","cargo":"Professor"}],"alunos":[{"id":50,"nome":"Priscila Duarte","matricula":"202520808001"},{"id":52,"nome":"Sabrina Lopes","matricula":"202520808003"},{"id":54,"nome":"Elaine Cordeiro","matricula":"202520808005"},{"id":67,"nome":"Rafaela Machado","matricula":"202610808005"},{"id":64,"nome":"Bruno Marques","matricula":"202610808002"}],"demandas":[],"deliberacoes":[{"id":18,"conselho_id":17,"aluno_id":50,"turma_id":19,"alteracoes_realizadas":"Aprovada. Concluiu o curso.","data_registro":"2026-07-09T18:15:00.000Z"},{"id":19,"conselho_id":17,"aluno_id":52,"turma_id":19,"alteracoes_realizadas":"Reprovada em Administração Financeira (4,1). Cursará a disciplina em dependência em 2026.2 para concluir o curso.","data_registro":"2026-07-09T18:30:00.000Z"},{"id":20,"conselho_id":17,"aluno_id":54,"turma_id":19,"alteracoes_realizadas":"Desistente desde abril, com a matrícula encerrada. Sem avaliação final.","data_registro":"2026-07-09T18:40:00.000Z"},{"id":21,"conselho_id":17,"aluno_id":67,"turma_id":20,"alteracoes_realizadas":"Aprovada. Média de Contabilidade Básica retificada de 5,4 para 6,0, considerando a evolução nas listas.","data_registro":"2026-07-09T18:55:00.000Z"},{"id":22,"conselho_id":17,"aluno_id":64,"turma_id":20,"alteracoes_realizadas":"Aprovado. Abonadas 2 horas-aula de Comunicação Empresarial (luto).","data_registro":"2026-07-09T19:05:00.000Z"}],"retificacoes":[{"media_retificada":6,"media_original":5.4,"aluno":"Rafaela Machado","matricula":"202610808005","disciplina":"Contabilidade Básica"}],"abonos":[{"horas":2,"tipo":"Luto","fundamentacao":"Falecimento do avô; certidão de óbito entregue à secretaria.","aluno":"Bruno Marques","matricula":"202610808002","disciplina":"Comunicação Empresarial"}],"coordenacao":[{"turma_id":19,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2026.1"},{"turma_id":20,"curso":"Técnico em Administração","coordenador_id":6,"coordenador":"Patrícia Nunes","periodo":"2026.1"}],"matriculados":[[19,4],[20,7]],"riscosPorTurma":[[19,[{"id":52,"matricula":"202520808003","nome":"Sabrina Lopes","turma":"Técnico em Administração - 2ª Fase","media":5.4,"infrequencia":14,"risco":"medio","fatores":["Baixo rendimento"]}]],[20,[{"id":67,"matricula":"202610808005","nome":"Rafaela Machado","turma":"Técnico em Administração - 1ª Fase","media":5.8,"infrequencia":11,"risco":"medio","fatores":["Baixo rendimento"]}]]]}', '08fbe0003c09726eccfb2da6630744eaeb613902497c1a154652398189c9bdc6', '2026-07-09 16:35:00', 6),
  (18, '{"conselho":{"id":18,"nome":"Conselho Intermediário — Enfermagem 2026.1","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2026-04-28T17:00:00.000Z","data_realizacao":null,"turmaIds":[21],"servidores":[{"usuarioId":7,"presente":true},{"usuarioId":11,"presente":true},{"usuarioId":14,"presente":true},{"usuarioId":20,"presente":true},{"usuarioId":22,"presente":false}]},"registro":{"inicio":"2026-04-28T17:00:00.000Z","encerramento":"2026-04-28T18:35:00.000Z","responsavel":{"id":7,"nome":"Helena Prado"}},"encaminhamentos":[{"titulo":"Acompanhamento de rendimento e frequência","categoria":"Desempenho acadêmico","status":"em-andamento","urgente":true,"prazo":"2026-08-31","aluno":"Wesley Tavares","matricula":"202610809006","responsavel":"Tatiane Moura"}],"numeroAta":3,"campus":null,"turmas":[{"id":21,"nome":"Técnico em Enfermagem - 1ª Fase"}],"servidores":[{"id":7,"siape":"7777777","nome":"Helena Prado","cargo":"Coordenador de Curso"},{"id":11,"siape":"1313131","nome":"Juliana Lima","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"},{"id":20,"siape":"2323232","nome":"Simone Batista","cargo":"Professor"},{"id":22,"siape":"2525252","nome":"Tatiane Moura","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":72,"nome":"Clara Peixoto","matricula":"202610809003"}],"demandas":[{"id":10,"conselho_id":18,"turma_id":21,"aluno_representante_id":72,"sintese_diagnostico":"Turma dedicada; Wesley acumula faltas e notas baixas em Anatomia.","pontos_positivos":["Alta participação nas aulas","Boa didática dos professores"],"dificuldades_apontadas":["Conteúdo muito difícil","Alta taxa de faltas"],"registros_observacoes":"Laboratório de anatomia aberto também às sextas para estudo.","demandasGerais":[{"id":11,"situacao":"Faltam modelos anatômicos para as aulas práticas","gravidade":"nao-urgente"}]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":21,"curso":"Técnico em Enfermagem","coordenador_id":7,"coordenador":"Helena Prado","periodo":"2026.1"}],"matriculados":[[21,6]],"riscosPorTurma":[[21,[{"id":75,"matricula":"202610809006","nome":"Wesley Tavares","turma":"Técnico em Enfermagem - 1ª Fase","media":5.6,"infrequencia":18,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]}]]]}', 'cdabad0d2abba8070578c363e92b7749caf9f19a18c339f61a4f0bcf7789f87c', '2026-04-28 15:35:00', 7),
  (19, '{"conselho":{"id":19,"nome":"Conselho Final — Enfermagem 2026.1","tipo":2,"status":"encerrado","conselho_origem_id":18,"data_criacao":"2026-05-12T12:00:00.000Z","data_realizacao":"2026-07-13T13:00:00.000Z","turmaIds":[21],"servidores":[{"usuarioId":7,"presente":true},{"usuarioId":11,"presente":true},{"usuarioId":14,"presente":true},{"usuarioId":20,"presente":true},{"usuarioId":22,"presente":true}]},"registro":{"inicio":"2026-07-13T13:00:00.000Z","encerramento":"2026-07-13T14:35:00.000Z","responsavel":{"id":7,"nome":"Helena Prado"}},"encaminhamentos":[],"numeroAta":7,"campus":null,"turmas":[{"id":21,"nome":"Técnico em Enfermagem - 1ª Fase"}],"servidores":[{"id":7,"siape":"7777777","nome":"Helena Prado","cargo":"Coordenador de Curso"},{"id":11,"siape":"1313131","nome":"Juliana Lima","cargo":"Professor"},{"id":14,"siape":"1414141","nome":"Mariana Costa","cargo":"Equipe Pedagógica/NAE"},{"id":20,"siape":"2323232","nome":"Simone Batista","cargo":"Professor"},{"id":22,"siape":"2525252","nome":"Tatiane Moura","cargo":"Equipe Pedagógica/NAE"}],"alunos":[{"id":75,"nome":"Wesley Tavares","matricula":"202610809006"},{"id":71,"nome":"Samuel Pacheco","matricula":"202610809002"},{"id":73,"nome":"Rogério Vasconcelos","matricula":"202610809004"}],"demandas":[],"deliberacoes":[{"id":26,"conselho_id":19,"aluno_id":75,"turma_id":21,"alteracoes_realizadas":"Aprovado pelo conselho: média de Anatomia retificada de 5,0 para 6,0. Segue em acompanhamento com o NAE em 2026.2.","data_registro":"2026-07-13T13:20:00.000Z"},{"id":27,"conselho_id":19,"aluno_id":71,"turma_id":21,"alteracoes_realizadas":"Aprovado. Atenção à frequência em Anatomia na próxima fase.","data_registro":"2026-07-13T13:35:00.000Z"},{"id":28,"conselho_id":19,"aluno_id":73,"turma_id":21,"alteracoes_realizadas":"Aprovado. Abonadas 4 horas-aula de Anatomia (representação discente no colegiado).","data_registro":"2026-07-13T13:45:00.000Z"}],"retificacoes":[{"media_retificada":6,"media_original":5,"aluno":"Wesley Tavares","matricula":"202610809006","disciplina":"Anatomia e Fisiologia Humana"}],"abonos":[{"horas":4,"tipo":"Representação Discente","fundamentacao":"Reuniões do colegiado do curso como representante discente.","aluno":"Rogério Vasconcelos","matricula":"202610809004","disciplina":"Anatomia e Fisiologia Humana"}],"coordenacao":[{"turma_id":21,"curso":"Técnico em Enfermagem","coordenador_id":7,"coordenador":"Helena Prado","periodo":"2026.1"}],"matriculados":[[21,6]],"riscosPorTurma":[[21,[{"id":75,"matricula":"202610809006","nome":"Wesley Tavares","turma":"Técnico em Enfermagem - 1ª Fase","media":5.6,"infrequencia":18,"risco":"medio","fatores":["Baixo rendimento","Baixa frequência"]}]]]}', '256f1bff9ebfe3ceebb842a597927fdaf9cf567f37ec66eefd389f9f1a93fc49', '2026-07-13 11:35:00', 7),
  (20, '{"conselho":{"id":20,"nome":"Conselho Intermediário — Enfermagem Noturno 2026.2","tipo":1,"status":"encerrado","conselho_origem_id":null,"data_criacao":"2026-10-29T22:00:00.000Z","data_realizacao":null,"turmaIds":[23],"servidores":[{"usuarioId":7,"presente":true},{"usuarioId":16,"presente":true},{"usuarioId":20,"presente":true}]},"registro":{"inicio":"2026-10-29T22:00:00.000Z","encerramento":"2026-10-29T23:35:00.000Z","responsavel":{"id":7,"nome":"Helena Prado"}},"encaminhamentos":[{"titulo":"Atrasos por conflito com o horário de trabalho","categoria":"Baixa frequência","status":"em-andamento","urgente":false,"prazo":"2026-12-18","aluno":"Fabiana Rocha","matricula":"202620809013","responsavel":"Lucas Martins"}],"numeroAta":10,"campus":null,"turmas":[{"id":23,"nome":"Técnico em Enfermagem - 1ª Fase - Noturno"}],"servidores":[{"id":7,"siape":"7777777","nome":"Helena Prado","cargo":"Coordenador de Curso"},{"id":16,"siape":"1616161","nome":"Lucas Martins","cargo":"Equipe Pedagógica/NAE"},{"id":20,"siape":"2323232","nome":"Simone Batista","cargo":"Professor"}],"alunos":[{"id":85,"nome":"Rosana Figueiredo","matricula":"202620809010"}],"demandas":[{"id":15,"conselho_id":20,"turma_id":23,"aluno_representante_id":85,"sintese_diagnostico":"Turma noturna, a maioria trabalha durante o dia; atrasos frequentes na primeira aula.","pontos_positivos":["Bom relacionamento entre os alunos","Alta participação nas aulas"],"dificuldades_apontadas":["Alta taxa de faltas","Dificuldades socioeconômicas"],"registros_observacoes":"Avaliar o início da primeira aula às 19h15.","demandasGerais":[{"id":15,"situacao":"Metade da turma chega atrasada à primeira aula","gravidade":"urgente"}]}],"deliberacoes":[],"retificacoes":[],"abonos":[],"coordenacao":[{"turma_id":23,"curso":"Técnico em Enfermagem","coordenador_id":7,"coordenador":"Helena Prado","periodo":"2026.2"}],"matriculados":[[23,6]],"riscosPorTurma":[[23,[{"id":88,"matricula":"202620809013","nome":"Fabiana Rocha","turma":"Técnico em Enfermagem - 1ª Fase - Noturno","media":5.4,"infrequencia":20,"risco":"alto","fatores":["Baixo rendimento","Risco alto de evasão"]}]]]}', '183fb9042c63f222b6da7a19a7040f6e4247d8ae3db87b96772ffc44c7cf5ed0', '2026-10-29 20:35:00', 7);

INSERT IGNORE INTO conselhos_assinaturas (id, conselho_id, usuario_id, assinado_em, hash_documento, codigo_verificacao, endereco_ip, user_agent) VALUES
  (1, 1, 3, '2025-10-08 15:30:00', 'b7d64c7db35184a3fdfff123498bf5558a6d55a9e599098856904e34ceb36929', 'EE2C-79FA-B82D', '10.0.12.13', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2025.2 · Coordenador Exemplo
  (2, 1, 2, '2025-10-08 15:48:00', 'b7d64c7db35184a3fdfff123498bf5558a6d55a9e599098856904e34ceb36929', 'CCA0-0B5F-A42D', '10.0.12.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2025.2 · Professor Exemplo
  (3, 1, 8, '2025-10-08 16:06:00', 'b7d64c7db35184a3fdfff123498bf5558a6d55a9e599098856904e34ceb36929', '609E-5007-B2E6', '10.0.12.18', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2025.2 · Carlos Silva
  (4, 1, 12, '2025-10-08 16:24:00', 'b7d64c7db35184a3fdfff123498bf5558a6d55a9e599098856904e34ceb36929', 'B262-B0B9-3838', '10.0.12.22', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2025.2 · Rafael Moreira
  (5, 1, 4, '2025-10-08 16:42:00', 'b7d64c7db35184a3fdfff123498bf5558a6d55a9e599098856904e34ceb36929', '2353-6F39-129A', '10.0.12.14', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2025.2 · Equipe Pedagógica
  (6, 2, 3, '2025-12-12 11:00:00', '8776cda8b3170547b98b553783a56b2823ef2ec360332d183b3bd77980422464', 'B960-895A-9719', '10.0.12.13', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2025.2 · Coordenador Exemplo
  (7, 2, 2, '2025-12-12 11:18:00', '8776cda8b3170547b98b553783a56b2823ef2ec360332d183b3bd77980422464', 'AF1F-8787-7F61', '10.0.12.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2025.2 · Professor Exemplo
  (8, 2, 8, '2025-12-12 11:36:00', '8776cda8b3170547b98b553783a56b2823ef2ec360332d183b3bd77980422464', '4BE9-72D5-5CF4', '10.0.12.18', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2025.2 · Carlos Silva
  (9, 2, 12, '2025-12-12 11:54:00', '8776cda8b3170547b98b553783a56b2823ef2ec360332d183b3bd77980422464', '6038-1D7B-968E', '10.0.12.22', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2025.2 · Rafael Moreira
  (10, 2, 4, '2025-12-12 12:12:00', '8776cda8b3170547b98b553783a56b2823ef2ec360332d183b3bd77980422464', '3F19-23E4-AEA5', '10.0.12.14', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2025.2 · Equipe Pedagógica
  (11, 3, 3, '2026-04-15 15:30:00', '0bfeaccd01f81b9fccb62f7f88264926a7a583a990c70872b4283264ac23a619', 'E38B-47D5-464B', '10.0.12.13', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2026.1 · Coordenador Exemplo
  (12, 3, 8, '2026-04-15 15:48:00', '0bfeaccd01f81b9fccb62f7f88264926a7a583a990c70872b4283264ac23a619', 'DCBF-1A28-EA97', '10.0.12.18', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2026.1 · Carlos Silva
  (13, 3, 12, '2026-04-15 16:06:00', '0bfeaccd01f81b9fccb62f7f88264926a7a583a990c70872b4283264ac23a619', '59DB-7950-2F5F', '10.0.12.22', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2026.1 · Rafael Moreira
  (14, 3, 14, '2026-04-15 16:24:00', '0bfeaccd01f81b9fccb62f7f88264926a7a583a990c70872b4283264ac23a619', 'E60D-8CC0-D45C', '10.0.12.24', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — TDS 2026.1 · Mariana Costa
  (15, 4, 2, '2026-07-08 11:00:00', 'eefdbf8c50e8c430380487dc7417b84897172bc15e7455f1c9c559811e4efb51', '58DB-C0B2-EFFA', '10.0.12.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2026.1 · Professor Exemplo
  (16, 4, 8, '2026-07-08 11:18:00', 'eefdbf8c50e8c430380487dc7417b84897172bc15e7455f1c9c559811e4efb51', '09B9-21D6-B0B0', '10.0.12.18', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2026.1 · Carlos Silva
  (17, 4, 14, '2026-07-08 11:36:00', 'eefdbf8c50e8c430380487dc7417b84897172bc15e7455f1c9c559811e4efb51', '860B-8AA4-60A3', '10.0.12.24', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — TDS 2026.1 · Mariana Costa
  (18, 5, 5, '2026-07-10 16:00:00', 'cedd0e22b57372b637f444a36f43d1b3d503a7185be3accbf926d37740e2cfbc', '6274-9FF8-6FBD', '10.0.12.15', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Mecatrônica 2026.1 · Marcos Teixeira
  (19, 5, 9, '2026-07-10 16:18:00', 'cedd0e22b57372b637f444a36f43d1b3d503a7185be3accbf926d37740e2cfbc', '2427-AFA5-CAB0', '10.0.12.19', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Mecatrônica 2026.1 · Ana Souza
  (20, 5, 12, '2026-07-10 16:36:00', 'cedd0e22b57372b637f444a36f43d1b3d503a7185be3accbf926d37740e2cfbc', 'DBBE-1E55-629F', '10.0.12.22', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Mecatrônica 2026.1 · Rafael Moreira
  (21, 5, 14, '2026-07-10 16:54:00', 'cedd0e22b57372b637f444a36f43d1b3d503a7185be3accbf926d37740e2cfbc', 'D2D0-F5BA-31F9', '10.0.12.24', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Mecatrônica 2026.1 · Mariana Costa
  (22, 7, 5, '2026-10-20 16:00:00', '043ff549d3094a594eb5488893471614cb1f1ecea0e0e3b3e3edbd0bcb6bc65a', '2465-831F-17BD', '10.0.12.15', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Mecatrônica 2026.2 · Marcos Teixeira
  (23, 7, 9, '2026-10-20 16:18:00', '043ff549d3094a594eb5488893471614cb1f1ecea0e0e3b3e3edbd0bcb6bc65a', '0B0B-2963-C43E', '10.0.12.19', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Mecatrônica 2026.2 · Ana Souza
  (24, 9, 10, '2026-10-14 17:00:00', '0cb8b7d7e2f3913c2886f1329d84cbe5bc71104391dde3e9bd47d3bc9038c5bc', 'F24E-0717-9143', '10.0.12.20', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2026.2 · Roberto Santos
  (25, 9, 13, '2026-10-14 17:18:00', '0cb8b7d7e2f3913c2886f1329d84cbe5bc71104391dde3e9bd47d3bc9038c5bc', '4D49-6F42-04AD', '10.0.12.23', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2026.2 · Beatriz Antunes
  (26, 12, 5, '2025-10-15 16:00:00', '4938d0198441fd55bc59ff174ff62013262c280622ef119c616a212144dee4b5', 'C87A-4D72-E217', '10.0.12.15', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Mecatrônica 2025.2 · Marcos Teixeira
  (27, 12, 9, '2025-10-15 16:18:00', '4938d0198441fd55bc59ff174ff62013262c280622ef119c616a212144dee4b5', '7EC7-2766-A950', '10.0.12.19', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Mecatrônica 2025.2 · Ana Souza
  (28, 12, 14, '2025-10-15 16:36:00', '4938d0198441fd55bc59ff174ff62013262c280622ef119c616a212144dee4b5', 'E258-A395-9120', '10.0.12.24', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Mecatrônica 2025.2 · Mariana Costa
  (29, 13, 5, '2025-12-15 16:00:00', '79013c83659e6ed63179321967af1deca1a5e8b1836cfda6d7acfb0c787d4e0e', '84E1-F28A-9460', '10.0.12.15', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Mecatrônica 2025.2 · Marcos Teixeira
  (30, 13, 9, '2025-12-15 16:18:00', '79013c83659e6ed63179321967af1deca1a5e8b1836cfda6d7acfb0c787d4e0e', '6403-930D-0681', '10.0.12.19', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Mecatrônica 2025.2 · Ana Souza
  (31, 13, 14, '2025-12-15 16:36:00', '79013c83659e6ed63179321967af1deca1a5e8b1836cfda6d7acfb0c787d4e0e', '8E5E-016C-6AE5', '10.0.12.24', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Mecatrônica 2025.2 · Mariana Costa
  (32, 14, 6, '2025-10-09 17:00:00', '971d71f5b421d33487f0cf461d9dcff9109c1e5f963f5f72bbb4f9632e68686b', 'F170-0F1F-3BA4', '10.0.12.16', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2025.2 · Patrícia Nunes
  (33, 14, 10, '2025-10-09 17:18:00', '971d71f5b421d33487f0cf461d9dcff9109c1e5f963f5f72bbb4f9632e68686b', 'D204-0D0B-93BA', '10.0.12.20', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2025.2 · Roberto Santos
  (34, 14, 13, '2025-10-09 17:36:00', '971d71f5b421d33487f0cf461d9dcff9109c1e5f963f5f72bbb4f9632e68686b', '60DE-416A-B2A5', '10.0.12.23', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2025.2 · Beatriz Antunes
  (35, 14, 16, '2025-10-09 17:54:00', '971d71f5b421d33487f0cf461d9dcff9109c1e5f963f5f72bbb4f9632e68686b', '2A27-1240-F5A2', '10.0.12.26', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2025.2 · Lucas Martins
  (36, 15, 6, '2025-12-11 17:00:00', '42d8873cc9ca1dee710e35e6da2decd0448dbd528a93144a1d37ab72c7f3d239', '7CA4-BEC4-F228', '10.0.12.16', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2025.2 · Patrícia Nunes
  (37, 15, 10, '2025-12-11 17:18:00', '42d8873cc9ca1dee710e35e6da2decd0448dbd528a93144a1d37ab72c7f3d239', 'BF11-B825-95D3', '10.0.12.20', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2025.2 · Roberto Santos
  (38, 15, 13, '2025-12-11 17:36:00', '42d8873cc9ca1dee710e35e6da2decd0448dbd528a93144a1d37ab72c7f3d239', 'EE32-D2C5-2AC8', '10.0.12.23', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2025.2 · Beatriz Antunes
  (39, 15, 16, '2025-12-11 17:54:00', '42d8873cc9ca1dee710e35e6da2decd0448dbd528a93144a1d37ab72c7f3d239', '7248-4C71-8B6F', '10.0.12.26', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2025.2 · Lucas Martins
  (40, 16, 6, '2026-04-22 17:00:00', '52b6a9f370446f3ceb3eaee2b28e9c1a8e6cf2299fa7dbaa66854920f5bcf344', '68F0-F69D-4B54', '10.0.12.16', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2026.1 · Patrícia Nunes
  (41, 16, 10, '2026-04-22 17:18:00', '52b6a9f370446f3ceb3eaee2b28e9c1a8e6cf2299fa7dbaa66854920f5bcf344', 'D028-B1D7-27A4', '10.0.12.20', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2026.1 · Roberto Santos
  (42, 16, 13, '2026-04-22 17:36:00', '52b6a9f370446f3ceb3eaee2b28e9c1a8e6cf2299fa7dbaa66854920f5bcf344', 'ECD5-6350-47E7', '10.0.12.23', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2026.1 · Beatriz Antunes
  (43, 16, 21, '2026-04-22 17:54:00', '52b6a9f370446f3ceb3eaee2b28e9c1a8e6cf2299fa7dbaa66854920f5bcf344', '026B-8CC2-4E7A', '10.0.12.31', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Administração 2026.1 · Paulo Vidal
  (44, 17, 6, '2026-07-09 17:00:00', '08fbe0003c09726eccfb2da6630744eaeb613902497c1a154652398189c9bdc6', '1276-FFA3-4B14', '10.0.12.16', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2026.1 · Patrícia Nunes
  (45, 17, 10, '2026-07-09 17:18:00', '08fbe0003c09726eccfb2da6630744eaeb613902497c1a154652398189c9bdc6', '00DA-B244-6D11', '10.0.12.20', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2026.1 · Roberto Santos
  (46, 17, 21, '2026-07-09 17:36:00', '08fbe0003c09726eccfb2da6630744eaeb613902497c1a154652398189c9bdc6', '835B-E9D4-25FC', '10.0.12.31', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2026.1 · Paulo Vidal
  (47, 17, 4, '2026-07-09 17:54:00', '08fbe0003c09726eccfb2da6630744eaeb613902497c1a154652398189c9bdc6', '4916-E3FA-9CA8', '10.0.12.14', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2026.1 · Equipe Pedagógica
  (48, 17, 16, '2026-07-09 18:12:00', '08fbe0003c09726eccfb2da6630744eaeb613902497c1a154652398189c9bdc6', 'DCD6-FE9C-FB10', '10.0.12.26', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Administração 2026.1 · Lucas Martins
  (49, 18, 7, '2026-04-28 16:00:00', 'cdabad0d2abba8070578c363e92b7749caf9f19a18c339f61a4f0bcf7789f87c', '731C-39EF-0EBF', '10.0.12.17', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Enfermagem 2026.1 · Helena Prado
  (50, 18, 11, '2026-04-28 16:18:00', 'cdabad0d2abba8070578c363e92b7749caf9f19a18c339f61a4f0bcf7789f87c', '93AE-C33A-0E7A', '10.0.12.21', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Enfermagem 2026.1 · Juliana Lima
  (51, 18, 20, '2026-04-28 16:36:00', 'cdabad0d2abba8070578c363e92b7749caf9f19a18c339f61a4f0bcf7789f87c', 'A2F0-8021-FA25', '10.0.12.30', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Enfermagem 2026.1 · Simone Batista
  (52, 18, 14, '2026-04-28 16:54:00', 'cdabad0d2abba8070578c363e92b7749caf9f19a18c339f61a4f0bcf7789f87c', 'BEB0-0BCB-718B', '10.0.12.24', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Intermediário — Enfermagem 2026.1 · Mariana Costa
  (53, 19, 7, '2026-07-13 12:00:00', '256f1bff9ebfe3ceebb842a597927fdaf9cf567f37ec66eefd389f9f1a93fc49', '6C15-C596-40C3', '10.0.12.17', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Enfermagem 2026.1 · Helena Prado
  (54, 19, 11, '2026-07-13 12:18:00', '256f1bff9ebfe3ceebb842a597927fdaf9cf567f37ec66eefd389f9f1a93fc49', '63C0-4FD7-4DE8', '10.0.12.21', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),  -- Conselho Final — Enfermagem 2026.1 · Juliana Lima
  (55, 19, 20, '2026-07-13 12:36:00', '256f1bff9ebfe3ceebb842a597927fdaf9cf567f37ec66eefd389f9f1a93fc49', 'D960-A79E-46A9', '10.0.12.30', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36');  -- Conselho Final — Enfermagem 2026.1 · Simone Batista

-- =====================================================================
-- 9. ATENDIMENTOS (NAE)
-- =====================================================================

INSERT IGNORE INTO atendimentos (id, aluno_id, turma_id, servidor_id, data_atendimento, motivo, forma_contato, relato) VALUES
  (1, 35, 15, 16, '2025-11-04 10:30:00', 'Fatores Familiares', 'Encaminhado pelo Conselho de Classe', 'O pai está desempregado e o aluno pensa em trabalhar em turno integral. Apresentadas as regras do trancamento e do auxílio permanência.'),  -- Kauã Ferraz
  (2, 11, 3, 16, '2026-05-06 11:00:00', 'Fatores Familiares', 'Encaminhado pelo Conselho de Classe', 'Relata que cuida do irmão mais novo no contraturno e chega atrasado ou falta quando a mãe trabalha. Orientado sobre a creche municipal.'),  -- Lucas Mendes Costa
  (3, 54, 19, 16, '2026-05-08 14:00:00', 'Outro', 'Busca Ativa pelo NAE', 'Contato por telefone: a aluna começou um curso de outra área e não pretende voltar. Orientada a formalizar a desistência na secretaria.'),  -- Elaine Cordeiro
  (4, 75, 21, 22, '2026-05-14 10:00:00', 'Dificuldade de Aprendizagem', 'Encaminhado pelo Conselho de Classe', 'Trabalha à noite e chega cansado às aulas da manhã. Montado um plano de estudos semanal para Anatomia.'),  -- Wesley Tavares
  (5, 16, 2, 15, '2026-05-20 09:00:00', 'Questões Emocionais', 'Encaminhado pelo Professor', 'Ansiedade em apresentações e trabalhos em grupo. Combinados atendimentos semanais até o fim do semestre.'),  -- Camila Dias Santos
  (6, 21, 2, 14, '2026-05-27 13:30:00', 'Dificuldade de Aprendizagem', 'Encaminhado pelo Professor', 'Dificuldade com funções e gráficos. Encaminhada à recuperação paralela de Matemática às quintas-feiras.'),  -- Ester Machado
  (7, 26, 5, 17, '2026-08-12 10:00:00', 'Outro', 'Demanda Espontânea', 'Pediu apoio de intérprete também nas aulas de laboratório. Levado à coordenação do curso.'),  -- Guilherme Castro
  (8, 11, 7, 16, '2026-09-02 14:00:00', 'Fatores Familiares', 'Busca Ativa pelo NAE', 'Retorno do acompanhamento: o irmão está na creche e o aluno voltou a frequentar todos os dias.'),  -- Lucas Mendes Costa
  (9, 75, 22, 22, '2026-09-10 10:00:00', 'Dificuldade de Aprendizagem', 'Busca Ativa pelo NAE', 'Retorno do acompanhamento: as notas voltaram a cair em Farmacologia. Combinados encontros quinzenais até o fim do semestre.'),  -- Wesley Tavares
  (10, 45, 8, 14, '2026-09-16 13:30:00', 'Indisciplina', 'Encaminhado pelo Professor', 'Discussão com um colega durante a aula prática de Eletrônica. Conversa de mediação com os dois alunos.'),  -- Enzo Gabriel Ramos
  (11, 19, 6, 16, '2026-09-22 16:00:00', 'Fatores Familiares', 'Busca Ativa pelo NAE', 'A família vai se mudar de cidade em outubro. A aluna pretende trancar a matrícula e voltar em 2027.'),  -- Bruna Teixeira
  (12, 85, 23, 23, '2026-09-24 18:40:00', 'Outro', 'Demanda Espontânea', 'Como representante da turma, relatou que metade dos colegas chega atrasada à primeira aula por causa do trabalho.'),  -- Rosana Figueiredo
  (13, 18, 6, 15, '2026-10-08 15:30:00', 'Questões Emocionais', 'Demanda Espontânea', 'Crises de ansiedade na semana de provas. Orientada sobre técnicas de respiração e organização dos estudos.'),  -- Larissa Fernandes
  (14, 69, 11, 16, '2026-10-22 18:00:00', 'Fatores Familiares', 'Encaminhado pelo Conselho de Classe', 'A mãe está internada e a aluna passa parte das noites no hospital. Orientada sobre a justificativa de faltas por acompanhamento familiar.'),  -- Viviane Sales
  (15, 39, 9, 16, '2026-10-27 18:30:00', 'Outro', 'Encaminhado pelo Conselho de Classe', 'Conflito entre o trabalho e o horário das aulas. Documentação do auxílio permanência conferida.'),  -- Amanda Martins
  (16, 67, 11, 14, '2026-10-29 10:00:00', 'Dificuldade de Aprendizagem', 'Encaminhado pela Coordenação', 'Dificuldade em interpretar os enunciados das provas. Sugerido acompanhamento com a pedagoga até o fim do semestre.'),  -- Rafaela Machado
  (17, 49, 8, 14, '2026-10-30 15:00:00', 'Dificuldade de Aprendizagem', 'Encaminhado pelo Conselho de Classe', 'Diz que não entende as listas de Eletrônica Digital e tem vergonha de perguntar. Reforçada a importância da monitoria.'),  -- Bernardo Siqueira
  (18, 45, 8, 14, '2026-11-04 13:30:00', 'Indisciplina', 'Encaminhado pela Coordenação', 'Segunda ocorrência no semestre: saiu da aula sem autorização após discussão com o professor. Família comunicada.'),  -- Enzo Gabriel Ramos
  (19, 88, 23, 16, '2026-11-05 18:30:00', 'Fatores Familiares', 'Encaminhado pelo Conselho de Classe', 'Trabalha até as 18h30 em outro bairro e depende de dois ônibus. Entregou a declaração do horário de trabalho.'),  -- Fabiana Rocha
  (20, 58, 10, 4, '2026-11-10 11:00:00', 'Fatores Familiares', 'Busca Ativa pelo NAE', 'Contato com a mãe: a aluna começou a trabalhar no horário das aulas. Conversa com a aluna agendada para a próxima semana.'),  -- Laura Cardoso
  (21, 71, 22, 22, '2026-11-18 09:00:00', 'Dificuldade de Aprendizagem', 'Encaminhado pela Coordenação', 'Dificuldade em memorizar as classes de medicamentos. Indicado o grupo de estudos de Farmacologia às quartas.');  -- Samuel Pacheco

-- =====================================================================
-- 10. AUDITORIA
-- Registros de exemplo para a tela de logs: login e logout, logins recusados,
-- importações (concluídas e recusadas), criação e início de conselho e assinatura de ata.
-- =====================================================================

INSERT IGNORE INTO logs_auditoria (id_log, usuario_id, acao, tabela_afetada, registro_id, dados_anteriores, dados_novos, data_hora, endereco_ip, user_agent) VALUES
  (1, 3, 'IMPORTAR_RECUSA', 'importacoes', 'conselho', NULL, '{"arquivo":"notas-tds-2026-2.xlsx","etapa":"previa","motivo":"Formato inválido","detalhes":["Envie a planilha em .csv (no Excel: Salvar como > CSV)"]}', '2026-11-20 10:12:31', '10.0.12.34', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (2, 3, 'IMPORTAR', 'importacoes', 'conselho', NULL, '{"arquivo":"mapa-conselho-tds-2026-2.csv","contexto":{"curso":"Técnico em Desenvolvimento de Sistemas","ano":"2026","semestre":"2"},"linhas":{"total":39,"importadas":39,"ignoradas":0},"resumo":{"periodos":{"novos":0,"atualizados":0,"inalterados":1},"cursos":{"novos":0,"atualizados":0,"inalterados":1},"alunos":{"novos":5,"atualizados":1,"inalterados":13},"turmas":{"novos":3,"atualizados":0,"inalterados":0},"matriculas":{"novos":20,"atualizados":0,"inalterados":0},"disciplinas":{"novos":0,"atualizados":0,"inalterados":6},"diarios":{"novos":6,"atualizados":0,"inalterados":0},"notas":{"novos":39,"atualizados":0,"inalterados":0}}}', '2026-11-20 10:16:45', '10.0.12.34', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (3, 5, 'LOGIN', 'usuarios', '5', NULL, NULL, '2026-11-21 08:35:02', '10.0.13.18', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (4, 5, 'IMPORTAR', 'importacoes', 'conselho', NULL, '{"arquivo":"mapa-conselho-mec-2026-2.csv","contexto":{"curso":"Técnico em Mecatrônica","ano":"2026","semestre":"2"},"linhas":{"total":41,"importadas":39,"ignoradas":2},"resumo":{"periodos":{"novos":0,"atualizados":0,"inalterados":1},"cursos":{"novos":0,"atualizados":0,"inalterados":1},"alunos":{"novos":8,"atualizados":2,"inalterados":10},"turmas":{"novos":3,"atualizados":0,"inalterados":0},"matriculas":{"novos":21,"atualizados":0,"inalterados":0},"disciplinas":{"novos":0,"atualizados":0,"inalterados":6},"diarios":{"novos":6,"atualizados":0,"inalterados":0},"notas":{"novos":39,"atualizados":0,"inalterados":0}}}', '2026-11-21 08:41:37', '10.0.13.18', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (5, 7, 'LOGIN', 'usuarios', '7', NULL, NULL, '2026-11-24 16:00:44', '10.0.16.9', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (6, 7, 'IMPORTAR_RECUSA', 'importacoes', 'conselho', NULL, '{"arquivo":"notas-enfermagem-2026-2.csv","etapa":"previa","motivo":"Planilha fora do modelo esperado","detalhes":["Coluna \\"Matrícula\\" não encontrada. Colunas esperadas: Período, Matrícula, Nome discente, Situação, Código, Nome, Nota, Frequência Consolidada, Percentual de Infrequência (parcial), ANP - Não participação"]}', '2026-11-24 16:05:12', '10.0.16.9', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (7, NULL, 'LOGIN_FALHA', 'usuarios', NULL, NULL, '{"email":"aluno.teste@gmail.com","motivo":"E-mail não cadastrado"}', '2026-11-26 07:58:20', '10.0.20.45', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (8, 5, 'INSERT', 'conselhos_lista', '22', NULL, '{"id":22,"nome":"Conselho Intermediário — Mecatrônica 3ª Fase 2026.2","tipo":1,"status":"em_andamento","conselho_origem_id":null,"data_criacao":"2026-11-27T13:30:00.000Z","data_realizacao":null,"turmaIds":[17],"servidores":[{"usuarioId":5,"presente":null},{"usuarioId":19,"presente":null},{"usuarioId":23,"presente":null},{"usuarioId":14,"presente":null}]}', '2026-11-27 13:30:00', '10.0.13.18', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (9, 3, 'LOGIN', 'usuarios', '3', NULL, NULL, '2026-12-02 08:55:12', '10.0.12.34', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (10, 2, 'LOGIN_FALHA', 'usuarios', '2', NULL, '{"email":"professor@ifsc.edu.br","motivo":"Senha incorreta"}', '2026-12-02 09:02:40', '10.0.15.7', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (11, 18, 'LOGIN_FALHA', 'usuarios', '18', NULL, '{"email":"ricardo.alves@ifsc.edu.br","motivo":"Usuário sem senha cadastrada"}', '2026-12-02 11:20:05', '10.0.9.21', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (12, 3, 'LOGOUT', 'usuarios', '3', NULL, NULL, '2026-12-02 12:10:05', '10.0.12.34', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (13, 6, 'LOGIN', 'usuarios', '6', NULL, NULL, '2026-12-02 13:52:18', '10.0.14.3', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (14, 6, 'UPDATE', 'conselhos_lista', '10', '{"id":10,"nome":"Conselho Final — Administração 2026.2","tipo":2,"status":"agendado","conselho_origem_id":9,"data_criacao":"2026-10-22T09:30:00.000Z","data_realizacao":"2026-12-02T14:00:00.000Z","turmaIds":[10,11],"servidores":[{"usuarioId":6,"presente":null},{"usuarioId":10,"presente":null},{"usuarioId":13,"presente":null},{"usuarioId":4,"presente":null},{"usuarioId":16,"presente":null}]}', '{"id":10,"nome":"Conselho Final — Administração 2026.2","tipo":2,"status":"em_andamento","conselho_origem_id":9,"data_criacao":"2026-10-22T09:30:00.000Z","data_realizacao":"2026-12-02T14:00:00.000Z","turmaIds":[10,11],"servidores":[{"usuarioId":6,"presente":null},{"usuarioId":10,"presente":null},{"usuarioId":13,"presente":null},{"usuarioId":4,"presente":null},{"usuarioId":16,"presente":null}]}', '2026-12-02 14:01:10', '10.0.14.3', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (15, 2, 'ASSINATURA_FALHA', 'conselhos_assinaturas', '4', NULL, '{"conselhoId":4,"motivo":"Senha incorreta"}', '2026-07-08 10:59:12', '10.0.12.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'),
  (16, 2, 'INSERT', 'conselhos_assinaturas', '15', NULL, '{"id":15,"conselhoId":4,"usuarioId":2,"nome":"Professor Exemplo","siape":"2222222","cargo":"Professor","assinadoEm":"2026-07-08T14:00:00.000Z","hashDocumento":"eefdbf8c50e8c430380487dc7417b84897172bc15e7455f1c9c559811e4efb51","codigoVerificacao":"58DB-C0B2-EFFA"}', '2026-07-08 11:00:00', '10.0.12.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36');

-- =====================================================================
-- 11. NOTIFICAÇÕES
-- Exemplos iniciais; novas notificações são geradas automaticamente pelo backend
-- e enviadas também para o e-mail da coordenação pedagógica.
-- =====================================================================

INSERT IGNORE INTO notificacoes (id, usuario_id, tipo, titulo, mensagem, referencia_modulo, referencia_id, lida, chave_dedup, criada_em) VALUES
  (1, 4, 'encaminhamento', 'Novo encaminhamento urgente', 'Encaminhamento urgente aberto para Camila Dias Santos: Queda acentuada de rendimento e faltas.', 'encaminhamentos', 8, FALSE, 'encaminhamento:8', '2026-11-25 15:20:05'),
  (2, 4, 'importacao', 'Importação de planilha concluída', 'Planilha mapa-conselho-tds-2026-2.csv importada (39 linhas processadas).', 'dashboard', NULL, TRUE, 'importacao:seed-tds-2026-2', '2026-11-20 10:16:50'),
  (3, 3, 'assinatura', 'Ata aguardando sua assinatura', 'Você esteve presente no Conselho Final — TDS 2026.1. A ata está disponível para assinatura eletrônica.', 'conselhos', 4, FALSE, 'assinatura-pendente:4', '2026-07-08 10:36:00'),
  (4, 2, 'assinatura', 'Ata aguardando sua assinatura', 'Você esteve presente no Conselho Intermediário — TDS 2026.1. A ata está disponível para assinatura eletrônica.', 'conselhos', 3, FALSE, 'assinatura-pendente:3', '2026-04-15 15:06:00'),
  (5, 4, 'assinatura', 'Ata aguardando sua assinatura', 'Você esteve presente no Conselho Final — TDS 2026.1. A ata está disponível para assinatura eletrônica.', 'conselhos', 4, FALSE, 'assinatura-pendente:4', '2026-07-08 10:36:00');
