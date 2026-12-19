const { Router } = require('express');

const controller = require('../controllers/conselho.controller');
const { validateCreate, validateUpdate } = require('../validators/conselho.validator');
const validateIdParam = require('../middlewares/validateIdParam');
const conselhoModel = require('../models/conselho.model');
const auditar = require('../middlewares/auditar');
const bloquearConselhoEncerrado = require('../middlewares/bloquearConselhoEncerrado');

const router = Router();

const audit = auditar('conselhos_lista', (req) => conselhoModel.findById(req.params.id));

router.param('id', validateIdParam);
router.param('conselhoId', validateIdParam);

// Depois do encerramento, as rotas aninhadas ficam só para leitura.
router.use('/:conselhoId/demandas', bloquearConselhoEncerrado, require('./conselhoDemanda.routes'));
router.use('/:conselhoId/registros-docentes', bloquearConselhoEncerrado, require('./registroDocente.routes'));
router.use('/:conselhoId/deliberacoes', bloquearConselhoEncerrado, require('./deliberacao.routes'));
router.use('/:conselhoId/abonos', bloquearConselhoEncerrado, require('./abono.routes'));
router.use('/:conselhoId/retificacoes', bloquearConselhoEncerrado, require('./retificacao.routes'));

router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.get('/:id/ata', controller.ata);
router.post('/', validateCreate, audit, controller.create);
router.put('/:id', validateUpdate, audit, controller.update);
router.delete('/:id', audit, controller.remove);

module.exports = router;
