export interface Session {
  time: string;
  program: string;
  coach: string;
  room: string;
  booked: number;
  capacity: number;
}

export interface ScheduleDay {
  /** 0 = domingo … 6 = sábado, igual que Date#getDay */
  day: number;
  short: string;
  name: string;
  sessions: Session[];
}

const weekday = (variant: 'a' | 'b'): Session[] =>
  variant === 'a'
    ? [
        { time: '06:00', program: 'HIIT', coach: 'Lucía Fernández', room: 'Box 2', booked: 18, capacity: 20 },
        { time: '07:15', program: 'Fuerza', coach: 'Carlos Medina', room: 'Rack zone', booked: 9, capacity: 12 },
        { time: '12:30', program: 'Movilidad', coach: 'Valeria Torres', room: 'Estudio', booked: 6, capacity: 16 },
        { time: '18:00', program: 'Box', coach: 'Diego Ramos', room: 'Ring', booked: 14, capacity: 14 },
        { time: '19:15', program: 'Spinning', coach: 'Lucía Fernández', room: 'Cycle', booked: 21, capacity: 24 },
        { time: '20:30', program: 'Fuerza', coach: 'Carlos Medina', room: 'Rack zone', booked: 7, capacity: 12 },
      ]
    : [
        { time: '06:00', program: 'Fuerza', coach: 'Carlos Medina', room: 'Rack zone', booked: 11, capacity: 12 },
        { time: '07:15', program: 'Spinning', coach: 'Lucía Fernández', room: 'Cycle', booked: 15, capacity: 24 },
        { time: '12:30', program: 'HIIT', coach: 'Diego Ramos', room: 'Box 2', booked: 12, capacity: 20 },
        { time: '18:00', program: 'Halterofilia', coach: 'Andrés Quispe', room: 'Plataformas', booked: 6, capacity: 8 },
        { time: '19:15', program: 'Box', coach: 'Diego Ramos', room: 'Ring', booked: 10, capacity: 14 },
        { time: '20:30', program: 'Movilidad', coach: 'Valeria Torres', room: 'Estudio', booked: 4, capacity: 16 },
      ];

export const schedule: ScheduleDay[] = [
  { day: 1, short: 'Lun', name: 'Lunes', sessions: weekday('a') },
  { day: 2, short: 'Mar', name: 'Martes', sessions: weekday('b') },
  { day: 3, short: 'Mié', name: 'Miércoles', sessions: weekday('a') },
  { day: 4, short: 'Jue', name: 'Jueves', sessions: weekday('b') },
  { day: 5, short: 'Vie', name: 'Viernes', sessions: weekday('a') },
  {
    day: 6,
    short: 'Sáb',
    name: 'Sábado',
    sessions: [
      { time: '08:00', program: 'HIIT', coach: 'Lucía Fernández', room: 'Box 2', booked: 20, capacity: 20 },
      { time: '09:30', program: 'Halterofilia', coach: 'Andrés Quispe', room: 'Plataformas', booked: 5, capacity: 8 },
      { time: '11:00', program: 'Movilidad', coach: 'Valeria Torres', room: 'Estudio', booked: 9, capacity: 16 },
    ],
  },
  {
    day: 0,
    short: 'Dom',
    name: 'Domingo',
    sessions: [
      { time: '09:00', program: 'Spinning', coach: 'Lucía Fernández', room: 'Cycle', booked: 13, capacity: 24 },
      { time: '10:30', program: 'Movilidad', coach: 'Valeria Torres', room: 'Estudio', booked: 7, capacity: 16 },
    ],
  },
];
