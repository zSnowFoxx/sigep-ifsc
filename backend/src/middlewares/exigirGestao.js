const userModel = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const { podeGerenciarCadastros } = require('../utils/permissoes');

// O perfil vem do banco, não do token: quem perde o perfil de gestão perde o acesso na hora.
async function ehGestor(req) {
  return podeGerenciarCadastros(await userModel.findPerfilNomeById(req.user.id));
}

const negar = () => new ApiError(403, 'Seu perfil não pode alterar este cadastro');

// Leitura livre; escrita (POST, PUT, PATCH, DELETE) só para os perfis de gestão.
async function exigirGestaoNaEscrita(req, res, next) {
  if (req.method === 'GET') {
    return next();
  }
  try {
    return (await ehGestor(req)) ? next() : next(negar());
  } catch (error) {
    next(error);
  }
}

// Cadastro de usuários: gestores alteram qualquer um; os demais só o próprio nome e e-mail
// (perfil e funções não; a senha muda pela troca de senha, que exige a senha atual).
async function exigirGestaoOuProprioUsuario(req, res, next) {
  if (req.method === 'GET') {
    return next();
  }
  try {
    if (await ehGestor(req)) {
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

module.exports = { exigirGestaoNaEscrita, exigirGestaoOuProprioUsuario, ehGestor };
