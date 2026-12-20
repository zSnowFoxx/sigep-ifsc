const { Router } = require('express');

const controller = require('../controllers/curso.controller');
const { validateCreate, validateUpdate, validateEquipePedagogica } = require('../validators/curso.validator');
const validateIdParam = require('../middlewares/validateIdParam');
const cursoModel = require('../models/curso.model');
const cursoPedagogicoModel = require('../models/cursoPedagogico.model');
const auditar = require('../middlewares/auditar');
const authenticate = require('../middlewares/authenticate');

const router = Router();

const audit = auditar('cursos', (req) => cursoModel.findById(req.params.id));
const auditPedagogico = auditar('cursos_equipe_pedagogica', (req) =>
  cursoPedagogicoModel.findByCursoPeriodo(Number(req.params.id), Number(req.body?.periodoId))
);

router.param('id', validateIdParam);

// A leitura de /cursos é pública (autocadastro), mas a equipe pedagógica traz nome, SIAPE e
// e-mail dos servidores: só com login.
router.get('/equipe-pedagogica', authenticate, controller.listEquipePedagogica);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', validateCreate, audit, controller.create);
router.put('/:id/equipe-pedagogica', validateEquipePedagogica, auditPedagogico, controller.updateEquipePedagogica);
router.put('/:id', validateUpdate, audit, controller.update);
router.delete('/:id', audit, controller.remove);

module.exports = router;
