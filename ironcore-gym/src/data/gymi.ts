import { site } from './site';

/** Textos de la mascota Gymi. Las respuestas las da el flujo de n8n (gymi/gymi-workflow.json). */
export const gymi = {
  name: 'Gymi',
  tagline: 'Tu colega de IronCore',
  greeting:
    '¡Buenas, máquina! Soy **Gymi**, la mancuerna más maja de IronCore 💪\nPregúntame por rutinas, técnica, horarios o planes, ¿vale?',
  hint: '¿Te echo un cable, máquina? 💪',
  suggestions: [
    'Soy principiante, ¿por dónde empiezo?',
    '¿Qué clases hay hoy?',
    '¿Cuánto cuestan los planes?',
    'Ármame una rutina de 3 días',
  ],
  offline: `Uy, ahora mismo no estoy conectado 😅 Escribe al equipo por WhatsApp: ${site.contact.whatsapp}`,
  error: `¡Uf, se me ha caído la barra! 😅 No he podido responder. Prueba otra vez o escribe al equipo por WhatsApp: ${site.contact.whatsapp}`,
  disclaimer: 'Gymi es una IA y puede equivocarse. No compartas datos personales.',
  maxLength: 500,
  timeoutMs: 60_000,
};
