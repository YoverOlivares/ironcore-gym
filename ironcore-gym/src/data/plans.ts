export interface PlanFeature {
  label: string;
  included: boolean;
}

export interface Plan {
  id: string;
  name: string;
  pitch: string;
  monthly: number;
  featured?: boolean;
  features: PlanFeature[];
}

export const ANNUAL_DISCOUNT = 0.2;

export const plans: Plan[] = [
  {
    id: 'base',
    name: 'Base',
    pitch: 'Para entrenar por tu cuenta, con estructura.',
    monthly: 89,
    features: [
      { label: 'Sala de pesas y cardio', included: true },
      { label: 'Horario completo del local', included: true },
      { label: 'Evaluación física inicial', included: true },
      { label: 'Clases guiadas', included: false },
      { label: 'Sesiones 1:1 con coach', included: false },
      { label: 'Plan nutricional', included: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    pitch: 'Clases ilimitadas y seguimiento mensual.',
    monthly: 149,
    featured: true,
    features: [
      { label: 'Sala de pesas y cardio', included: true },
      { label: 'Horario completo del local', included: true },
      { label: 'Evaluación física mensual', included: true },
      { label: 'Clases guiadas ilimitadas', included: true },
      { label: '2 sesiones 1:1 al mes', included: true },
      { label: 'Plan nutricional', included: false },
    ],
  },
  {
    id: 'elite',
    name: 'Elite',
    pitch: 'Programación 100% personal, sin límites.',
    monthly: 239,
    features: [
      { label: 'Sala de pesas y cardio', included: true },
      { label: 'Horario completo del local', included: true },
      { label: 'Evaluación física quincenal', included: true },
      { label: 'Clases guiadas ilimitadas', included: true },
      { label: '8 sesiones 1:1 al mes', included: true },
      { label: 'Plan nutricional personalizado', included: true },
    ],
  },
];
