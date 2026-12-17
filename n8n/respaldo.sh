#!/usr/bin/env bash
# Respaldo completo de n8n: base de datos, datos internos de n8n y .env (con la clave de cifrado).
# Uso: ./respaldo.sh   -> crea respaldos/AAAAMMDD-HHMMSS/ con tres archivos.
# Para restaurar, mira la sección "Respaldos" de README.md.
set -euo pipefail
cd "$(dirname "$0")"

destino="respaldos/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$destino"
chmod 700 respaldos "$destino"

echo "1/3 Base de datos (pg_dump)..."
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$destino/n8n.dump"

echo "2/3 Datos internos de n8n (/home/node/.n8n)..."
docker compose exec -T n8n tar -czf - -C /home/node/.n8n . > "$destino/n8n-data.tgz"

echo "3/3 Configuración (.env)..."
cp .env "$destino/env"

chmod 600 "$destino"/*
echo "Respaldo listo en $destino ($(du -sh "$destino" | cut -f1))"
