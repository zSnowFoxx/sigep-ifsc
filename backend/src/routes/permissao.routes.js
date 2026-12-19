const { Router } = require('express');

const controller = require('../controllers/permissao.controller');
const { validateSetPermissoes } = require('../validators/permissao.validator');
const validateIdParam = require('../middlewares/validateIdParam');
const { exigir } = require('../middlewares/autorizar');

const router = Router();

router.param('perfilId', validateIdParam);
router.use(exigir('permissoes.gerenciar'));

router.get('/', controller.getMatriz);
router.put('/perfis/:perfilId', validateSetPermissoes, controller.setPermissoesDoPerfil);

module.exports = router;
