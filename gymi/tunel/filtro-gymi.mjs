// Filtro local entre el túnel de Cloudflare y n8n.
//
// El túnel publica en internet lo que escucha este filtro (127.0.0.1:5679), no n8n entero:
// solo deja pasar el chat de Gymi, solo desde la web de IronCore y con límites de tamaño
// y de frecuencia (cada mensaje gasta una llamada al modelo de OpenAI).
// También se encarga de CORS, así que no hace falta tocar "Allowed Origins" en n8n.
//
// Uso: node filtro-gymi.mjs   (lo arranca gymi-tunel.sh)
import http from 'node:http';

const PORT = Number(process.env.GYMI_FILTRO_PORT ?? 5679);
const N8N = process.env.GYMI_N8N_URL ?? 'http://127.0.0.1:5678';
const CHAT_PATH = process.env.GYMI_CHAT_PATH ?? '/webhook/b2000000-0000-4000-8000-0000000000aa/chat';

// Web publicada (incluye las vistas previas <hash>.ironcore-gym-pe.pages.dev) y el servidor de desarrollo.
const ORIGENES = [
  /^https:\/\/([a-z0-9-]+\.)?ironcore-gym-pe\.pages\.dev$/,
  /^http:\/\/(localhost|127\.0\.0\.1):4321$/,
];

const MAX_BYTES = 4 * 1024; // el chat admite 500 caracteres; sobra espacio para el JSON
const TIMEOUT_MS = 90_000; // Gymi espera 60 s en la web
const POR_IP = { max: 20, ventanaMs: 10 * 60_000 }; // 20 mensajes cada 10 min por visitante
const GLOBAL = { max: 300, ventanaMs: 60 * 60_000 }; // 300 mensajes por hora en total

const visitas = new Map();
let global = { inicio: Date.now(), n: 0 };

function permitido(origin) {
  return typeof origin === 'string' && ORIGENES.some((re) => re.test(origin));
}

function dentroDelLimite(ip) {
  const ahora = Date.now();
  if (ahora - global.inicio > GLOBAL.ventanaMs) global = { inicio: ahora, n: 0 };
  let v = visitas.get(ip);
  if (!v || ahora - v.inicio > POR_IP.ventanaMs) v = { inicio: ahora, n: 0 };
  if (v.n >= POR_IP.max || global.n >= GLOBAL.max) return false;
  v.n += 1;
  global.n += 1;
  visitas.set(ip, v);
  return true;
}

// Limpia contadores viejos para que el mapa no crezca sin fin.
setInterval(() => {
  const ahora = Date.now();
  for (const [ip, v] of visitas) if (ahora - v.inicio > POR_IP.ventanaMs) visitas.delete(ip);
}, 60_000).unref();

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

function responder(res, status, headers = {}, body = '') {
  res.writeHead(status, { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(body);
}

function json(res, status, origin, data) {
  responder(res, status, { ...(origin ? cors(origin) : {}), 'Content-Type': 'application/json' }, JSON.stringify(data));
}

function log(ip, req, status) {
  // Sin el texto del mensaje: solo lo necesario para ver si funciona.
  console.log(`${new Date().toISOString()} ${ip} ${req.method} ${status}`);
}

const server = http.createServer((req, res) => {
  const ip = String(req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress ?? '?');
  const origin = req.headers.origin;
  const path = (req.url ?? '').split('?')[0];

  if (path !== CHAT_PATH) {
    log(ip, req, 404);
    return responder(res, 404);
  }
  if (!permitido(origin)) {
    log(ip, req, 403);
    return responder(res, 403);
  }
  if (req.method === 'OPTIONS') {
    log(ip, req, 204);
    return responder(res, 204, cors(origin));
  }
  if (req.method !== 'POST') {
    log(ip, req, 405);
    return responder(res, 405, { ...cors(origin), Allow: 'POST, OPTIONS' });
  }
  if (!String(req.headers['content-type'] ?? '').startsWith('application/json')) {
    log(ip, req, 415);
    return json(res, 415, origin, { error: 'Se esperaba JSON' });
  }
  if (!dentroDelLimite(ip)) {
    log(ip, req, 429);
    return json(res, 429, origin, { error: 'Demasiados mensajes, prueba en unos minutos' });
  }

  const partes = [];
  let bytes = 0;
  let cortado = false;
  req.on('data', (chunk) => {
    bytes += chunk.length;
    if (bytes > MAX_BYTES) {
      cortado = true;
      log(ip, req, 413);
      json(res, 413, origin, { error: 'Mensaje demasiado largo' });
      req.destroy();
      return;
    }
    partes.push(chunk);
  });
  req.on('end', async () => {
    if (cortado) return;
    try {
      // Petición de servidor a servidor: sin Origin, cookies ni cabeceras del visitante.
      const r = await fetch(N8N + CHAT_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: Buffer.concat(partes),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const cuerpo = await r.text();
      log(ip, req, r.status);
      responder(
        res,
        r.status,
        { ...cors(origin), 'Content-Type': r.headers.get('content-type') ?? 'application/json' },
        cuerpo,
      );
    } catch (error) {
      log(ip, req, 502);
      console.error('  n8n no respondió:', error.message);
      json(res, 502, origin, { error: 'Gymi no está disponible ahora' });
    }
  });
});

server.headersTimeout = 15_000;
server.requestTimeout = TIMEOUT_MS + 10_000;
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Filtro de Gymi escuchando en http://127.0.0.1:${PORT}${CHAT_PATH} → ${N8N}`);
});
