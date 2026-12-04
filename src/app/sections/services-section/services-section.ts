import { Component } from '@angular/core';
import type { SalonService } from '../../core/booking.models';
import { formatDuration, formatPrice } from '../../core/booking.utils';
import { SALON_SERVICES } from '../../core/salon-data';

@Component({
  selector: 'app-services-section',
  template: `
    <section class="section" id="services">
      <div class="container">
        <div class="section-heading">
          <div>
            <p class="eyebrow">
              <span class="eyebrow-dot" aria-hidden="true"></span>
              The menu
            </p>
            <h2>Services &amp; pricing</h2>
          </div>
          <p class="section-intro">
            Every appointment starts with a proper consultation. Prices are
            fixed, pauses are included, and the coffee is always on us.
          </p>
        </div>

        <ul class="service-grid" data-testid="services-list">
          @for (service of services; track service.id) {
            <li class="service-card" data-testid="service-item">
              <div class="service-heading">
                <h3>{{ service.name }}</h3>
                @if (service.highlighted) {
                  <span class="service-badge">Popular</span>
                }
              </div>
              <p class="service-description">{{ service.description }}</p>
              <div class="service-meta">
                <span class="service-price">{{ formatPrice(service.price) }}</span>
                <span class="service-duration">{{ formatDuration(service.durationMinutes) }}</span>
              </div>
            </li>
          }
        </ul>

        <p class="service-footnote">
          Prices include consultation and finishing. Long or extra-thick hair may
          need a little more time — we will always confirm before we begin.
        </p>
      </div>
    </section>
  `,
})
export class ServicesSectionComponent {
  protected readonly services: readonly SalonService[] = SALON_SERVICES;
  protected readonly formatPrice = formatPrice;
  protected readonly formatDuration = formatDuration;
}
