import { computed, signal, type Signal } from '@angular/core';
import type {
  BookingConfirmation,
  BookingDraft,
  BookingErrors,
  BookingField,
  SalonService,
} from './booking.models';
import { buildConfirmation, getServiceById, validateBooking } from './booking.utils';
import { SALON_SERVICES } from './salon-data';

export const EMPTY_BOOKING: BookingDraft = {
  name: '',
  email: '',
  phone: '',
  serviceId: '',
  date: '',
  time: '',
  notes: '',
};

export interface BookingState {
  readonly draft: Signal<BookingDraft>;
  readonly errors: Signal<BookingErrors>;
  readonly confirmation: Signal<BookingConfirmation | null>;
  readonly selectedService: Signal<SalonService | null>;
  readonly hasErrors: Signal<boolean>;
  readonly submitted: Signal<boolean>;
  updateField(field: BookingField, value: string): void;
  submit(): boolean;
  reset(): void;
}

export function createBookingState(
  services: readonly SalonService[] = SALON_SERVICES,
): BookingState {
  const draft = signal<BookingDraft>({ ...EMPTY_BOOKING });
  const errors = signal<BookingErrors>({});
  const confirmation = signal<BookingConfirmation | null>(null);
  const submitted = signal(false);

  const selectedService = computed(
    () => getServiceById(services, draft().serviceId) ?? null,
  );
  const hasErrors = computed(() => Object.keys(errors()).length > 0);

  function updateField(field: BookingField, value: string): void {
    draft.update((current) => ({ ...current, [field]: value }));

    if (submitted()) {
      errors.set(validateBooking(draft(), services));
    }
  }

  function submit(): boolean {
    submitted.set(true);

    const nextErrors = validateBooking(draft(), services);
    errors.set(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      confirmation.set(null);
      return false;
    }

    const nextConfirmation = buildConfirmation(draft(), services);
    confirmation.set(nextConfirmation);

    return nextConfirmation !== null;
  }

  function reset(): void {
    draft.set({ ...EMPTY_BOOKING });
    errors.set({});
    confirmation.set(null);
    submitted.set(false);
  }

  return {
    draft: draft.asReadonly(),
    errors: errors.asReadonly(),
    confirmation: confirmation.asReadonly(),
    selectedService,
    hasErrors,
    submitted: submitted.asReadonly(),
    updateField,
    submit,
    reset,
  };
}
