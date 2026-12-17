interface ImportMetaEnv {
  /** URL del Chat Trigger de n8n (modo Embedded Chat) que responde como Gymi. */
  readonly PUBLIC_GYMI_WEBHOOK_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
