const importacaoModel = require('../models/importacao.model');
const asyncHandler = require('../utils/asyncHandler');
const { registrarLog } = require('../utils/auditoria');
const { notificarImportacaoConcluida } = require('../utils/notificacoes');

// Ocorrências sem linha (do curso, do período) vêm primeiro.
function ordenarOcorrencias(ocorrencias) {
  return [...ocorrencias].sort((a, b) => (a.linha ?? 0) - (b.linha ?? 0));
}

// O relatório vai para a tela, com as ocorrências ordenadas por linha.
// As recusas são tratadas em middlewares/recusaImportacao.js.
async function importar(req, simular) {
  const relatorio = await importacaoModel.importarConselho(req.body, { simular });
  return { ...relatorio, ocorrencias: ordenarOcorrencias(relatorio.ocorrencias) };
}

// Só relata o que a importação faria: nada é gravado.
const previa = asyncHandler(async (req, res) => {
  const relatorio = await importar(req, true);
  res.json({ success: true, data: relatorio });
});

// O log guarda quem importou e os totais, não o conteúdo da planilha (notas de alunos).
const confirmar = asyncHandler(async (req, res) => {
  const relatorio = await importar(req, false);
  const { arquivo, contexto, linhas, resumo } = relatorio;

  await registrarLog(req, {
    acao: 'IMPORTAR',
    tabela: 'importacoes',
    registroId: 'conselho',
    novos: { arquivo, contexto, linhas, resumo }
  });
  await notificarImportacaoConcluida(relatorio, req.user?.id ?? null);
  res.json({ success: true, data: relatorio });
});

module.exports = {
  previa,
  confirmar
};
