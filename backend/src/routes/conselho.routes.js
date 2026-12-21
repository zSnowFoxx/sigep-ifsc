const { Router } = require('express');

const controller = require('../controllers/conselho.controller');
const atendimentoSocialController = require('../controllers/atendimentoSocial.controller');
const { validateCreate, validateUpdate } = require('../validators/conselho.validator');
const validateIdParam = require('../middlewares/validateIdParam');
const conselhoModel = require('../models/conselho.model');
const auditar = require('../middlewares/auditar');
const bloquearConselhoEncerrado = require('../middlewares/bloquearConselhoEncerrado');
const autorizarAtualizacaoConselho = require('../middlewares/autorizarConselho');
const { exigir, porMetodo } = require('../middlewares/autorizar');
const { exigirAcessoConselho } = require('../middlewares/acessoConselho');

const router = Router();

const audit = auditar('conselhos_lista', (req) => conselhoModel.findById(req.params.id));

router.param('id', validateIdParam);
router.param('conselhoId', validateIdParam);
// Sem conselhos.ver_todos, só os conselhos a que o usuário está vinculado.
router.param('id', exigirAcessoConselho);
router.param('conselhoId', exigirAcessoConselho);

// Rotas aninhadas: leitura com conselhos.ver, escrita com conselhos.registrar; depois do
// encerramento, ficam só para leitura.
const registro = porMetodo({ leitura: 'conselhos.ver', escrita: 'conselhos.registrar' });
router.use('/:conselhoId/demandas', registro, bloquearConselhoEncerrado, require('./conselhoDemanda.routes'));
router.use('/:conselhoId/registros-docentes', registro, bloquearConselhoEncerrado, require('./registroDocente.routes'));
router.use('/:conselhoId/deliberacoes', registro, bloquearConselhoEncerrado, require('./deliberacao.routes'));
router.use('/:conselhoId/abonos', registro, bloquearConselhoEncerrado, require('./abono.routes'));
router.use('/:conselhoId/retificacoes', registro, bloquearConselhoEncerrado, require('./retificacao.routes'));

const ver = exigir('conselhos.ver');
const gerenciar = exigir('conselhos.gerenciar');
// Assinaturas acontecem depois do encerramento (sem bloquearConselhoEncerrado); o controller
// exige que o usuário autenticado esteja registrado como presente neste conselho.
router.use('/:conselhoId/assinaturas', ver, require('./ataAssinatura.routes'));
router.use('/:conselhoId/pre-conselho', ver, require('./preConselho.routes'));
// Resumo do Atendimento Social por aluno (datas, modalidade e motivo; sem descrição nem dúvidas).
router.get('/:conselhoId/atendimentos-sociais', ver, atendimentoSocialController.resumoDoConselho);
router.get('/', ver, controller.getAll);
router.get('/:id', ver, controller.getById);
router.get('/:id/ata', ver, controller.ata);
router.post('/', gerenciar, validateCreate, audit, controller.create);
router.put('/:id', autorizarAtualizacaoConselho, validateUpdate, audit, controller.update);
router.delete('/:id', gerenciar, audit, controller.remove);

module.exports = router;
