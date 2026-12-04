import { describe, expect, it } from 'vitest';
import {
  BLUR_ONSET,
  COLLAPSE_THRESHOLD,
  DRINK_MENU,
  MAX_BLUR_PX,
  createGameState,
  getBlurPx,
  getDrunkennessLabel,
  getIsCollapsed,
  type DrinkId,
} from '../../src/app/core/game-state';

describe('createGameState', () => {
  it('starts sober with no drinks consumed', () => {
    const state = createGameState();

    expect(state.consumedDrinks()).toEqual([]);
    expect(state.drinksCount()).toBe(0);
    expect(state.drunkenness()).toBe(0);
    expect(state.drunkennessPercent()).toBe(0);
    expect(state.drunkennessLabel()).toBe('Józan');
    expect(state.blurPx()).toBe(0);
    expect(state.isBlurred()).toBe(false);
    expect(state.isCollapsed()).toBe(false);
    expect(state.kataReaction()).toBeNull();
    expect(state.drinkSummary()).toEqual([]);
  });

  it('records ordered drinks and raises the drunkenness level', () => {
    const state = createGameState();
    const beer = DRINK_MENU.find((drink) => drink.id === 'sor');

    const ordered = state.orderDrink('sor');

    expect(ordered).toBe(beer);
    expect(state.drinksCount()).toBe(1);
    expect(state.consumedDrinks()).toHaveLength(1);
    expect(state.consumedDrinks()[0]?.id).toBe('sor');
    expect(state.drunkenness()).toBeCloseTo(beer?.drunkenness ?? 0);
    expect(state.kataReaction()).toContain('sört');
    expect(state.lastDrinkId()).toBe('sor');
  });

  it('summarises repeated drinks by type', () => {
    const state = createGameState();

    state.orderDrink('sor');
    state.orderDrink('sor');
    state.orderDrink('palinka');

    expect(state.drinksCount()).toBe(3);
    expect(state.drinkSummary()).toEqual([
      { id: 'sor', name: 'Sör', count: 2 },
      { id: 'palinka', name: 'Pálinka', count: 1 },
    ]);
  });

  it('counts soda water but does not raise the level', () => {
    const state = createGameState();

    state.orderDrink('szodaviz');

    expect(state.drinksCount()).toBe(1);
    expect(state.drunkenness()).toBe(0);
    expect(state.drunkennessLabel()).toBe('Józan');
  });

  it('clamps drunkenness to 1 when ordering a lot', () => {
    const state = createGameState();

    for (let index = 0; index < 20; index += 1) {
      state.orderDrink('palinka');
    }

    expect(state.drunkenness()).toBe(1);
    expect(state.drunkennessPercent()).toBe(100);
    expect(state.drunkennessLabel()).toBe('Kész van');
  });

  it('ignores unknown drinks', () => {
    const state = createGameState();

    const result = state.orderDrink('unknown' as DrinkId);

    expect(result).toBeNull();
    expect(state.drinksCount()).toBe(0);
    expect(state.drunkenness()).toBe(0);
  });

  it('raises drunkenness only through the drinks ordered from Kata', () => {
    const state = createGameState();

    state.orderDrink('sor');
    expect(state.drunkenness()).toBeCloseTo(0.14);

    // Soda water is the sober option and must leave the level untouched.
    state.orderDrink('szodaviz');
    expect(state.drunkenness()).toBeCloseTo(0.14);

    state.orderDrink('fraccs');
    expect(state.drunkenness()).toBeCloseTo(0.25);

    state.reset();
    expect(state.drunkenness()).toBe(0);
  });

  it('collapses only once the drink-driven level reaches the threshold', () => {
    const state = createGameState();

    for (let index = 0; index < 4; index += 1) {
      state.orderDrink('palinka');
    }

    expect(state.drunkenness()).toBeLessThan(COLLAPSE_THRESHOLD);
    expect(state.isCollapsed()).toBe(false);

    state.orderDrink('palinka');

    expect(state.drunkenness()).toBe(COLLAPSE_THRESHOLD);
    expect(state.isCollapsed()).toBe(true);
  });

  it('clears the Kata reaction and resets all state', () => {
    const state = createGameState();

    state.orderDrink('fraccs');
    state.orderDrink('sor');
    expect(state.kataReaction()).not.toBeNull();

    state.clearReaction();
    expect(state.kataReaction()).toBeNull();

    state.reset();
    expect(state.consumedDrinks()).toEqual([]);
    expect(state.drinksCount()).toBe(0);
    expect(state.drunkenness()).toBe(0);
    expect(state.drunkennessLabel()).toBe('Józan');
    expect(state.isCollapsed()).toBe(false);
  });
});

describe('getIsCollapsed', () => {
  it('only reports a collapse at the maximum level', () => {
    expect(getIsCollapsed(0)).toBe(false);
    expect(getIsCollapsed(0.99)).toBe(false);
    expect(getIsCollapsed(COLLAPSE_THRESHOLD)).toBe(true);
    expect(getIsCollapsed(2)).toBe(true);
  });
});

describe('getDrunkennessLabel', () => {
  it('maps thresholds to the Hungarian labels', () => {
    expect(getDrunkennessLabel(0)).toBe('Józan');
    expect(getDrunkennessLabel(0.1)).toBe('Csípett');
    expect(getDrunkennessLabel(0.3)).toBe('Kótyagos');
    expect(getDrunkennessLabel(0.6)).toBe('Részeg');
    expect(getDrunkennessLabel(0.9)).toBe('Kész van');
    expect(getDrunkennessLabel(1)).toBe('Kész van');
  });
});

describe('getBlurPx', () => {
  it('does not blur at or below the onset', () => {
    expect(getBlurPx(0)).toBe(0);
    expect(getBlurPx(0.2)).toBe(0);
    expect(getBlurPx(BLUR_ONSET)).toBe(0);
  });

  it('grows smoothly up to the maximum blur', () => {
    const mild = getBlurPx(0.6);
    const strong = getBlurPx(0.85);

    expect(mild).toBeGreaterThan(0);
    expect(strong).toBeGreaterThan(mild);
    expect(getBlurPx(1)).toBe(MAX_BLUR_PX);
  });
});
