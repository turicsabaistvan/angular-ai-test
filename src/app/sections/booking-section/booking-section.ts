import { Component, inject } from '@angular/core';
import type { BookingField, SalonService } from '../../core/booking.models';
import { formatDuration, formatPrice } from '../../core/booking.utils';
import { BookingStore } from '../../core/booking-store';
import { SALON, SALON_SERVICES } from '../../core/salon-data';

@Component({
  selector: 'app-booking-section',
  template: `
    <section class="section booking-section" id="booking" data-testid="booking-section">
      <div class="container booking-grid">
        <div class="booking-main">
          <p class="eyebrow">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            Reserve your chair
          </p>
          <h2>Book an appointment</h2>
          <p class="booking-intro">
            Tell us what you need and when suits you. We will email a confirmation
            within one working day.
          </p>

          @if (store.confirmation(); as confirmation) {
            <div
              class="confirmation"
              data-testid="booking-confirmation"
              role="status"
              aria-live="polite"
            >
              <span class="confirmation-mark" aria-hidden="true">✓</span>
              <h3>Booking request received</h3>
              <p>
                Thanks, {{ confirmation.customerName }}. We have your request for
                <strong>{{ confirmation.serviceName }}</strong>.
              </p>

              <dl class="confirmation-details">
                <div>
                  <dt>Service</dt>
                  <dd>{{ confirmation.serviceName }}</dd>
                </div>
                <div>
                  <dt>When</dt>
                  <dd>{{ confirmation.date }} at {{ confirmation.time }}</dd>
                </div>
                <div>
                  <dt>Price</dt>
                  <dd>{{ confirmation.servicePrice }} · {{ confirmation.serviceDuration }}</dd>
                </div>
                <div>
                  <dt>Confirmation to</dt>
                  <dd>{{ confirmation.contactEmail }}</dd>
                </div>
              </dl>

              <p class="confirmation-note">
                This is a request, not a final booking. We will email you shortly
                to confirm the exact time.
              </p>

              <button
                class="btn btn-ghost"
                type="button"
                data-testid="booking-reset"
                (click)="startNewBooking()"
              >
                Book another appointment
              </button>
            </div>
          } @else {
            <form class="booking-form" novalidate (submit)="onSubmit($event)">
              <div class="form-row">
                <div class="field">
                  <label for="booking-name">Full name</label>
                  <input
                    id="booking-name"
                    name="name"
                    type="text"
                    autocomplete="name"
                    placeholder="Ada Lovelace"
                    [value]="store.draft().name"
                    [attr.aria-invalid]="store.errors().name ? 'true' : null"
                    [attr.aria-describedby]="store.errors().name ? 'booking-name-error' : null"
                    (input)="onInput('name', $event)"
                  />
                  @if (store.errors().name; as error) {
                    <p class="field-error" id="booking-name-error" role="alert">{{ error }}</p>
                  }
                </div>

                <div class="field">
                  <label for="booking-email">Email address</label>
                  <input
                    id="booking-email"
                    name="email"
                    type="email"
                    autocomplete="email"
                    placeholder="ada@example.com"
                    [value]="store.draft().email"
                    [attr.aria-invalid]="store.errors().email ? 'true' : null"
                    [attr.aria-describedby]="store.errors().email ? 'booking-email-error' : null"
                    (input)="onInput('email', $event)"
                  />
                  @if (store.errors().email; as error) {
                    <p class="field-error" id="booking-email-error" role="alert">{{ error }}</p>
                  }
                </div>
              </div>

              <div class="form-row">
                <div class="field">
                  <label for="booking-phone">Phone number <span class="optional">(optional)</span></label>
                  <input
                    id="booking-phone"
                    name="phone"
                    type="tel"
                    autocomplete="tel"
                    placeholder="+44 7700 900123"
                    [value]="store.draft().phone"
                    (input)="onInput('phone', $event)"
                  />
                </div>

                <div class="field">
                  <label for="booking-service">Service</label>
                  <select
                    id="booking-service"
                    name="serviceId"
                    [value]="store.draft().serviceId"
                    [attr.aria-invalid]="store.errors().serviceId ? 'true' : null"
                    [attr.aria-describedby]="store.errors().serviceId ? 'booking-service-error' : null"
                    (change)="onInput('serviceId', $event)"
                  >
                    <option value="">Choose a service</option>
                    @for (service of services; track service.id) {
                      <option [value]="service.id">
                        {{ service.name }} — {{ formatPrice(service.price) }} · {{ formatDuration(service.durationMinutes) }}
                      </option>
                    }
                  </select>
                  @if (store.errors().serviceId; as error) {
                    <p class="field-error" id="booking-service-error" role="alert">{{ error }}</p>
                  } @else if (store.selectedService(); as selected) {
                    <p class="field-hint">
                      {{ formatPrice(selected.price) }} · {{ formatDuration(selected.durationMinutes) }} with a senior barber
                    </p>
                  }
                </div>
              </div>

              <div class="form-row">
                <div class="field">
                  <label for="booking-date">Preferred date</label>
                  <input
                    id="booking-date"
                    name="date"
                    type="date"
                    [value]="store.draft().date"
                    [attr.aria-invalid]="store.errors().date ? 'true' : null"
                    [attr.aria-describedby]="store.errors().date ? 'booking-date-error' : null"
                    (input)="onInput('date', $event)"
                  />
                  @if (store.errors().date; as error) {
                    <p class="field-error" id="booking-date-error" role="alert">{{ error }}</p>
                  }
                </div>

                <div class="field">
                  <label for="booking-time">Preferred time</label>
                  <input
                    id="booking-time"
                    name="time"
                    type="time"
                    [value]="store.draft().time"
                    [attr.aria-invalid]="store.errors().time ? 'true' : null"
                    [attr.aria-describedby]="store.errors().time ? 'booking-time-error' : null"
                    (input)="onInput('time', $event)"
                  />
                  @if (store.errors().time; as error) {
                    <p class="field-error" id="booking-time-error" role="alert">{{ error }}</p>
                  }
                </div>
              </div>

              <div class="field">
                <label for="booking-notes">Anything we should know? <span class="optional">(optional)</span></label>
                <textarea
                  id="booking-notes"
                  name="notes"
                  rows="3"
                  placeholder="A style you have in mind, allergies, or accessibility needs."
                  [value]="store.draft().notes"
                  (input)="onInput('notes', $event)"
                ></textarea>
              </div>

              <div class="form-actions">
                <button class="btn btn-primary" type="submit" data-testid="booking-submit">
                  Request appointment
                  <span aria-hidden="true">→</span>
                </button>
                <p class="form-note">
                  No payment needed now. We will confirm availability by email.
                </p>
              </div>
            </form>
          }
        </div>

        <aside class="booking-side" aria-labelledby="booking-side-title">
          <h3 id="booking-side-title">Prefer to call?</h3>
          <p class="booking-side-copy">
            Our front desk is happy to find you a slot or answer questions about a
            service.
          </p>
          <a class="booking-phone" [href]="'tel:' + salon.phoneHref">{{ salon.phone }}</a>
          <a class="booking-email" [href]="'mailto:' + salon.email">{{ salon.email }}</a>

          <div class="booking-side-rule" aria-hidden="true"></div>

          <h4>Good to know</h4>
          <ul class="booking-perks">
            <li>Arrive five minutes early so we can start on time.</li>
            <li>Free cancellation up to 24 hours before your appointment.</li>
            <li>Walk-ins are welcome whenever a chair is free.</li>
          </ul>
        </aside>
      </div>
    </section>
  `,
})
export class BookingSectionComponent {
  protected readonly store = inject(BookingStore);
  protected readonly services: readonly SalonService[] = SALON_SERVICES;
  protected readonly salon = SALON;
  protected readonly formatPrice = formatPrice;
  protected readonly formatDuration = formatDuration;

  protected onInput(field: BookingField, event: Event): void {
    const target = event.target;

    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLSelectElement ||
      target instanceof HTMLTextAreaElement
    ) {
      this.store.updateField(field, target.value);
    }
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.store.submit();
  }

  protected startNewBooking(): void {
    this.store.reset();
  }
}
