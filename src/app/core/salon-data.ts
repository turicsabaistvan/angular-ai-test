import type { OpeningHours, SalonService } from './booking.models';

export const SALON_SERVICES: readonly SalonService[] = [
  {
    id: 'signature-cut',
    name: 'Signature Haircut',
    description: 'Consultation, precision cut, hot towel finish, and styling.',
    price: 32,
    durationMinutes: 45,
    highlighted: true,
  },
  {
    id: 'beard-trim',
    name: 'Beard Trim & Shape',
    description: 'Sharp lines, careful shaping, and a soothing beard oil finish.',
    price: 18,
    durationMinutes: 25,
  },
  {
    id: 'cut-and-beard',
    name: 'Cut & Beard Combo',
    description: 'The full reset: signature haircut paired with a beard sculpt.',
    price: 45,
    durationMinutes: 60,
    highlighted: true,
  },
  {
    id: 'hot-towel-shave',
    name: 'Hot Towel Shave',
    description: 'Traditional straight-razor shave with hot towels and balm.',
    price: 28,
    durationMinutes: 40,
  },
  {
    id: 'styling',
    name: 'Styling & Blow Dry',
    description: 'Wash, blow dry, and a polished finish for any occasion.',
    price: 24,
    durationMinutes: 35,
  },
  {
    id: 'young-gentleman',
    name: 'Young Gentleman Cut',
    description: 'A relaxed, patient cut for our guests aged twelve and under.',
    price: 16,
    durationMinutes: 30,
  },
];

export const OPENING_HOURS: readonly OpeningHours[] = [
  { day: 'Monday', hours: '09:00 – 19:00' },
  { day: 'Tuesday', hours: '09:00 – 19:00' },
  { day: 'Wednesday', hours: '09:00 – 19:00' },
  { day: 'Thursday', hours: '09:00 – 20:00' },
  { day: 'Friday', hours: '09:00 – 20:00' },
  { day: 'Saturday', hours: '09:00 – 17:00' },
  { day: 'Sunday', hours: 'Closed', closed: true },
];

export const SALON = {
  name: 'Fade & Fortune',
  established: 'Est. 2012',
  tagline: 'Classic barbering, modern precision.',
  addressLine1: '14 Copper Lane',
  addressLine2: 'Shoreditch, London E1 6QL',
  phone: '+44 20 7946 0123',
  phoneHref: '+442079460123',
  email: 'hello@fadeandfortune.co.uk',
} as const;
