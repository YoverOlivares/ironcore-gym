export interface Testimonial {
  metric: string;
  metricLabel: string;
  quote: string;
  name: string;
  detail: string;
}

export const testimonials: Testimonial[] = [
  {
    metric: '−14 kg',
    metricLabel: 'en 20 semanas',
    quote:
      'Probé tres gimnasios antes. Aquí fue la primera vez que alguien revisó mis números cada mes y ajustó el plan. Eso lo cambió todo.',
    name: 'Mariela C.',
    detail: 'Miembro Pro · desde 2024',
  },
  {
    metric: '+45 kg',
    metricLabel: 'en sentadilla',
    quote:
      'Llegué sin saber armar una barra. Carlos me enseñó técnica antes de cargar peso, y hoy compito en mi primer meet de powerlifting.',
    name: 'Jhonatan R.',
    detail: 'Miembro Elite · desde 2023',
  },
  {
    metric: '0',
    metricLabel: 'dolor lumbar',
    quote:
      'Venía por la espalda, no por estética. Movilidad dos veces por semana y fuerza bien dosificada. Volví a correr sin dolor.',
    name: 'Rosa T.',
    detail: 'Miembro Pro · desde 2025',
  },
];
