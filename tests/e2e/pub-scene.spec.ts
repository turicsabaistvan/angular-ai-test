import { expect, test, type Page } from '@playwright/test';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function expectNoOverlap(first: Box | null, second: Box | null): void {
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();

  if (!first || !second) {
    return;
  }

  const overlaps =
    first.x < second.x + second.width &&
    second.x < first.x + first.width &&
    first.y < second.y + second.height &&
    second.y < first.y + first.height;

  expect(overlaps).toBe(false);
}

/**
 * The roster is an opt-in drawer so it never covers the 3D stage by default.
 * Tests that interact by name open it once, while the walking/greeting flow
 * keeps working without it.
 */
async function openRoster(page: Page): Promise<void> {
  const toggle = page.getByTestId('pub-roster-toggle');

  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click();
  }

  await expect(page.getByTestId('pub-roster')).toBeVisible();
}

test.describe('Gránit presszó 3D scene', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await openRoster(page);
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

  test('keeps the character roster collapsed until it is requested', async ({ page }) => {
    const toggle = page.getByTestId('pub-roster-toggle');

    // beforeEach opened it; the toggle closes it again.
    await toggle.click();
    await expect(page.getByTestId('pub-roster-panel')).toHaveCount(0);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.click();
    await expect(page.getByTestId('pub-roster-panel')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await page.getByTestId('pub-roster-close').click();
    await expect(page.getByTestId('pub-roster-panel')).toHaveCount(0);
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

  test('shows the joystick but no manual drunkenness control', async ({ page }) => {
    await expect(page.getByTestId('pub-joystick')).toBeVisible();
    await expect(page.getByTestId('pub-drunkenness')).toHaveCount(0);

    const scene = page.getByTestId('pub-scene');
    await expect(scene).toHaveAttribute('data-bar-stools', '4');
    await expect(scene).toHaveAttribute('data-tv-angle', '45');
  });

  test('collapses Csaba when the drinks max out and offers a restart', async ({ page }) => {
    await page.getByTestId('pub-character-kata').click();
    await page.getByTestId('pub-order-from-kata').click();

    for (let index = 0; index < 5; index += 1) {
      await page.getByTestId('pub-drink-palinka').click();
    }

    await expect(page.getByTestId('hud-drunkenness')).toHaveText('100%');
    await expect(page.getByTestId('hud-drunkenness-label')).toHaveText('Kész van');

    const collapse = page.getByTestId('pub-collapse');
    await expect(collapse).toBeVisible();
    await expect(collapse).toContainText('összeesett');

    await page.getByTestId('pub-sober-up').click();

    await expect(page.getByTestId('pub-collapse')).toHaveCount(0);
    await expect(page.getByTestId('hud-drunkenness')).toHaveText('0%');
    await expect(page.getByTestId('hud-drunkenness-label')).toHaveText('Józan');
    await expect(page.getByTestId('hud-drinks-count')).toContainText('0 db');
  });

  test('resets the view and clears the selected character', async ({ page }) => {
    await page.getByTestId('pub-character-csaba').click();
    await expect(page.getByTestId('pub-character-detail')).toContainText('Csaba');

    await page.getByTestId('pub-reset-view').click();

    await expect(page.getByTestId('pub-character-detail')).toHaveCount(0);
    await expect(page.getByTestId('pub-roster')).toBeVisible();
  });

  test('Kata offers drinks and the HUD tracks the order', async ({ page }) => {
    await expect(page.getByTestId('hud-drinks-count')).toContainText('0 db');
    await expect(page.getByTestId('hud-drunkenness-label')).toHaveText('Józan');

    await page.getByTestId('pub-character-kata').click();
    await page.getByTestId('pub-order-from-kata').click();

    await expect(page.getByTestId('pub-dialogue')).toBeVisible();
    await expect(page.getByTestId('pub-kata-question')).toContainText('Mit iszik');

    for (const drink of ['sor', 'fraccs', 'palinka', 'szodaviz', 'cancel']) {
      await expect(page.getByTestId(`pub-drink-${drink}`)).toBeVisible();
    }

    await page.getByTestId('pub-drink-palinka').click();

    await expect(page.getByTestId('hud-drinks-count')).toContainText('1 db');
    await expect(page.getByTestId('hud-drinks-list')).toContainText('Pálinka');
    await expect(page.getByTestId('hud-drunkenness-label')).toHaveText('Kótyagos');
    await expect(page.getByTestId('pub-kata-reaction')).toContainText('Pálinka');

    await page.getByTestId('pub-drink-szodaviz').click();

    await expect(page.getByTestId('hud-drinks-count')).toContainText('2 db');
    await expect(page.getByTestId('hud-drinks-list')).toContainText('Szódavíz');
    await expect(page.getByTestId('hud-drunkenness')).toHaveText('22%');
  });

  test('applies a clear blur effect at a high drunkenness level', async ({ page }) => {
    const blur = page.getByTestId('hud-blur');
    const canvas = page.getByTestId('pub-scene-canvas');

    await expect(blur).toHaveAttribute('data-blur-px', '0');
    expect(
      await canvas.evaluate((element) => getComputedStyle(element).filter),
    ).toBe('none');

    await page.getByTestId('pub-character-kata').click();
    await page.getByTestId('pub-order-from-kata').click();

    for (let index = 0; index < 5; index += 1) {
      await page.getByTestId('pub-drink-palinka').click();
    }

    const blurPx = Number(await blur.getAttribute('data-blur-px'));

    expect(blurPx).toBeGreaterThan(0);
    await expect(blur).toHaveCSS('backdrop-filter', `blur(${blurPx}px)`);
    expect(
      await canvas.evaluate((element) => getComputedStyle(element).filter),
    ).toContain('blur');
    await expect(page.getByTestId('hud-drunkenness-label')).toHaveText('Kész van');
  });

  test('regulars hold a multi-round, multi-sentence conversation', async ({ page }) => {
    await page.getByTestId('pub-character-denes').click();

    await expect(page.getByTestId('dialogue-box')).toBeVisible();
    await expect(page.getByTestId('dialogue-speaker')).toHaveText('Dénes');

    const lines = page.getByTestId('dialogue-lines').locator('p');

    await expect(lines).toHaveCount(1);
    await page.getByTestId('dialogue-next-line').click();
    await expect(lines).toHaveCount(2);
    await page.getByTestId('dialogue-next-line').click();
    await expect(lines).toHaveCount(3);

    await page.getByTestId('dialogue-choice-denes-second-office').click();
    await expect(page.getByTestId('dialogue-reaction')).toContainText('espressót');
    await expect(page.getByTestId('dialogue-continue')).toBeVisible();

    await page.getByTestId('dialogue-continue').click();

    await expect(page.getByTestId('pub-dialogue')).toHaveAttribute(
      'data-dialogue-node',
      'denes-espresso-folyt',
    );
    await expect(lines).toHaveCount(1);
    await expect(page.getByTestId('dialogue-prompt')).toContainText('második irodád');
  });

  test('Kata chats through several topics while serving drinks', async ({ page }) => {
    await page.getByTestId('pub-character-kata').click();
    await page.getByTestId('pub-order-from-kata').click();

    await expect(page.getByTestId('pub-kata-question')).toContainText('Mit iszik');
    await expect(
      page.getByTestId('kata-dialogue-choices').getByRole('button'),
    ).toHaveCount(4);

    const lines = page.getByTestId('kata-dialogue-lines').locator('p');

    await expect(lines).toHaveCount(1);
    await page.getByTestId('kata-dialogue-next-line').click();
    await expect(lines).toHaveCount(2);

    await page.getByTestId('kata-dialogue-choice-kata-pult-foam').click();
    await expect(page.getByTestId('kata-dialogue-reaction')).toContainText('sörnek');
    await expect(page.getByTestId('kata-dialogue-continue')).toBeVisible();

    await page.getByTestId('kata-dialogue-continue').click();

    await expect(page.getByTestId('kata-dialogue')).toHaveAttribute(
      'data-dialogue-node',
      'kata-pult-folyt',
    );

    await page.getByTestId('pub-drink-sor').click();
    await expect(page.getByTestId('hud-drinks-count')).toContainText('1 db');
    await expect(page.getByTestId('pub-kata-reaction')).toContainText('sört');
  });

  test('starts on the street in front of the ten-storey panel house', async ({ page }) => {
    const scene = page.getByTestId('pub-scene');

    await expect(scene).toHaveAttribute('data-panel-house-floors', '10');
    await expect(scene).toHaveAttribute('data-outdoor-tables', '4');
    await expect(scene).toHaveAttribute('data-outdoor-chairs', '16');
    await expect(scene).toHaveAttribute('data-outdoor-trees', '2');
    await expect(scene).toHaveAttribute('data-pub-sign', 'TUDÁS CENTRUM');
    await expect(scene).toHaveAttribute('data-csaba-area', 'street');
    await expect(page.getByTestId('pub-location')).toContainText('Kint vagy');
    await expect(page.getByTestId('pub-enter-pub')).toBeVisible();
  });

  test('shows a pub drinks menu with prices and tracks the spending', async ({ page }) => {
    await page.getByTestId('pub-character-kata').click();
    await page.getByTestId('pub-order-from-kata').click();

    await expect(page.getByTestId('pub-drink-menu')).toBeVisible();

    for (const drink of ['unikum', 'gin', 'whisky', 'vodka', 'sor', 'fraccs', 'hubertus']) {
      await expect(page.getByTestId(`pub-drink-${drink}`)).toBeVisible();
      await expect(page.getByTestId(`pub-drink-price-${drink}`)).toContainText('Ft');
    }

    await expect(page.getByTestId('hud-spent')).toContainText('0 Ft');
    await page.getByTestId('pub-drink-whisky').click();

    await expect(page.getByTestId('hud-spent')).toContainText('1290 Ft');
    await expect(page.getByTestId('pub-drink-spent')).toContainText('1290 Ft');
  });

  test('cancelling Kata\'s order closes the dialogue', async ({ page }) => {
    await page.getByTestId('pub-character-kata').click();
    await page.getByTestId('pub-order-from-kata').click();
    await expect(page.getByTestId('pub-drink-options')).toBeVisible();

    await page.getByTestId('pub-drink-cancel').click();

    await expect(page.getByTestId('pub-dialogue')).toHaveCount(0);
  });
});

test.describe('mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('stacks the HUD, title and controls without overlap or clipping', async ({ page }) => {
    await page.goto('/');

    const hud = page.getByTestId('hud-panel');
    const title = page.locator('.pub-title');
    const controls = page.locator('.pub-controls');

    await expect(hud).toBeVisible();
    await expect(title).toBeVisible();
    await expect(controls).toBeVisible();

    // The roster is opt-in: it must not cover the stage on load.
    await expect(page.getByTestId('pub-roster-panel')).toHaveCount(0);

    expectNoOverlap(await hud.boundingBox(), await title.boundingBox());
    expectNoOverlap(await title.boundingBox(), await controls.boundingBox());
    expectNoOverlap(await hud.boundingBox(), await controls.boundingBox());

    // No label is truncated by the layout.
    for (const selector of [
      '[data-testid="hud-panel"]',
      '.pub-title h2',
      '.pub-location',
    ]) {
      const isClipped = await page
        .locator(selector)
        .evaluate((element) => element.scrollWidth > element.clientWidth + 1);

      expect(isClipped).toBe(false);
    }

    for (const button of await page.locator('.pub-control').all()) {
      const isClipped = await button.evaluate(
        (element) => element.scrollWidth > element.clientWidth + 1,
      );

      expect(isClipped).toBe(false);
    }
  });
});
