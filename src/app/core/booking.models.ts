export interface SalonService {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly durationMinutes: number;
  readonly highlighted?: boolean;
}

export interface OpeningHours {
  readonly day: string;
  readonly hours: string;
  readonly closed?: boolean;
}

export interface BookingDraft {
  name: string;
  email: string;
  phone: string;
  serviceId: string;
  date: string;
  time: string;
  notes: string;
}

export type BookingField = keyof BookingDraft;

export interface BookingErrors {
  name?: string;
  email?: string;
  serviceId?: string;
  date?: string;
  time?: string;
}

export interface BookingConfirmation {
  readonly customerName: string;
  readonly serviceName: string;
  readonly servicePrice: string;
  readonly serviceDuration: string;
  readonly date: string;
  readonly time: string;
  readonly contactEmail: string;
}
