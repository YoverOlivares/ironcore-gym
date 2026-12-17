export interface OpeningHours {
  label: string;
  /** 0 = domingo … 6 = sábado */
  days: number[];
  open: number;
  close: number;
}

export const site = {
  name: 'IronCore Gym',
  title: 'IronCore Gym — Entrenamiento de fuerza y acondicionamiento en Cajamarca',
  description:
    'Gimnasio de fuerza, HIIT, box y movilidad en Cajamarca. Coaches certificados, horario por clases y tu primera sesión gratis.',
  founded: 2014,
  timeZone: 'America/Lima',
  address: {
    street: 'Jr. Del Batán 318',
    city: 'Cajamarca',
    region: 'Cajamarca',
    country: 'PE',
  },
  contact: {
    phone: '+51 976 543 210',
    whatsapp: 'https://wa.me/51976543210',
    email: 'hola@ironcoregym.pe',
  },
  hours: [
    { label: 'Lun — Vie', days: [1, 2, 3, 4, 5], open: 5, close: 23 },
    { label: 'Sábado', days: [6], open: 6, close: 20 },
    { label: 'Domingo', days: [0], open: 8, close: 14 },
  ] satisfies OpeningHours[],
  socials: [
    { label: 'Instagram', href: 'https://instagram.com/ironcoregym' },
    { label: 'TikTok', href: 'https://tiktok.com/@ironcoregym' },
    { label: 'Facebook', href: 'https://facebook.com/ironcoregym' },
  ],
};

export const nav = [
  { label: 'Programas', href: '#programas' },
  { label: 'Horario', href: '#horario' },
  { label: 'Coaches', href: '#coaches' },
  { label: 'Planes', href: '#planes' },
  { label: 'FAQ', href: '#faq' },
];

export const stats = [
  { value: '1,200', unit: 'm²', label: 'de piso de entrenamiento' },
  { value: '42', unit: '', label: 'clases guiadas por semana' },
  { value: '9', unit: '', label: 'coaches certificados' },
  { value: '850', unit: '+', label: 'miembros activos' },
];

export const disciplines = ['Fuerza', 'HIIT', 'Box', 'Movilidad', 'Spinning', 'Halterofilia', 'Funcional', 'Core'];
