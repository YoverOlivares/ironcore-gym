export interface FaqItem {
  question: string;
  answer: string;
}

export const faq: FaqItem[] = [
  {
    question: '¿Nunca he entrenado, puedo empezar igual?',
    answer:
      'Sí. Toda membresía arranca con una evaluación física y una semana de adaptación. Ajustamos cargas, volumen y clases a tu punto de partida real.',
  },
  {
    question: '¿Cómo funciona la clase de prueba gratis?',
    answer:
      'Nos dejas tus datos, te escribimos por WhatsApp y eliges una clase del horario. Incluye recorrido por el local y una mini evaluación con un coach.',
  },
  {
    question: '¿Hay matrícula o permanencia mínima?',
    answer:
      'No cobramos matrícula. El plan mensual se cancela cuando quieras; el anual tiene 20% de descuento y se paga por adelantado.',
  },
  {
    question: '¿Necesito reservar las clases?',
    answer:
      'Sí, desde nuestra app o por WhatsApp, hasta 30 minutos antes. Así garantizamos un coach por cada grupo pequeño y equipo para todos.',
  },
  {
    question: '¿Puedo congelar mi membresía?',
    answer:
      'Puedes congelarla hasta 30 días al año por viaje, salud o exámenes, sin costo adicional. Solo avísanos con anticipación.',
  },
  {
    question: '¿Tienen duchas, casilleros y estacionamiento?',
    answer:
      'Duchas con agua caliente, casilleros con candado digital y estacionamiento para bicicletas. Para autos hay convenio con la playa de la esquina.',
  },
];
