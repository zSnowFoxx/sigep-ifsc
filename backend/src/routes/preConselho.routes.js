const { Router } = require('express');
const controller = require('../controllers/preConselho.controller');
const { exigir } = require('../middlewares/autorizar');

const router = Router({ mergeParams: true });

router.get('/', controller.getResumo);
router.get('/pdf', controller.baixarPdf);
router.patch('/link', exigir('conselhos.gerenciar'), controller.toggleLink);
router.post('/transferir', exigir('conselhos.gerenciar'), controller.transferir);

module.exports = router;
