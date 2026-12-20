const { Router } = require('express');

const spec = require('../docs/openapi');

const router = Router();

// Versão fixa do Swagger UI, carregada do CDN: funciona igual no servidor local e na Vercel,
// sem servir arquivos estáticos de node_modules.
const SWAGGER_UI = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14';

const pagina = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SIGEP – Documentação da API</title>
  <link rel="stylesheet" href="${SWAGGER_UI}/swagger-ui.css" />
  <style>body { margin: 0; } .swagger-ui .topbar { display: none; }</style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${SWAGGER_UI}/swagger-ui-bundle.js" crossorigin></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: 'openapi.json',
      dom_id: '#swagger-ui',
      deepLinking: true,
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      tryItOutEnabled: false
    });
  </script>
</body>
</html>`;

// Documentação pública: descreve as rotas, mas toda chamada protegida continua exigindo token.
router.get('/openapi.json', (req, res) => res.json(spec));
router.get('/', (req, res) => {
  // Sem a barra final, o caminho relativo "openapi.json" apontaria para /api/openapi.json.
  if (!req.originalUrl.split('?')[0].endsWith('/')) return res.redirect(301, `${req.baseUrl}/`);
  res.type('html').send(pagina);
});

module.exports = router;
