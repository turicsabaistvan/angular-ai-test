import { expect, test } from '@playwright/test';

test.describe('Fade & Fortune landing page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('renders the hero, primary navigation, and footer', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Sharp cuts');
    await expect(page.getByTestId('hero-cta')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
    await expect(page.getByRole('contentinfo')).toContainText('Fade & Fortune');
    await expect(page.getByRole('contentinfo')).toContainText('hello@fadeandfortune.co.uk');
  });

  test('lists services with prices and durations', async ({ page }) => {
    const services = page.getByTestId('services-list');

    await expect(services).toBeVisible();
    await expect(page.getByTestId('service-item')).toHaveCount(6);
    await expect(services).toContainText('Signature Haircut');
    await expect(services).toContainText('Beard Trim & Shape');
    await expect(services).toContainText('£32');
    await expect(services).toContainText('45 min');
  });

  test('shows opening hours and contact details', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Opening hours' })).toBeVisible();
    await expect(page.getByText('Monday')).toBeVisible();
    await expect(page.getByText('Sunday')).toBeVisible();
    await expect(page.getByRole('link', { name: '+44 20 7946 0123' }).first()).toBeVisible();

    const contact = page.getByRole('article', { name: 'Find the salon' });
    await expect(contact).toContainText('14 Copper Lane');
    await expect(contact).toContainText('hello@fadeandfortune.co.uk');
  });

  test('validates an empty booking request', async ({ page }) => {
    await page.getByTestId('hero-cta').click();

    await expect(page.getByTestId('booking-section')).toBeVisible();
    await page.getByRole('button', { name: 'Request appointment' }).click();

    await expect(page.getByText('Please enter your name.')).toBeVisible();
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Please choose a service.')).toBeVisible();
    await expect(page.getByTestId('booking-confirmation')).toHaveCount(0);
  });

  test('submits a booking request and shows a confirmation', async ({ page }) => {
    await page.getByTestId('hero-cta').click();

    await page.getByLabel('Full name').fill('Ada Lovelace');
    await page.getByLabel('Email address').fill('ada@example.com');
    await page.getByLabel('Service', { exact: true }).selectOption('signature-cut');
    await page.getByLabel('Preferred date').fill('2026-12-20');
    await page.getByLabel('Preferred time').fill('10:30');

    await expect(page.getByText('£32 · 45 min with a senior barber')).toBeVisible();

    await page.getByRole('button', { name: 'Request appointment' }).click();

    const confirmation = page.getByTestId('booking-confirmation');
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toContainText('Booking request received');
    await expect(confirmation).toContainText('Ada Lovelace');
    await expect(confirmation).toContainText('Signature Haircut');
    await expect(confirmation).toContainText('2026-12-20 at 10:30');
    await expect(confirmation).toContainText('ada@example.com');

    await page.getByTestId('booking-reset').click();
    await expect(page.getByTestId('booking-confirmation')).toHaveCount(0);
    await expect(page.getByLabel('Full name')).toHaveValue('');
  });
});
