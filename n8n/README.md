# n8n para IronCore

Esta carpeta define el n8n que da vida a **Gymi**, el chatbot de la web: n8n, PostgreSQL y los task runners, en Docker.
El flujo de Gymi está en [`../gymi/gymi-workflow.json`](../gymi/gymi-workflow.json).

> Es una copia de referencia de la carpeta `~/n8n` de la Mac del proyecto, sin el archivo `.env` (que lleva secretos).
> Si cambias algo en `~/n8n/compose.yaml`, cópialo aquí; y al revés.

| Archivo | Para qué sirve |
|---|---|
| `compose.yaml` | Los tres contenedores: n8n, PostgreSQL 18 y los runners del Code node. n8n solo escucha en `127.0.0.1`. |
| `.env.example` | Variables que necesita. Cópialo como `.env` y rellena los secretos. |
| `init-data.sh` | Crea en PostgreSQL el usuario sin privilegios que usa n8n (solo la primera vez). |
| `respaldo.sh` | Respaldo completo (base de datos, datos de n8n y `.env`) en `respaldos/`, que no se sube a git. |
| `archivos/` | Carpeta compartida con n8n (`/home/node/.n8n-files/` dentro del contenedor). |

## Puesta en marcha

Necesitas Docker. En Mac, [Colima](https://github.com/abiosoft/colima) con `brew install colima docker docker-compose` y `colima start`.

```bash
cd n8n
cp .env.example .env        # y cambia cada "cambia-esto" por un secreto: openssl rand -hex 32
docker compose up -d
```

Abre <http://localhost:5678>. La primera vez te pide crear la cuenta de propietario.

## Cargar el flujo de Gymi

1. En n8n: **Workflows → Import from file** y elige `gymi/gymi-workflow.json`.
2. En el nodo **Modelo GPT-6 Luna**, crea o elige tu credencial de OpenAI (la clave no viaja en el archivo).
3. Publica (activa) el flujo. Su dirección de chat queda en:
   `http://localhost:5678/webhook/b2000000-0000-4000-8000-0000000000aa/chat`

## Si cambias el flujo

Expórtalo otra vez con el script, que quita los datos de la cuenta propietaria (correo, proyecto):

```bash
gymi/exportar-flujo.sh
```

Sobrescribe `gymi/gymi-workflow.json`. Antes de hacer commit, revisa el cambio con `git diff`.

## Más información

El README completo de esa instalación (actualizar n8n, restaurar respaldos, Colima) está en `~/n8n/README.md`.
