#!/usr/bin/env bash
# Conecta el chat Gymi de la web publicada (ironcore-gym-pe.pages.dev) con el n8n de esta Mac.
#
#   ./gymi-tunel.sh iniciar   arranca n8n si hace falta, el filtro, el túnel de Cloudflare
#                             y vuelve a publicar la web apuntando al túnel
#   ./gymi-tunel.sh detener   apaga el túnel y el filtro y publica la web con Gymi "sin conexión"
#   ./gymi-tunel.sh estado    dice si está funcionando y con qué dirección
#
# Es un túnel rápido de Cloudflare (*.trycloudflare.com): no necesita dominio,
# pero la dirección cambia cada vez que se inicia. Por eso "iniciar" vuelve a publicar la web.
set -euo pipefail

BASE="$(cd "$(dirname "$0")" && pwd)"
WEB="$(cd "$BASE/../../ironcore-gym" && pwd)"
# Carpeta con el compose de n8n: la instalación de esta Mac (~/n8n) o, si no existe, la copia del repositorio.
N8N_DIR="${N8N_DIR:-$HOME/n8n}"
[ -f "$N8N_DIR/compose.yaml" ] || N8N_DIR="$(cd "$BASE/../../n8n" && pwd)"
RUN="$BASE/.run"
# Mientras exista, cualquier "npm run deploy" publica la web apuntando al túnel (tiene prioridad sobre .env.production).
ENV_TUNEL="$WEB/.env.production.local"
FILTRO_PORT=5679
CHAT_PATH="/webhook/b2000000-0000-4000-8000-0000000000aa/chat"
ORIGEN_WEB="https://ironcore-gym-pe.pages.dev"
mkdir -p "$RUN"

vivo() { [ -f "$RUN/$1.pid" ] && kill -0 "$(cat "$RUN/$1.pid")" 2>/dev/null; }

parar() {
  if vivo "$1"; then kill "$(cat "$RUN/$1.pid")" 2>/dev/null || true; fi
  rm -f "$RUN/$1.pid"
}

esperar() { # esperar <segundos> <comando...>: reintenta hasta que el comando funcione
  local limite=$1; shift
  for _ in $(seq 1 "$limite"); do "$@" >/dev/null 2>&1 && return 0; sleep 1; done
  return 1
}

n8n_ok() { curl -sf -o /dev/null --max-time 3 http://127.0.0.1:5678/healthz; }
filtro_ok() { [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:$FILTRO_PORT/")" = 404 ]; }
# Cloudflare tarda 1-2 min en publicar la dirección del túnel. Se pregunta a su servidor DNS
# (no al de la Mac ni al del router) para que ninguno se quede con un "no existe" en caché.
dns_ok() { [ -n "$(dig +short "${1#https://}" A @kevin.ns.cloudflare.com 2>/dev/null | head -1)" ]; }
tunel_ok() {
  [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 --doh-url https://1.1.1.1/dns-query \
    -X OPTIONS "$1$CHAT_PATH" -H "Origin: $ORIGEN_WEB" -H 'Access-Control-Request-Method: POST')" = 204 ]
}

publicar() { # usa la dirección de $ENV_TUNEL; si no existe, Gymi queda "sin conexión"
  echo "→ Publicando la web en Cloudflare Pages..."
  (cd "$WEB" && npm run deploy --silent) 2>&1 | grep -E 'Deployment complete|ERROR|error' || true
}

iniciar() {
  if vivo tunel && [ -f "$RUN/url" ]; then
    if tunel_ok "$(cat "$RUN/url")"; then
      echo "Ya está funcionando: $(cat "$RUN/url")"
      exit 0
    fi
    # Los túneles rápidos de Cloudflare se dan de baja solos tras un corte o un día de uso:
    # el proceso sigue vivo, pero la dirección ya no existe. Hay que crear uno nuevo.
    echo "→ El túnel anterior ya no responde (Cloudflare lo dio de baja): creando uno nuevo..."
  fi
  parar tunel; parar filtro; parar caffeinate

  if ! n8n_ok; then
    echo "→ n8n no responde: arrancando Colima y n8n..."
    colima status >/dev/null 2>&1 || colima start
    (cd "$N8N_DIR" && docker compose up -d)
    esperar 180 n8n_ok || { echo "✘ n8n no arrancó. Revisa: cd ~/n8n && docker compose logs n8n"; exit 1; }
  fi
  echo "✓ n8n funcionando"

  nohup node "$BASE/filtro-gymi.mjs" >>"$RUN/filtro.log" 2>&1 &
  echo $! >"$RUN/filtro.pid"
  esperar 15 filtro_ok || { echo "✘ El filtro no arrancó. Mira $RUN/filtro.log"; parar filtro; exit 1; }
  echo "✓ Filtro escuchando en 127.0.0.1:$FILTRO_PORT"

  : >"$RUN/tunel.log"
  nohup cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:$FILTRO_PORT" >>"$RUN/tunel.log" 2>&1 &
  echo $! >"$RUN/tunel.pid"
  local url=""
  for _ in $(seq 1 60); do
    url="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$RUN/tunel.log" | head -1 || true)"
    [ -n "$url" ] && break
    sleep 1
  done
  [ -n "$url" ] || { echo "✘ Cloudflare no dio dirección. Mira $RUN/tunel.log"; parar tunel; parar filtro; exit 1; }
  echo "→ Túnel creado: $url (Cloudflare tarda 1-2 min en publicarlo...)"
  esperar 240 dns_ok "$url" || { echo "✘ Cloudflare no publicó la dirección. Prueba otra vez: $0 iniciar"; parar tunel; parar filtro; exit 1; }
  esperar 60 tunel_ok "$url" || { echo "✘ El túnel no responde. Mira $RUN/tunel.log"; parar tunel; parar filtro; exit 1; }
  echo "$url" >"$RUN/url"
  echo "✓ Túnel funcionando"

  # Mientras el túnel esté encendido, la Mac no se duerme sola (la pantalla sí puede apagarse).
  nohup caffeinate -i -w "$(cat "$RUN/tunel.pid")" >/dev/null 2>&1 &
  echo $! >"$RUN/caffeinate.pid"

  printf '# Lo crea y lo borra gymi/tunel/gymi-tunel.sh\nPUBLIC_GYMI_WEBHOOK_URL=%s\n' "$url$CHAT_PATH" >"$ENV_TUNEL"
  publicar
  echo
  echo "Listo: Gymi responde en $ORIGEN_WEB mientras esta Mac esté encendida."
  echo "Para apagarlo: $0 detener"
}

detener() {
  parar tunel; parar filtro; parar caffeinate
  rm -f "$RUN/url" "$ENV_TUNEL"
  echo "✓ Túnel y filtro apagados (n8n sigue encendido)"
  publicar
  echo "Listo: la web muestra a Gymi \"sin conexión\" con el enlace a WhatsApp."
}

estado() {
  if vivo tunel && [ -f "$RUN/url" ]; then
    local url; url="$(cat "$RUN/url")"
    echo "Túnel: encendido → $url"
    if tunel_ok "$url"; then echo "Responde: sí"; else echo "Responde: NO (prueba: $0 detener && $0 iniciar)"; fi
  else
    echo "Túnel: apagado"
  fi
  if vivo filtro; then echo "Filtro: encendido"; else echo "Filtro: apagado"; fi
  if n8n_ok; then echo "n8n: encendido"; else echo "n8n: apagado"; fi
  [ -f "$RUN/filtro.log" ] && { echo "Últimas peticiones:"; tail -5 "$RUN/filtro.log"; }
  return 0
}

case "${1:-}" in
  iniciar) iniciar ;;
  detener) detener ;;
  estado) estado ;;
  *) echo "Uso: $0 {iniciar|detener|estado}"; exit 1 ;;
esac
