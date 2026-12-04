import { describe, expect, it } from 'vitest';
import type { BookingDraft } from '../../src/app/core/booking.models';
import {
  buildConfirmation,
  formatDuration,
  formatPrice,
  getServiceById,
  isValidEmail,
  validateBooking,
} from '../../src/app/core/booking.utils';
import { SALON_SERVICES } from '../../src/app/core/salon-data';

const validDraft: BookingDraft = {
  name: '  Ada Lovelace  ',
  email: '  ada@example.com  ',
  phone: '+44 7700 900123',
  serviceId: 'signature-cut',
  date: '2026-12-20',
  time: '10:30',
  notes: 'Please keep the top long.',
};

const emptyDraft: BookingDraft = {
  name: '',
  email: '',
  phone: '',
  serviceId: '',
  date: '',
  time: '',
  notes: '',
};

describe('formatPrice', () => {
  it('prefixes whole-pound prices', () => {
    expect(formatPrice(32)).toBe('£32');
    expect(formatPrice(0)).toBe('£0');
  });
});

describe('formatDuration', () => {
  it('renders minute-only durations', () => {
    expect(formatDuration(45)).toBe('45 min');
  });

  it('renders whole-hour durations', () => {
    expect(formatDuration(60)).toBe('1 hr');
    expect(formatDuration(120)).toBe('2 hr');
  });

  it('renders mixed hour and minute durations', () => {
    expect(formatDuration(75)).toBe('1 hr 15 min');
  });

  it('handles zero and invalid input', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(-10)).toBe('0 min');
    expect(formatDuration(Number.NaN)).toBe('0 min');
  });
});

describe('isValidEmail', () => {
  it('accepts practical email addresses', () => {
    expect(isValidEmail('ada@example.com')).toBe(true);
    expect(isValidEmail('  ada.lovelace+salon@example.co.uk  ')).toBe(true);
  });

  it('rejects malformed email addresses', () => {
    expect(isValidEmail('ada@example')).toBe(false);
    expect(isValidEmail('ada.example.com')).toBe(false);
    expect(isValidEmail('ada @example.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('getServiceById', () => {
  it('returns the matching service', () => {
    expect(getServiceById(SALON_SERVICES, 'beard-trim')?.name).toBe('Beard Trim & Shape');
  });

  it('returns undefined for an unknown service', () => {
    expect(getServiceById(SALON_SERVICES, 'not-a-service')).toBeUndefined();
  });
});

describe('validateBooking', () => {
  it('returns no errors for a complete request', () => {
    expect(validateBooking(validDraft, SALON_SERVICES)).toEqual({});
  });

  it('reports every missing required field', () => {
    expect(validateBooking(emptyDraft, SALON_SERVICES)).toEqual({
      name: 'Please enter your name.',
      email: 'Please enter a valid email address.',
      serviceId: 'Please choose a service.',
      date: 'Please choose a preferred date.',
      time: 'Please choose a preferred time.',
    });
  });

  it('rejects an unknown service id', () => {
    expect(
      validateBooking({ ...validDraft, serviceId: 'not-a-service' }, SALON_SERVICES),
    ).toMatchObject({ serviceId: 'Please choose a service.' });
  });
});

describe('buildConfirmation', () => {
  it('builds a formatted confirmation from the draft', () => {
    expect(buildConfirmation(validDraft, SALON_SERVICES)).toEqual({
      customerName: 'Ada Lovelace',
      serviceName: 'Signature Haircut',
      servicePrice: '£32',
      serviceDuration: '45 min',
      date: '2026-12-20',
      time: '10:30',
      contactEmail: 'ada@example.com',
    });
  });

  it('returns null when the service cannot be found', () => {
    expect(
      buildConfirmation({ ...validDraft, serviceId: 'missing' }, SALON_SERVICES),
    ).toBeNull();
  });
});
