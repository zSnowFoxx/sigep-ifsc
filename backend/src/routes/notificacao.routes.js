const { Router } = require('express');

const controller = require('../controllers/notificacao.controller');
const validateIdParam = require('../middlewares/validateIdParam');

const router = Router();

router.param('id', validateIdParam);

router.get('/', controller.getAll);
router.patch('/marcar-todas-lidas', controller.marcarTodasLidas);
router.patch('/:id/lida', controller.marcarLida);

module.exports = router;
