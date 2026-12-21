const { Router } = require('express');

const controller = require('../controllers/relatorio.controller');
const { exigir, exigirAlguma } = require('../middlewares/autorizar');
const { validateQuery: validarFiltrosLog } = require('../validators/logAuditoria.validator');
const validateIdParam = require('../middlewares/validateIdParam');
const { exigirAcessoEncaminhamento } = require('../middlewares/acessoEncaminhamento');

// Relatórios em PDF: cada um exige a mesma permissão da tela de origem e mostra só o que ela mostra.
const router = Router();

// Encaminhamento individual: o mesmo controle de acesso de /encaminhamentos/:id.
router.param('id', validateIdParam);
router.param('id', exigirAcessoEncaminhamento);

router.get('/dashboard', exigirAlguma('dashboard.ver', 'conselhos.ver'), controller.dashboard);
router.get('/conselhos', exigir('conselhos.ver'), controller.conselhos);
router.get('/encaminhamentos', exigirAlguma('encaminhamentos.ver', 'conselhos.ver'), controller.encaminhamentos);
router.get('/encaminhamentos/:id', exigirAlguma('encaminhamentos.ver', 'conselhos.ver'), controller.encaminhamento);
router.get('/atendimentos', exigir('atendimentos.ver'), controller.atendimentos);
router.get('/atendimentos-sociais', exigir('atendimento_social.registrar'), controller.atendimentosSociais);
router.get('/logs-auditoria', exigir('auditoria.ver'), validarFiltrosLog, controller.logs);

module.exports = router;
