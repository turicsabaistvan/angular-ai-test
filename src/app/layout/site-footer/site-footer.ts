import { Component } from '@angular/core';
import { SALON } from '../../core/salon-data';

@Component({
  selector: 'app-site-footer',
  template: `
    <footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-brand">
          <p class="footer-logo">{{ salon.name }}</p>
          <p class="footer-tagline">{{ salon.tagline }}</p>
          <p class="footer-copy">
            © {{ currentYear }} {{ salon.name }}. All rights reserved.
          </p>
        </div>

        <nav class="footer-nav" aria-label="Footer">
          <p class="footer-heading">Explore</p>
          <a href="#services">Services &amp; pricing</a>
          <a href="#hours">Opening hours</a>
          <a href="#contact">Find the salon</a>
          <a href="#booking">Book an appointment</a>
        </nav>

        <div class="footer-contact">
          <p class="footer-heading">Contact</p>
          <address>
            {{ salon.addressLine1 }}<br />
            {{ salon.addressLine2 }}
          </address>
          <a [href]="'tel:' + salon.phoneHref">{{ salon.phone }}</a>
          <a [href]="'mailto:' + salon.email">{{ salon.email }}</a>
        </div>
      </div>
    </footer>
  `,
})
export class SiteFooterComponent {
  protected readonly salon = SALON;
  protected readonly currentYear = new Date().getFullYear();
}
