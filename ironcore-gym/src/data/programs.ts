export interface Program {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** 1 (suave) a 5 (máxima) */
  intensity: 1 | 2 | 3 | 4 | 5;
  duration: number;
  level: string;
}

export const programs: Program[] = [
  {
    id: 'fuerza',
    name: 'Fuerza',
    tagline: 'Barra, rack y progresión',
    description:
      'Ciclos de 8 semanas sobre sentadilla, peso muerto y press. Cargas registradas sesión a sesión para que veas el progreso en números.',
    intensity: 4,
    duration: 60,
    level: 'Todos los niveles',
  },
  {
    id: 'hiit',
    name: 'HIIT',
    tagline: 'Intervalos sin tregua',
    description:
      'Bloques de trabajo de 20 a 40 segundos con remo, assault bike y peso corporal. Máximo gasto calórico en el mínimo tiempo.',
    intensity: 5,
    duration: 45,
    level: 'Intermedio',
  },
  {
    id: 'box',
    name: 'Box',
    tagline: 'Técnica y acondicionamiento',
    description:
      'Guardia, desplazamientos y combinaciones en saco y paos. Trabajo de cardio real y coordinación, sin sparring obligatorio.',
    intensity: 4,
    duration: 50,
    level: 'Todos los niveles',
  },
  {
    id: 'halterofilia',
    name: 'Halterofilia',
    tagline: 'Arranque y envión',
    description:
      'Técnica olímpica por fases, con análisis en video. Potencia, velocidad y movilidad que se transfieren a cualquier deporte.',
    intensity: 4,
    duration: 75,
    level: 'Intermedio · Avanzado',
  },
  {
    id: 'spinning',
    name: 'Spinning',
    tagline: 'Ritmo y resistencia',
    description:
      'Sesiones por zonas de frecuencia cardiaca con música en vivo. Mejora tu base aeróbica sin impacto articular.',
    intensity: 3,
    duration: 45,
    level: 'Todos los niveles',
  },
  {
    id: 'movilidad',
    name: 'Movilidad',
    tagline: 'Recupera y rinde más',
    description:
      'Yoga funcional, control articular y respiración. La pieza que hace que todo lo demás funcione y te mantenga sin lesiones.',
    intensity: 1,
    duration: 50,
    level: 'Todos los niveles',
  },
];
