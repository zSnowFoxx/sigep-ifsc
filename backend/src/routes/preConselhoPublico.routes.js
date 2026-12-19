const { Router } = require('express');
const controller = require('../controllers/preConselho.controller');

const router = Router();

// Rotas 100% públicas e anônimas para o estudante responder o Pré-Conselho.
router.get('/:token', controller.getFormularioPublico);
router.post('/:token/respostas', controller.enviarRespostaPublica);

module.exports = router;
