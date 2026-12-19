const { Router } = require('express');

const authenticate = require('../middlewares/authenticate');
const { authenticateWrites } = authenticate;
const { exigirGestaoNaEscrita } = require('../middlewares/exigirGestao');

const router = Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Backend is running' });
});

router.use('/auth', require('./auth.routes'));

// Listas lidas pelo formulário de autocadastro, antes do login.
// Escrita só para os perfis de gestão (utils/permissoes.js).
router.use('/perfis', authenticateWrites, exigirGestaoNaEscrita, require('./perfil.routes'));
router.use('/funcoes', authenticateWrites, exigirGestaoNaEscrita, require('./funcao.routes'));
router.use('/cursos', authenticateWrites, exigirGestaoNaEscrita, require('./curso.routes'));
router.use('/disciplinas', authenticateWrites, exigirGestaoNaEscrita, require('./disciplina.routes'));

// Daqui em diante, todas as rotas exigem token.
router.use(authenticate);

// Usuários: gestores alteram qualquer um; os demais, só o próprio nome e e-mail (ver user.routes).
router.use('/users', require('./user.routes'));
// Cadastros-base: escrita só para os perfis de gestão.
router.use('/periodos', exigirGestaoNaEscrita, require('./periodo.routes'));
router.use('/turmas', exigirGestaoNaEscrita, require('./turma.routes'));
router.use('/diarios', exigirGestaoNaEscrita, require('./diario.routes'));
router.use('/alunos', exigirGestaoNaEscrita, require('./aluno.routes'));
router.use('/matriculas', exigirGestaoNaEscrita, require('./matricula.routes'));
router.use('/notas-frequencias', exigirGestaoNaEscrita, require('./notaFrequencia.routes'));
router.use('/conselhos', require('./conselho.routes'));
router.use('/atendimentos', require('./atendimento.routes'));
router.use('/encaminhamentos', require('./encaminhamento.routes'));
router.use('/importacoes', exigirGestaoNaEscrita, require('./importacao.routes'));
router.use('/logs-auditoria', require('./logAuditoria.routes'));
router.use('/dashboard', require('./dashboard.routes'));

module.exports = router;