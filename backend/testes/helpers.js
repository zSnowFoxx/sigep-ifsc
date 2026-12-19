const path = require('path');

// Substitui um módulo do backend (ex.: um model que acessa o banco) antes de ele ser carregado.
// Cada arquivo de teste roda em um processo próprio (node --test), então o cache não vaza.
function stub(caminho, exports) {
  const arquivo = require.resolve(path.join(__dirname, '..', 'src', caminho));
  require.cache[arquivo] = { id: arquivo, filename: arquivo, loaded: true, exports };
}

// Executa um middleware e devolve o que ele passou para next() (undefined = seguiu adiante).
function executar(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (erro) => resolve(erro));
  });
}

module.exports = { stub, executar };
