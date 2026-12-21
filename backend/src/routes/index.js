const { Router } = require('express');

const authenticate = require('../middlewares/authenticate');
const { authenticateWrites } = authenticate;
const { porMetodo, naEscrita, exigir } = require('../middlewares/autorizar');

const router = Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Backend is running' });
});

router.use('/auth', require('./auth.routes'));
// Formulário anônimo de Pré-Conselho de Classe respondido pelos estudantes em aba externa.
router.use('/pre-conselho', require('./preConselhoPublico.routes'));

// Listas lidas pelo formulário de autocadastro, antes do login: leitura pública, escrita autenticada
// e autorizada pelo perfil (RBAC, ver utils/rbac.js).
const cadastro = naEscrita(exigir('cadastros.gerenciar'));
router.use('/perfis', authenticateWrites, naEscrita(exigir('permissoes.gerenciar')), require('./perfil.routes'));
router.use('/funcoes', authenticateWrites, naEscrita(exigir('usuarios.gerenciar')), require('./funcao.routes'));
router.use('/cursos', authenticateWrites, cadastro, require('./curso.routes'));
router.use('/disciplinas', authenticateWrites, cadastro, require('./disciplina.routes'));

// Daqui em diante, todas as rotas exigem token.
router.use(authenticate);

// Permissões e matriz de perfis (tela "Perfis e Permissões").
router.use('/permissoes', require('./permissao.routes'));
router.use('/notificacoes', require('./notificacao.routes'));
// Leitor de tela com voz neural (ElevenLabs), para qualquer usuário autenticado.
router.use('/acessibilidade', require('./acessibilidade.routes'));

// Cadastros-base: a leitura alimenta as demais telas (conselhos, atendimentos...), então fica
// liberada a qualquer usuário autenticado; a escrita exige cadastros.gerenciar.
// Usuários: usuarios.gerenciar altera qualquer conta; os demais, só o próprio nome e e-mail.
router.use('/users', require('./user.routes'));
router.use('/periodos', cadastro, require('./periodo.routes'));
router.use('/turmas', cadastro, require('./turma.routes'));
router.use('/diarios', cadastro, require('./diario.routes'));
router.use('/alunos', cadastro, require('./aluno.routes'));
router.use('/matriculas', cadastro, require('./matricula.routes'));
router.use('/notas-frequencias', cadastro, require('./notaFrequencia.routes'));
router.use('/importacoes', exigir('importacao.executar'), require('./importacao.routes'));

// Módulos. A tela do conselho também lê o painel de risco e os encaminhamentos, por isso
// conselhos.ver basta para essas leituras.
router.use('/conselhos', require('./conselho.routes'));
router.use(
  '/atendimentos',
  porMetodo({ leitura: 'atendimentos.ver', escrita: 'atendimentos.registrar' }),
  require('./atendimento.routes')
);
// Atendimento Social: só quem tem a função Assistente Social (permissão vinda da função, não do
// perfil). Os conselhos leem apenas o resumo, em /conselhos/:conselhoId/atendimentos-sociais.
router.use('/atendimentos-sociais', exigir('atendimento_social.registrar'), require('./atendimentoSocial.routes'));
router.use(
  '/encaminhamentos',
  porMetodo({ leitura: ['encaminhamentos.ver', 'conselhos.ver'], escrita: 'encaminhamentos.registrar' }),
  require('./encaminhamento.routes')
);
router.use('/logs-auditoria', exigir('auditoria.ver'), require('./logAuditoria.routes'));
// Relatórios em PDF das telas (permissões por relatório, em relatorio.routes.js).
router.use('/relatorios', require('./relatorio.routes'));
router.use('/dashboard', porMetodo({ leitura: ['dashboard.ver', 'conselhos.ver'] }), require('./dashboard.routes'));

module.exports = router;
