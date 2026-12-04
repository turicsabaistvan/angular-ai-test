import { Component } from '@angular/core';
import { SALON } from '../../core/salon-data';

@Component({
  selector: 'app-site-header',
  template: `
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="#top" [attr.aria-label]="salon.name + ' home'">
          <span class="brand-mark" aria-hidden="true">F&amp;F</span>
          <span class="brand-text">
            <span class="brand-name">{{ salon.name }}</span>
            <span class="brand-note">{{ salon.established }} · Shoreditch</span>
          </span>
        </a>

        <nav class="site-nav" aria-label="Primary">
          <a href="#presszo">Presszó</a>
          <a href="#services">Services</a>
          <a href="#hours">Hours</a>
          <a href="#contact">Contact</a>
          <a class="nav-cta" href="#booking">Book now</a>
        </nav>
      </div>
    </header>
  `,
})
export class SiteHeaderComponent {
  protected readonly salon = SALON;
}
