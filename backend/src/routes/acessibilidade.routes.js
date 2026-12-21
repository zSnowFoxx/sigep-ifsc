const { Router } = require('express');

const controller = require('../controllers/acessibilidade.controller');

const router = Router();

router.get('/voz', controller.status);
router.post('/voz', controller.falar);

module.exports = router;
