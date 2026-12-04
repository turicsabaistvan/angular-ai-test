import { Injectable } from '@angular/core';
import type { BookingField } from './booking.models';
import { createBookingState, type BookingState } from './booking-state';

@Injectable({ providedIn: 'root' })
export class BookingStore implements BookingState {
  private readonly state = createBookingState();

  readonly draft = this.state.draft;
  readonly errors = this.state.errors;
  readonly confirmation = this.state.confirmation;
  readonly selectedService = this.state.selectedService;
  readonly hasErrors = this.state.hasErrors;
  readonly submitted = this.state.submitted;

  updateField(field: BookingField, value: string): void {
    this.state.updateField(field, value);
  }

  submit(): boolean {
    return this.state.submit();
  }

  reset(): void {
    this.state.reset();
  }
}
