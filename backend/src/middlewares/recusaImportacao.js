const ApiError = require('../utils/ApiError');
const { registrarLog } = require('../utils/auditoria');

// Erros do body-parser, que acontecem antes das rotas.
const MOTIVOS = {
  'entity.too.large': 'Arquivo acima do limite de 4 MB',
  'entity.parse.failed': 'JSON inválido'
};

const MAX_DETALHES = 20;
const MAX_TAMANHO_DETALHE = 500;

// O log guarda o motivo da recusa, não o conteúdo da planilha (mesmo critério da importação concluída).
async function registrarRecusa(req, arquivo, falha) {
  await registrarLog(req, {
    acao: 'IMPORTAR_RECUSA',
    tabela: 'importacoes',
    registroId: 'conselho',
    novos: {
      arquivo,
      etapa: req.path.endsWith('/previa') ? 'previa' : 'confirmacao',
      motivo: falha.message,
      detalhes: (falha.details ?? []).slice(0, MAX_DETALHES).map((d) => String(d).slice(0, MAX_TAMANHO_DETALHE))
    }
  });
}

// Toda recusa da importação passa por aqui: o motivo vai para a tela e, se o usuário estiver
// autenticado, para o log de auditoria. O 401 segue intacto, porque a tela depende dele para
// encerrar a sessão expirada.
async function recusaImportacao(err, req, res, next) {
  if (err.statusCode === 401) {
    return next(err);
  }

  const arquivo = typeof req.body?.arquivo === 'string' ? req.body.arquivo.slice(0, 255) : null;
  const falha = { message: MOTIVOS[err.type] ?? err.message, details: err.details };

  const status = err.statusCode ?? err.status;
  if (status >= 400 && status < 500) {
    // Erros do body-parser chegam antes da autenticação: sem usuário, não há o que registrar.
    if (req.user) {
      await registrarRecusa(req, arquivo, falha);
    }
    return next(new ApiError(status, falha.message, falha.details));
  }
  next(err);
}

module.exports = recusaImportacao;
