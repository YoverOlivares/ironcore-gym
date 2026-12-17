#!/bin/bash
# Crea el usuario de base de datos que usa n8n, sin privilegios de superusuario.
# PostgreSQL lo ejecuta una sola vez: cuando inicializa un volumen de datos vacío.
set -euo pipefail

if [ -z "${POSTGRES_NON_ROOT_USER:-}" ] || [ -z "${POSTGRES_NON_ROOT_PASSWORD:-}" ]; then
  echo "init-data.sh: faltan POSTGRES_NON_ROOT_USER o POSTGRES_NON_ROOT_PASSWORD en .env" >&2
  exit 1
fi

# Los valores se pasan como variables de psql (:"..." y :'...'), así se citan de forma segura.
psql -v ON_ERROR_STOP=1 \
  -v usuario="$POSTGRES_NON_ROOT_USER" \
  -v clave="$POSTGRES_NON_ROOT_PASSWORD" \
  -v base="$POSTGRES_DB" \
  --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'EOSQL'
CREATE USER :"usuario" WITH PASSWORD :'clave';
GRANT ALL PRIVILEGES ON DATABASE :"base" TO :"usuario";
GRANT CREATE ON SCHEMA public TO :"usuario";
EOSQL
