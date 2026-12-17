/**
 * Chat de Gymi: habla con el Chat Trigger de n8n en modo "Embedded Chat".
 * Petición: POST { action: 'sendMessage', sessionId, chatInput } → respuesta { output }.
 * La conversación vive en sessionStorage (se borra al cerrar la pestaña) y n8n
 * recuerda el contexto con el mismo sessionId.
 */

type Role = 'user' | 'bot';

interface ChatMessage {
  role: Role;
  text: string;
  error?: boolean;
}

interface ChatState {
  sessionId: string;
  messages: ChatMessage[];
  hintSeen: boolean;
}

interface GymiConfig {
  endpoint: string;
  whatsapp: string;
  greeting: string;
  offline: string;
  error: string;
  maxLength: number;
  timeoutMs: number;
}

const STORAGE_KEY = 'ironcore:gymi:v1';
const MAX_STORED = 40;
const HINT_DELAY_MS = 6000;
const HINT_DURATION_MS = 15000;

export function initGymi(root: HTMLElement): void {
  const loaded = readConfig(root);
  if (!loaded) return;
  const config: GymiConfig = loaded;

  const $ = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const fab = $<HTMLButtonElement>('[data-gymi-fab]');
  const fabLabel = $<HTMLElement>('[data-gymi-fab-label]');
  const panel = $<HTMLElement>('[data-gymi-panel]');
  const log = $<HTMLOListElement>('[data-gymi-log]');
  const form = $<HTMLFormElement>('[data-gymi-form]');
  const input = $<HTMLTextAreaElement>('[data-gymi-input]');
  const send = $<HTMLButtonElement>('[data-gymi-send]');
  const suggestions = $<HTMLElement>('[data-gymi-suggestions]');
  const hint = $<HTMLElement>('[data-gymi-hint]');

  const finePointer = window.matchMedia('(pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const autoGrowFallback = !CSS.supports('field-sizing', 'content');

  let state = loadState();
  let busy = false;
  let hintTimer = 0;
  const hasUserMessages = () => state.messages.some((m) => m.role === 'user');

  if (state.messages.length === 0) state.messages.push({ role: 'bot', text: config.greeting });
  renderLog();

  /* ---------- Abrir y cerrar ---------- */

  const isOpen = () => !panel.hidden;

  function open(): void {
    if (isOpen()) return;
    panel.hidden = false;
    root.toggleAttribute('data-open', true);
    document.body.toggleAttribute('data-gymi-open', true);
    fab.setAttribute('aria-expanded', 'true');
    fabLabel.textContent = 'Cerrar chat con Gymi';
    hideHint();
    scrollToEnd();
    // En móvil no abrimos el teclado de golpe: el foco va al panel.
    if (finePointer.matches) input.focus({ preventScroll: true });
    else panel.focus({ preventScroll: true });
  }

  function close(): void {
    if (!isOpen()) return;
    panel.hidden = true;
    root.toggleAttribute('data-open', false);
    document.body.toggleAttribute('data-gymi-open', false);
    fab.setAttribute('aria-expanded', 'false');
    fabLabel.textContent = 'Abrir chat con Gymi';
    fab.focus({ preventScroll: true });
  }

  fab.addEventListener('click', () => (isOpen() ? close() : open()));
  $<HTMLButtonElement>('[data-gymi-close]').addEventListener('click', close);
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  });

  /* ---------- Globo de saludo ---------- */

  function hideHint(): void {
    window.clearTimeout(hintTimer);
    hint.hidden = true;
    if (!state.hintSeen) {
      state.hintSeen = true;
      saveState(state);
    }
  }

  if (!state.hintSeen && !hasUserMessages()) {
    hintTimer = window.setTimeout(() => {
      if (isOpen()) return;
      hint.hidden = false;
      hintTimer = window.setTimeout(hideHint, HINT_DURATION_MS);
    }, HINT_DELAY_MS);
  }

  $<HTMLButtonElement>('[data-gymi-hint-open]').addEventListener('click', open);
  $<HTMLButtonElement>('[data-gymi-hint-close]').addEventListener('click', hideHint);

  /* ---------- Parpadeo (un instante cada pocos segundos) ---------- */

  function scheduleBlink(): void {
    window.setTimeout(
      () => {
        if (!document.hidden && !reduceMotion.matches) {
          root.classList.add('is-blinking');
          window.setTimeout(() => root.classList.remove('is-blinking'), 150);
        }
        scheduleBlink();
      },
      2800 + Math.random() * 3600,
    );
  }
  scheduleBlink();

  /* ---------- Enviar mensajes ---------- */

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void ask(input.value);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  input.addEventListener('input', () => {
    if (autoGrowFallback) autoGrow();
    updateSendButton();
  });

  suggestions.addEventListener('click', (event) => {
    const chip = (event.target as Element).closest<HTMLButtonElement>('[data-gymi-suggestion]');
    if (chip?.textContent) void ask(chip.textContent);
  });

  $<HTMLButtonElement>('[data-gymi-reset]').addEventListener('click', () => {
    if (busy) return;
    state = { sessionId: newSessionId(), messages: [{ role: 'bot', text: config.greeting }], hintSeen: true };
    saveState(state);
    renderLog();
    input.value = '';
    if (autoGrowFallback) autoGrow();
    updateSendButton();
    input.focus({ preventScroll: true });
  });

  async function ask(raw: string, { retry = false } = {}): Promise<void> {
    if (busy) return;
    const text = raw.trim().slice(0, config.maxLength);
    if (!text) return;

    if (!retry) {
      addMessage({ role: 'user', text });
      input.value = '';
      if (autoGrowFallback) autoGrow();
    }

    if (!config.endpoint) {
      addMessage({ role: 'bot', text: config.offline, error: true });
      return;
    }

    setBusy(true);
    const typing = showTyping();
    try {
      const reply = await requestReply(text);
      typing.remove();
      addMessage({ role: 'bot', text: reply });
    } catch (error) {
      console.warn('[Gymi] No se pudo obtener respuesta:', error);
      typing.remove();
      const failure: ChatMessage = { role: 'bot', text: config.error, error: true };
      addRetryButton(addMessage(failure), failure, text);
    } finally {
      setBusy(false);
    }
  }

  async function requestReply(text: string): Promise<string> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), config.timeoutMs);
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sendMessage', sessionId: state.sessionId, chatInput: text }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const output = extractOutput(await response.json());
      if (!output) throw new Error('Respuesta vacía');
      return output;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function setBusy(value: boolean): void {
    busy = value;
    root.toggleAttribute('data-busy', value);
    log.setAttribute('aria-busy', String(value));
    updateSendButton();
  }

  function updateSendButton(): void {
    send.disabled = busy || input.value.trim() === '';
  }

  function autoGrow(): void {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight + 2, 140)}px`;
  }

  /* ---------- Pintar la conversación ---------- */

  function renderLog(): void {
    log.replaceChildren(...state.messages.map(renderMessage));
    suggestions.hidden = hasUserMessages();
    scrollToEnd();
  }

  function addMessage(message: ChatMessage): HTMLLIElement {
    state.messages.push(message);
    state.messages = state.messages.slice(-MAX_STORED);
    saveState(state);
    suggestions.hidden = hasUserMessages();

    const item = renderMessage(message);
    log.append(item);
    // Una respuesta larga se lee desde su principio, no desde el final.
    if (message.role === 'bot' && item.offsetHeight > log.clientHeight * 0.7) {
      log.scrollTop = item.offsetTop - 12;
    } else {
      scrollToEnd();
    }
    return item;
  }

  function addRetryButton(item: HTMLLIElement, failure: ChatMessage, text: string): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gymi-retry';
    button.textContent = 'Reintentar';
    button.addEventListener('click', () => {
      // El aviso de error desaparece y la misma pregunta se vuelve a enviar.
      state.messages = state.messages.filter((m) => m !== failure);
      saveState(state);
      item.remove();
      void ask(text, { retry: true });
    });
    item.querySelector('.gymi-bubble')?.append(button);
    scrollToEnd();
  }

  function showTyping(): HTMLLIElement {
    const item = document.createElement('li');
    item.className = 'gymi-msg gymi-msg--bot';
    const bubble = document.createElement('div');
    bubble.className = 'gymi-bubble';
    const dots = document.createElement('span');
    dots.className = 'gymi-typing';
    dots.setAttribute('aria-hidden', 'true');
    dots.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = 'Gymi está escribiendo…';
    bubble.append(dots, label);
    item.append(bubble);
    log.append(item);
    scrollToEnd();
    return item;
  }

  function scrollToEnd(): void {
    log.scrollTop = log.scrollHeight;
  }

  updateSendButton();
}

/* ---------- Configuración y almacenamiento ---------- */

function readConfig(root: HTMLElement): GymiConfig | null {
  const node = root.querySelector('[data-gymi-config]');
  try {
    return JSON.parse(node?.textContent ?? '') as GymiConfig;
  } catch {
    console.warn('[Gymi] Falta la configuración del chat.');
    return null;
  }
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  return (m.role === 'user' || m.role === 'bot') && typeof m.text === 'string';
}

function loadState(): ChatState {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<ChatState>;
      if (typeof saved.sessionId === 'string' && /^[\w-]{8,64}$/.test(saved.sessionId) && Array.isArray(saved.messages)) {
        return {
          sessionId: saved.sessionId,
          messages: saved.messages.filter(isChatMessage).slice(-MAX_STORED),
          hintSeen: saved.hintSeen === true,
        };
      }
    }
  } catch {
    // sessionStorage bloqueado o datos corruptos: empezamos de cero.
  }
  return { sessionId: newSessionId(), messages: [], hintSeen: false };
}

function saveState(state: ChatState): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Sin almacenamiento la conversación sigue funcionando, solo no sobrevive a una recarga.
  }
}

function newSessionId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function extractOutput(data: unknown): string {
  const first: unknown = Array.isArray(data) ? data[0] : data;
  if (first && typeof first === 'object') {
    const record = first as Record<string, unknown>;
    for (const key of ['output', 'text', 'message']) {
      const value = record[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  return '';
}

/* ---------- Mini markdown seguro (solo nodos de texto, nunca innerHTML) ---------- */

function renderMessage(message: ChatMessage): HTMLLIElement {
  const item = document.createElement('li');
  item.className = `gymi-msg gymi-msg--${message.role}${message.error ? ' gymi-msg--error' : ''}`;

  const who = document.createElement('span');
  who.className = 'sr-only';
  who.textContent = message.role === 'user' ? 'Tú: ' : 'Gymi: ';

  const bubble = document.createElement('div');
  bubble.className = 'gymi-bubble';
  if (message.role === 'bot') bubble.append(renderRich(message.text));
  else bubble.textContent = message.text;

  item.append(who, bubble);
  return item;
}

function renderRich(text: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  let paragraph: string[] = [];
  let list: HTMLUListElement | HTMLOListElement | null = null;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const p = document.createElement('p');
    appendInline(p, paragraph.join('\n'));
    fragment.append(p);
    paragraph = [];
  };

  for (const rawLine of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.+)$/);
    const numbered = line.match(/^\s*(\d{1,2})[.)]\s+(.+)$/);

    if (bullet || numbered) {
      flushParagraph();
      const tag = bullet ? 'ul' : 'ol';
      if (!list || list.tagName.toLowerCase() !== tag) {
        list = document.createElement(tag);
        if (numbered && numbered[1] !== '1') (list as HTMLOListElement).start = Number(numbered[1]);
        fragment.append(list);
      }
      const li = document.createElement('li');
      appendInline(li, bullet ? bullet[1] : numbered![2]);
      list.append(li);
      continue;
    }

    list = null;
    if (line.trim() === '') flushParagraph();
    else paragraph.push(line.replace(/^#{1,6}\s+/, ''));
  }
  flushParagraph();
  return fragment;
}

const INLINE = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+)/g;

function appendInline(parent: HTMLElement, text: string): void {
  text.split('\n').forEach((line, index) => {
    if (index > 0) parent.append(document.createElement('br'));
    let last = 0;
    for (const match of line.matchAll(INLINE)) {
      const start = match.index ?? 0;
      if (start > last) parent.append(line.slice(last, start));

      if (match[1] !== undefined) {
        const strong = document.createElement('strong');
        strong.textContent = match[1];
        parent.append(strong);
      } else if (match[3] !== undefined) {
        parent.append(makeLink(match[3], match[2]));
      } else if (match[4] !== undefined) {
        const trailing = match[4].match(/[.,;:!?)\]]+$/)?.[0] ?? '';
        parent.append(makeLink(match[4].slice(0, match[4].length - trailing.length)));
        if (trailing) parent.append(trailing);
      }
      last = start + match[0].length;
    }
    if (last < line.length) parent.append(line.slice(last));
  });
}

function makeLink(href: string, label?: string): Node {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return document.createTextNode(label ?? href);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return document.createTextNode(label ?? href);

  const link = document.createElement('a');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  if (url.hostname === 'wa.me' || url.hostname.endsWith('whatsapp.com')) {
    link.className = 'gymi-wa';
    link.textContent = 'Escribir por WhatsApp ↗';
  } else {
    link.textContent = label ?? `${url.hostname.replace(/^www\./, '')}${url.pathname.length > 1 ? url.pathname : ''}`;
  }
  return link;
}
