export interface MethodStep {
  when: string;
  title: string;
  description: string;
  points: string[];
}

export const method: MethodStep[] = [
  {
    when: 'Semana 0',
    title: 'Evaluamos',
    description: 'Antes de cargar una barra, medimos de dónde partes.',
    points: ['Composición corporal', 'Test de movilidad', 'Fuerza base y cardio'],
  },
  {
    when: 'Semanas 1 – 8',
    title: 'Programamos',
    description: 'Bloques de entrenamiento con progresión semanal según tu objetivo.',
    points: ['Cargas y volumen definidos', 'Clases sugeridas por día', 'Ajustes en cada sesión'],
  },
  {
    when: 'Cada 4 semanas',
    title: 'Medimos',
    description: 'Re-evaluación y revisión de resultados con tu coach.',
    points: ['Comparativa de marcas', 'Reporte de progreso', 'Nuevo bloque de trabajo'],
  },
];
