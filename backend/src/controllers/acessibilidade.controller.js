const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Leitor de tela com voz: converte texto em fala pela ElevenLabs. A chave fica só no backend
// (ELEVENLABS_API_KEY); o frontend recebe o áudio em MP3. Sem chave, responde 503 e o
// frontend usa a voz do próprio navegador.

const VOZ_PADRAO = 'RGymW84CSmfVugnA5tvA'; // Roberta, português do Brasil
const MODELO = 'eleven_flash_v2_5'; // baixa latência, multilíngue
const MAX_CARACTERES = 1500;

// Limite por usuário, para um script ou um clique repetido não esgotar a cota da conta.
const JANELA_MS = 60 * 1000;
const MAX_POR_JANELA = 40;
const pedidos = new Map(); // userId -> [timestamps]

function dentroDoLimite(usuarioId) {
  const agora = Date.now();
  const recentes = (pedidos.get(usuarioId) ?? []).filter((t) => agora - t < JANELA_MS);
  if (recentes.length >= MAX_POR_JANELA) {
    pedidos.set(usuarioId, recentes);
    return false;
  }
  recentes.push(agora);
  pedidos.set(usuarioId, recentes);
  return true;
}

// Cache dos trechos mais repetidos (menus, botões): não gasta cota nem espera de novo.
const MAX_CACHE = 200;
const cache = new Map(); // texto -> Buffer (ordem de inserção = LRU)

function lerCache(chave) {
  const audio = cache.get(chave);
  if (audio) {
    cache.delete(chave);
    cache.set(chave, audio);
  }
  return audio;
}

function gravarCache(chave, audio) {
  cache.set(chave, audio);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
}

const status = (req, res) => {
  res.json({ success: true, data: { vozNeural: Boolean(process.env.ELEVENLABS_API_KEY) } });
};

const falar = asyncHandler(async (req, res) => {
  const chave = process.env.ELEVENLABS_API_KEY;
  if (!chave) throw new ApiError(503, 'Voz neural não configurada no servidor');

  const texto = typeof req.body?.texto === 'string' ? req.body.texto.replace(/\s+/g, ' ').trim() : '';
  if (!texto) throw new ApiError(400, 'Informe o texto a ser lido');
  if (texto.length > MAX_CARACTERES) {
    throw new ApiError(400, `O texto passa de ${MAX_CARACTERES} caracteres: envie em partes`);
  }

  const voz = process.env.ELEVENLABS_VOICE_ID || VOZ_PADRAO;
  const chaveCache = `${voz}|${texto}`;
  let audio = lerCache(chaveCache);

  if (!audio) {
    if (!dentroDoLimite(req.user.id)) {
      throw new ApiError(429, 'Muitas leituras em pouco tempo: aguarde um instante');
    }
    let resposta;
    try {
      resposta = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_64`, {
        method: 'POST',
        headers: { 'xi-api-key': chave, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text: texto, model_id: MODELO, language_code: 'pt' }),
        signal: AbortSignal.timeout(15000)
      });
    } catch (error) {
      console.error('ElevenLabs indisponível:', error.message);
      throw new ApiError(502, 'Serviço de voz indisponível');
    }
    if (!resposta.ok) {
      // O corpo do erro da ElevenLabs não traz a chave; registra só o status e o tipo.
      const detalhe = await resposta.text().catch(() => '');
      console.error(`ElevenLabs respondeu ${resposta.status}: ${detalhe.slice(0, 200)}`);
      throw new ApiError(502, 'Serviço de voz indisponível');
    }
    audio = Buffer.from(await resposta.arrayBuffer());
    gravarCache(chaveCache, audio);
  }

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Content-Length', audio.length);
  res.setHeader('Cache-Control', 'private, max-age=86400');
  res.send(audio);
});

module.exports = { status, falar };
