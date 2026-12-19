const rbacModel = require('../models/rbac.model');
const perfilModel = require('../models/perfil.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { PERMISSOES, permitidaNoPerfil } = require('../utils/rbac');
const { registrarLog } = require('../utils/auditoria');

// Catálogo de permissões e a matriz atual de cada perfil.
const getMatriz = asyncHandler(async (req, res) => {
  const [perfis, matriz] = await Promise.all([perfilModel.findAll(), rbacModel.findMatriz()]);
  res.json({
    success: true,
    data: {
      catalogo: PERMISSOES.map(({ chave, modulo, descricao, sensivel, somentePerfis }) => ({
        chave,
        modulo,
        descricao,
        sensivel: Boolean(sensivel),
        somentePerfis: somentePerfis ?? null
      })),
      perfis: perfis.map((p) => ({ ...p, permissoes: matriz[p.id] ?? [] }))
    }
  });
});

// Substitui as permissões de um perfil (lista validada em validators/permissao.validator.js).
const setPermissoesDoPerfil = asyncHandler(async (req, res) => {
  const perfilId = Number(req.params.perfilId);
  const perfil = await perfilModel.findById(perfilId);
  if (!perfil) {
    throw new ApiError(404, 'Perfil não encontrado');
  }

  const anteriores = await rbacModel.findPermissoesDoPerfil(perfilId);
  const permissoes = [...new Set(req.body.permissoes)].sort();
  const proibidas = permissoes.filter((chave) => !permitidaNoPerfil(chave, perfil.nome));
  if (proibidas.length > 0) {
    throw new ApiError(
      400,
      `Permissão de conteúdo sigiloso restrita à Equipe Pedagógica/NAE: ${proibidas.join(', ')}`
    );
  }
  try {
    await rbacModel.setPermissoesDoPerfil(perfilId, permissoes);
  } catch (error) {
    if (error.code === 'SEM_ADMINISTRADOR') {
      throw new ApiError(
        409,
        'Pelo menos um perfil em uso precisa manter a permissão "Gerenciar perfis e as permissões de cada perfil"'
      );
    }
    throw error;
  }

  await registrarLog(req, {
    acao: 'UPDATE',
    tabela: 'perfis_permissoes',
    registroId: perfilId,
    anteriores: { perfil: perfil.nome, permissoes: anteriores },
    novos: { perfil: perfil.nome, permissoes }
  });
  res.json({ success: true, data: { ...perfil, permissoes } });
});

module.exports = { getMatriz, setPermissoesDoPerfil };
