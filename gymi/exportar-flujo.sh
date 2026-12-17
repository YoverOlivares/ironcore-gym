#!/usr/bin/env bash
# Exporta el flujo de Gymi desde el n8n que corre en Docker y lo guarda listo para git.
#
#   ./exportar-flujo.sh                 sobrescribe gymi/gymi-workflow.json
#   ./exportar-flujo.sh otra/ruta.json  lo guarda en otro sitio
#
# n8n incluye en la exportación datos de la cuenta propietaria (correo, proyecto) y fechas
# internas. Este script conserva solo lo necesario para importar el flujo en otro n8n.
# Las credenciales no viajan: el nodo de OpenAI solo recuerda el nombre "OpenAI account".
set -euo pipefail

BASE="$(cd "$(dirname "$0")" && pwd)"
DESTINO="${1:-$BASE/gymi-workflow.json}"
ID="GymiChatbotGym01"
CONTENEDOR="${N8N_CONTENEDOR:-n8n-n8n-1}"

docker exec "$CONTENEDOR" n8n export:workflow --id="$ID" 2>/dev/null |
  python3 -I -c '
import json, sys
crudo = sys.stdin.read()
flujo = json.loads(crudo[crudo.index("["):])[0]
conservar = ["id", "name", "description", "active", "isArchived", "nodes", "connections",
             "settings", "staticData", "pinData", "meta", "tags", "versionId"]
limpio = {k: flujo[k] for k in conservar if k in flujo}
json.dump(limpio, open(sys.argv[1], "w"), ensure_ascii=False, indent=2)
print("Guardado: %s (%d nodos)" % (sys.argv[1], len(limpio["nodes"])))
' "$DESTINO"

# El correo del gimnasio (@ironcoregym.pe) es público; cualquier otro correo es dato personal.
OTROS="$(grep -oE '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z.]{2,}' "$DESTINO" | sed 's/\.$//' | grep -v '@ironcoregym\.pe$' || true)"
if [ -n "$OTROS" ]; then
  echo "⚠ El archivo contiene correos que no son del gimnasio. Revísalo antes de subirlo a git:" >&2
  echo "$OTROS" | sort -u >&2
fi
