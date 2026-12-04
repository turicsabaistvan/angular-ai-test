import { Component } from '@angular/core';
import { PubSceneComponent } from './components/pub-scene/pub-scene.component';
import { SiteFooterComponent } from './layout/site-footer/site-footer';
import { SiteHeaderComponent } from './layout/site-header/site-header';
import { BookingSectionComponent } from './sections/booking-section/booking-section';
import { HeroSectionComponent } from './sections/hero-section/hero-section';
import { HoursContactSectionComponent } from './sections/hours-contact-section/hours-contact-section';
import { ServicesSectionComponent } from './sections/services-section/services-section';

@Component({
  selector: 'app-root',
  imports: [
    SiteHeaderComponent,
    HeroSectionComponent,
    PubSceneComponent,
    ServicesSectionComponent,
    HoursContactSectionComponent,
    BookingSectionComponent,
    SiteFooterComponent,
  ],
  templateUrl: './app.html',
})
export class App {}
