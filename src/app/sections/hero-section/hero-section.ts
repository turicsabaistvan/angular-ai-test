import { Component } from '@angular/core';
import { SALON } from '../../core/salon-data';

@Component({
  selector: 'app-hero-section',
  template: `
    <section class="hero" id="top">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            {{ salon.established }} · {{ salon.addressLine1 }}
          </p>

          <h1>Sharp cuts.<br /><em>Lasting confidence.</em></h1>

          <p class="hero-lede">
            A neighbourhood barbershop and hair salon where old-school craft meets
            modern precision. Thoughtful cuts, honest advice, and a chair that
            always feels like yours.
          </p>

          <div class="hero-actions">
            <a class="btn btn-primary" href="#booking" data-testid="hero-cta">
              Book appointment
              <span aria-hidden="true">→</span>
            </a>
            <a class="btn btn-ghost" href="#services">View services</a>
          </div>

          <dl class="hero-facts">
            <div>
              <dt>Walk-ins</dt>
              <dd>Welcome</dd>
            </div>
            <div>
              <dt>Rating</dt>
              <dd>4.9 / 5</dd>
            </div>
            <div>
              <dt>Since</dt>
              <dd>2012</dd>
            </div>
          </dl>
        </div>

        <aside class="hero-card" aria-label="Today at the salon">
          <div class="barber-pole" aria-hidden="true"></div>
          <div class="hero-card-body">
            <p class="card-kicker">The chair is ready</p>
            <p class="card-title">Walk in a stranger.<br />Leave a regular.</p>
            <div class="card-rule" aria-hidden="true"></div>
            <p class="card-meta">
              Mon–Fri 09:00–19:00<br />
              Sat 09:00–17:00
            </p>
            <p class="card-note">Late nights Thursday &amp; Friday until 20:00</p>
            <a class="card-link" href="#hours">See all opening hours</a>
          </div>
        </aside>
      </div>
    </section>
  `,
})
export class HeroSectionComponent {
  protected readonly salon = SALON;
}
