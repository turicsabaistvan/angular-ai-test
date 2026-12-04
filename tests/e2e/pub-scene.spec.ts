import { expect, test } from '@playwright/test';

test.describe('Gránit presszó 3D scene', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('renders the interior scene and all five characters', async ({ page }) => {
    const section = page.getByTestId('pub-scene-section');

    await expect(section).toBeVisible();
    await expect(section.getByRole('heading', { level: 2 })).toContainText('Gránit presszó');
    await expect(page.getByTestId('pub-scene-canvas')).toBeVisible();
    await expect(page.getByTestId('pub-roster').getByRole('button')).toHaveCount(5);

    for (const name of ['Csaba', 'Kata', 'Dénes', 'Robi', 'Jani']) {
      await expect(page.getByTestId('pub-roster')).toContainText(name);
    }
  });

  test('initialises the Three.js scene or explains the WebGL fallback', async ({ page }) => {
    const scene = page.getByTestId('pub-scene');

    await expect
      .poll(async () => scene.getAttribute('data-scene-status'), { timeout: 20_000 })
      .not.toBe('loading');

    expect(['ready', 'fallback']).toContain(await scene.getAttribute('data-scene-status'));
  });

  test('shows character details when a roster entry is selected', async ({ page }) => {
    const csaba = page.getByTestId('pub-character-csaba');

    await csaba.click();

    await expect(csaba).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('pub-character-detail')).toBeVisible();
    await expect(page.getByTestId('pub-character-detail')).toContainText('Csaba');
    await expect(page.getByTestId('pub-character-detail')).toContainText('napszemüveg');

    await page.getByTestId('pub-character-kata').click();

    await expect(page.getByTestId('pub-character-detail')).toContainText('Kata');
    await expect(page.getByTestId('pub-character-detail')).toContainText('csapos');
    await expect(csaba).toHaveAttribute('aria-pressed', 'false');
  });

  test('toggles the camera rotation control', async ({ page }) => {
    const toggle = page.getByTestId('pub-toggle-rotation');

    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await toggle.click();

    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(toggle).toContainText('Kamera forgatása');
  });

  test('switches between the overview and follow cameras', async ({ page }) => {
    const toggle = page.getByTestId('pub-toggle-camera');

    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(toggle).toContainText('Csaba követése');

    await toggle.click();

    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toContainText('Áttekintő kamera');

    await toggle.click();

    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  test('shows the virtual joystick and drunkenness control', async ({ page }) => {
    await expect(page.getByTestId('pub-joystick')).toBeVisible();

    const slider = page.getByTestId('pub-drunkenness');
    await expect(slider).toBeVisible();
    await expect(slider).toHaveValue('0');

    await slider.evaluate((input: HTMLInputElement) => {
      input.value = '0.5';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

    await expect(slider).toHaveValue('0.5');
    await expect(page.getByTestId('pub-scene')).toContainText('50%');
  });

  test('resets the view and clears the selected character', async ({ page }) => {
    await page.getByTestId('pub-character-robi').click();
    await expect(page.getByTestId('pub-character-detail')).toContainText('Robi');

    await page.getByTestId('pub-reset-view').click();

    await expect(page.getByTestId('pub-character-detail')).toHaveCount(0);
    await expect(page.getByTestId('pub-hint')).toBeVisible();
  });
});
