export interface Coach {
  name: string;
  role: string;
  years: number;
  credentials: string[];
  quote: string;
}

export const coaches: Coach[] = [
  {
    name: 'Carlos Medina',
    role: 'Head coach · Fuerza',
    years: 12,
    credentials: ['NSCA-CSCS', 'Powerlifting IPF'],
    quote: 'Lo que no se mide, no mejora.',
  },
  {
    name: 'Lucía Fernández',
    role: 'HIIT · Spinning',
    years: 8,
    credentials: ['ACE Group Fitness', 'Schwinn Cycling'],
    quote: 'La intensidad se gana, no se improvisa.',
  },
  {
    name: 'Diego Ramos',
    role: 'Box · Acondicionamiento',
    years: 10,
    credentials: ['Ex seleccionado regional', 'Entrenador FPB'],
    quote: 'Técnica primero. Potencia después.',
  },
  {
    name: 'Valeria Torres',
    role: 'Movilidad · Recuperación',
    years: 7,
    credentials: ['RYT-500 Yoga', 'FRC Mobility'],
    quote: 'Moverte bien es entrenar mejor.',
  },
];
