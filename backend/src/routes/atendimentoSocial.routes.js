const { Router } = require('express');

const controller = require('../controllers/atendimentoSocial.controller');
const { validateCreate, validateUpdate } = require('../validators/atendimentoSocial.validator');
const validateIdParam = require('../middlewares/validateIdParam');
const atendimentoSocialModel = require('../models/atendimentoSocial.model');
const auditar = require('../middlewares/auditar');

// Montado em /atendimentos-sociais com exigir('atendimento_social.registrar'): só a assistente social.
const router = Router();

const audit = auditar('atendimentos_sociais', (req) => atendimentoSocialModel.findById(req.params.id));

router.param('id', validateIdParam);

// Antes de /:id, senão "alunos" seria validado como id.
router.get('/alunos', controller.getAlunos);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', validateCreate, audit, controller.create);
router.put('/:id', validateUpdate, audit, controller.update);
router.delete('/:id', audit, controller.remove);

module.exports = router;
