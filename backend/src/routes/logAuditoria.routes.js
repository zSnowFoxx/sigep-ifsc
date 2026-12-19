const { Router } = require('express');

const controller = require('../controllers/logAuditoria.controller');
const { validateQuery } = require('../validators/logAuditoria.validator');
const validateIdParam = require('../middlewares/validateIdParam');
const ApiError = require('../utils/ApiError');

const router = Router();

router.param('id', validateIdParam);

// Consulta exige auditoria.ver (aplicada em routes/index.js). Os logs só são gravados pelo próprio backend (utils/auditoria.js):
// não há rota de inclusão, para que nenhum usuário registre eventos falsos.
router.get('/', validateQuery, controller.getAll);
// Antes de /:id, senão "opcoes" seria validado como id.
router.get('/opcoes', controller.getOpcoes);
router.get('/:id', controller.getById);

// Nenhum log pode ser incluído, alterado ou apagado pela API.
router.all(['/', '/:id'], (req, res, next) => {
  res.set('Allow', 'GET');
  next(new ApiError(405, 'Logs de auditoria são somente leitura'));
});

module.exports = router;
