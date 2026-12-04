import { Component } from '@angular/core';
import type { OpeningHours } from '../../core/booking.models';
import { OPENING_HOURS, SALON } from '../../core/salon-data';

@Component({
  selector: 'app-hours-contact-section',
  template: `
    <section class="section section-alt" id="hours">
      <div class="container">
        <div class="section-heading">
          <div>
            <p class="eyebrow">
              <span class="eyebrow-dot" aria-hidden="true"></span>
              Visit us
            </p>
            <h2>Hours &amp; contact</h2>
          </div>
          <p class="section-intro">
            Two minutes from Shoreditch High Street. Drop by for a walk-in or
            call ahead to reserve your favourite chair.
          </p>
        </div>

        <div class="info-grid">
          <article class="info-card" aria-labelledby="hours-title">
            <h3 id="hours-title">Opening hours</h3>
            <dl class="hours-list">
              @for (entry of openingHours; track entry.day) {
                <div class="hours-row" [class.is-closed]="entry.closed">
                  <dt>{{ entry.day }}</dt>
                  <dd>{{ entry.hours }}</dd>
                </div>
              }
            </dl>
            <p class="info-note">Last appointment begins 30 minutes before close.</p>
          </article>

          <article class="info-card contact-card" id="contact" aria-labelledby="contact-title">
            <h3 id="contact-title">Find the salon</h3>
            <address class="contact-address">
              <span class="contact-label">Address</span>
              {{ salon.addressLine1 }}<br />
              {{ salon.addressLine2 }}
            </address>
            <div class="contact-row">
              <span class="contact-label">Phone</span>
              <a [href]="'tel:' + salon.phoneHref">{{ salon.phone }}</a>
            </div>
            <div class="contact-row">
              <span class="contact-label">Email</span>
              <a [href]="'mailto:' + salon.email">{{ salon.email }}</a>
            </div>
            <p class="info-note">
              Buses 8, 26, and 388 stop around the corner. Street parking is
              available after 18:30.
            </p>
          </article>
        </div>
      </div>
    </section>
  `,
})
export class HoursContactSectionComponent {
  protected readonly openingHours: readonly OpeningHours[] = OPENING_HOURS;
  protected readonly salon = SALON;
}
