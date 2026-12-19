const rbacModel = require('../models/rbac.model');
const ApiError = require('../utils/ApiError');

// Permissões do usuário autenticado, carregadas uma vez por requisição.
function permissoesDe(req) {
  req.permissoesPromise ??= rbacModel.findPermissoesDoUsuario(req.user.id).then((lista) => new Set(lista));
  return req.permissoesPromise;
}

async function possui(req, chave) {
  return (await permissoesDe(req)).has(chave);
}

const LEITURA = new Set(['GET', 'HEAD']);
const negar = () => new ApiError(403, 'Seu perfil não tem permissão para esta ação');

// Monta um middleware a partir de uma regra assíncrona (req) => boolean.
function regra(teste) {
  return async (req, res, next) => {
    try {
      return (await teste(req)) ? next() : next(negar());
    } catch (error) {
      next(error);
    }
  };
}

// Exige todas as permissões indicadas.
const exigir = (...chaves) =>
  regra(async (req) => {
    const permissoes = await permissoesDe(req);
    return chaves.every((chave) => permissoes.has(chave));
  });

// Exige ao menos uma das permissões indicadas.
const exigirAlguma = (...chaves) =>
  regra(async (req) => {
    const permissoes = await permissoesDe(req);
    return chaves.some((chave) => permissoes.has(chave));
  });

// Permissões diferentes para leitura (GET) e escrita (POST, PUT, PATCH, DELETE). Cada lado recebe
// uma chave, uma lista (basta uma delas) ou null (liberado para qualquer usuário autenticado).
function porMetodo({ leitura = null, escrita = null }) {
  const listar = (valor) => (valor === null ? null : [].concat(valor));
  const paraLeitura = listar(leitura);
  const paraEscrita = listar(escrita);
  return regra(async (req) => {
    const exigidas = LEITURA.has(req.method) ? paraLeitura : paraEscrita;
    if (exigidas === null) return true;
    const permissoes = await permissoesDe(req);
    return exigidas.some((chave) => permissoes.has(chave));
  });
}

// Só aplica o middleware nas escritas (para rotas cuja leitura é pública).
const naEscrita = (middleware) => (req, res, next) => (LEITURA.has(req.method) ? next() : middleware(req, res, next));

// Cadastro de usuários: quem tem usuarios.gerenciar altera qualquer um; os demais só o próprio
// nome e e-mail (perfil e funções não; a senha muda pela troca de senha, que exige a senha atual).
async function autorizarCadastroUsuario(req, res, next) {
  if (LEITURA.has(req.method)) {
    return next();
  }
  try {
    if (await possui(req, 'usuarios.gerenciar')) {
      return next();
    }
    const proprio = req.method === 'PUT' && req.params.siape === req.user.siape;
    const camposRestritos = ['perfilId', 'funcaoIds', 'senha'].filter((campo) => req.body[campo] !== undefined);
    if (proprio && camposRestritos.length === 0) {
      return next();
    }
    next(
      proprio
        ? new ApiError(403, `Seu perfil não pode alterar estes campos: ${camposRestritos.join(', ')}`)
        : negar()
    );
  } catch (error) {
    next(error);
  }
}

module.exports = {
  permissoesDe,
  possui,
  exigir,
  exigirAlguma,
  porMetodo,
  naEscrita,
  autorizarCadastroUsuario
};
