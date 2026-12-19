const { Router } = require('express');

const controller = require('../controllers/ataAssinatura.controller');
const { validateAssinar } = require('../validators/ataAssinatura.validator');
const auditar = require('../middlewares/auditar');

const router = Router({ mergeParams: true });

router.get('/', controller.getByConselho);
router.post('/', validateAssinar, auditar('conselhos_assinaturas'), controller.assinar);

module.exports = router;
