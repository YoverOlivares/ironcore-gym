# IronCore Gym

Sitio web de **IronCore Gym** (Cajamarca) y **Gymi**, su mascota-chatbot, que contesta con una automatización de n8n.

- **Web publicada:** <https://ironcore-gym-pe.pages.dev> (Cloudflare Pages)
- **Chat Gymi:** responde mientras el túnel de esta Mac esté encendido (ver [Gymi en la web publicada](#gymi-en-la-web-publicada))

## Qué hay en cada carpeta

| Carpeta | Contenido |
|---|---|
| [`ironcore-gym/`](ironcore-gym) | El sitio web, hecho con [Astro](https://astro.build): código en `src/`, informe de auditoría en `auditoria/`. |
| [`gymi/`](gymi) | La automatización de Gymi: el flujo de n8n (`gymi-workflow.json`), su prompt (`prompt-gymi.md`) y `exportar-flujo.sh`. |
| [`gymi/tunel/`](gymi/tunel) | El túnel que une la web publicada con el n8n de esta Mac: filtro de seguridad y script de control. |
| [`n8n/`](n8n) | El n8n en Docker (n8n + PostgreSQL + runners). Ver [`n8n/README.md`](n8n/README.md). |
| [`.claude/`](.claude) | Ajuste para previsualizar el sitio desde Claude Code (`launch.json`). |

## Cómo se conecta todo

```
Visitante ──► ironcore-gym-pe.pages.dev      sitio Astro en Cloudflare Pages
                      │  mensaje del chat (POST)
                      ▼
        https://xxxx.trycloudflare.com       túnel rápido de Cloudflare (cambia en cada arranque)
                      │
                      ▼
   gymi/tunel/filtro-gymi.mjs  (127.0.0.1:5679)
        deja pasar solo el chat de Gymi, solo desde la web, con límites de tamaño y frecuencia
                      │
                      ▼
   n8n (127.0.0.1:5678)  →  flujo de Gymi  →  OpenAI
```

La dirección del chat se fija al **compilar** el sitio con la variable `PUBLIC_GYMI_WEBHOOK_URL`.
Por eso, cada vez que el túnel cambia de dirección hay que volver a publicar la web (el script lo hace solo).

## Requisitos

- **Node.js 22.23 o superior** y npm, para el sitio.
- **Docker** (en Mac: [Colima](https://github.com/abiosoft/colima), `brew install colima docker docker-compose`), para n8n.
- **cloudflared** (`brew install cloudflared`), para el túnel.
- Una cuenta de **Cloudflare**, para publicar con Wrangler (se descarga solo con `npx`).
- Una clave de **OpenAI**, que se guarda como credencial dentro de n8n, nunca en este repositorio.

## Trabajar en el sitio

```bash
cd ironcore-gym
npm install
cp .env.example .env     # opcional: URL del chat para desarrollo (por defecto, n8n local)
npm run dev              # http://localhost:4321
```

Otros comandos: `npm run check` (revisa tipos), `npm run build` (compila a `dist/`), `npm run preview`.
Sin `.env`, el chat aparece pero avisa de que no está conectado y deriva a WhatsApp.

## Publicar el sitio en Cloudflare

La primera vez, inicia sesión (se abre el navegador y autorizas el permiso):

```bash
cd ironcore-gym
npx wrangler login
```

Cada vez que quieras publicar cambios:

```bash
cd ironcore-gym
npm run deploy           # revisa el código, compila y sube a Cloudflare Pages (proyecto ironcore-gym-pe)
```

Si el proyecto no existe todavía en tu cuenta, créalo una vez con
`npx wrangler pages project create ironcore-gym-pe --production-branch main`.

## Poner en marcha n8n y Gymi

Pasos completos en [`n8n/README.md`](n8n/README.md). En resumen:

```bash
cd n8n
cp .env.example .env     # cambia cada "cambia-esto" por un secreto: openssl rand -hex 32
docker compose up -d     # http://localhost:5678
```

Después importa `gymi/gymi-workflow.json` en n8n, asigna tu credencial de OpenAI al nodo del modelo y publica el flujo.
Si modificas el flujo en n8n, guárdalo en el repositorio con `gymi/exportar-flujo.sh`.

## Gymi en la web publicada

El túnel se maneja con un solo script:

```bash
cd gymi/tunel
./gymi-tunel.sh iniciar   # arranca n8n si hace falta, el filtro y el túnel, y vuelve a publicar la web (2-3 min)
./gymi-tunel.sh estado    # ¿está funcionando? ¿con qué dirección?
./gymi-tunel.sh detener   # apaga el túnel; la web queda con Gymi "sin conexión"
```

Lo que conviene saber:

- Es un túnel rápido y gratuito de Cloudflare, **sin garantía de disponibilidad**, pensado para demostraciones.
- Funciona solo mientras la Mac esté encendida y con internet. Si no, la web sigue en línea y Gymi muestra un aviso con el enlace a WhatsApp.
- Con el túnel encendido, la Mac no se duerme sola. Al reiniciarla hay que ejecutar `iniciar` otra vez.
- Cada mensaje del chat gasta crédito de OpenAI: el filtro limita a 20 mensajes cada 10 minutos por visitante y 300 por hora en total (`gymi/tunel/filtro-gymi.mjs`).
- Para algo permanente conviene un dominio propio en Cloudflare con un túnel con nombre: la dirección ya no cambia.

## Seguridad: qué no se sube

El `.gitignore` deja fuera todos los archivos `.env*` (menos los `.env.example`), los respaldos de n8n, el estado del túnel y las exportaciones antiguas del flujo (llevan el correo del propietario de n8n).

- Las credenciales de n8n (por ejemplo la clave de OpenAI) viven cifradas en su base de datos, no en `gymi-workflow.json`.
- Sin `N8N_ENCRYPTION_KEY` no se pueden recuperar esas credenciales: guarda una copia aparte.
- Antes de subir cambios, revisa `git diff`.

## Detalles pendientes

- `astro.config.mjs` fija `site: 'https://www.ironcoregym.pe'`: de ahí salen el sitemap y las direcciones canónicas. Si ese dominio todavía no apunta a la web, cámbialo por `https://ironcore-gym-pe.pages.dev`.
- En n8n, el chat de Gymi permite los orígenes `localhost:4321` y `ironcoregym.pe`. La web publicada en `pages.dev` no necesita estar en la lista porque el filtro del túnel se encarga de CORS. Si algún día la web llama a n8n directamente, añade su dirección en el nodo **Chat web de IronCore**.
