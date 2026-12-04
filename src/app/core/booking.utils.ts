import type {
  BookingConfirmation,
  BookingDraft,
  BookingErrors,
  SalonService,
} from './booking.models';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function formatPrice(price: number): string {
  return `£${price}`;
}

export function formatDuration(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return '0 min';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  if (minutes === 0) {
    return `${hours} hr`;
  }

  return `${hours} hr ${minutes} min`;
}

export function getServiceById(
  services: readonly SalonService[],
  id: string,
): SalonService | undefined {
  return services.find((service) => service.id === id);
}

export function validateBooking(
  draft: BookingDraft,
  services: readonly SalonService[],
): BookingErrors {
  const errors: BookingErrors = {};

  if (!draft.name.trim()) {
    errors.name = 'Please enter your name.';
  }

  if (!isValidEmail(draft.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!getServiceById(services, draft.serviceId)) {
    errors.serviceId = 'Please choose a service.';
  }

  if (!draft.date) {
    errors.date = 'Please choose a preferred date.';
  }

  if (!draft.time) {
    errors.time = 'Please choose a preferred time.';
  }

  return errors;
}

export function buildConfirmation(
  draft: BookingDraft,
  services: readonly SalonService[],
): BookingConfirmation | null {
  const service = getServiceById(services, draft.serviceId);

  if (!service) {
    return null;
  }

  return {
    customerName: draft.name.trim(),
    serviceName: service.name,
    servicePrice: formatPrice(service.price),
    serviceDuration: formatDuration(service.durationMinutes),
    date: draft.date,
    time: draft.time,
    contactEmail: draft.email.trim(),
  };
}
