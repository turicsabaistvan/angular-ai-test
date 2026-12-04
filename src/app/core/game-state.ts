import { computed, signal, type Signal } from '@angular/core';

export type DrinkId = 'sor' | 'fraccs' | 'palinka' | 'szodaviz';

export type DrunkennessLabel =
  | 'Józan'
  | 'Csípett'
  | 'Kótyagos'
  | 'Részeg'
  | 'Kész van';

export interface Drink {
  readonly id: DrinkId;
  readonly name: string;
  readonly description: string;
  /** How much this drink raises the 0–1 drunkenness level. */
  readonly drunkenness: number;
}

export interface ConsumedDrink {
  readonly id: DrinkId;
  readonly name: string;
  readonly drunkenness: number;
  readonly orderedAt: number;
}

export interface DrinkSummaryEntry {
  readonly id: DrinkId;
  readonly name: string;
  readonly count: number;
}

/** Everything Kata can serve at the bar. `szodaviz` is the sober option. */
export const DRINK_MENU: readonly Drink[] = [
  {
    id: 'sor',
    name: 'Sör',
    description: 'Hideg csapolt világos',
    drunkenness: 0.14,
  },
  {
    id: 'fraccs',
    name: 'Fröccs',
    description: 'Fehérbor szódával',
    drunkenness: 0.11,
  },
  {
    id: 'palinka',
    name: 'Pálinka',
    description: 'Házi barack, rövidre',
    drunkenness: 0.22,
  },
  {
    id: 'szodaviz',
    name: 'Szódavíz',
    description: 'Buborékos józanság',
    drunkenness: 0,
  },
];

export const DRINK_REACTIONS: Readonly<Record<DrinkId, string>> = {
  sor: 'Egy hideg sört hozok. Vigyázz, mert holnap korán kezdesz!',
  fraccs: 'Fröccs? Nyári esték klasszikusa, máris töltöm.',
  palinka: 'Pálinka! Hát nem kérsz hozzá egy korty szódát?',
  szodaviz: 'Szódavíz? Rendben, valakinek józannak kell maradnia.',
};

/** The blur effect starts above this level and ramps up to `MAX_BLUR_PX`. */
export const BLUR_ONSET = 0.45;

export const MAX_BLUR_PX = 14;

/**
 * Csaba collapses at this level. Drunkenness can only reach it through the
 * drinks Kata serves, so the collapse is always the result of an in-game
 * order rather than a manual setting.
 */
export const COLLAPSE_THRESHOLD = 1;

export function clampDrunkenness(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}

export function getDrunkennessLabel(value: number): DrunkennessLabel {
  const level = clampDrunkenness(value);

  if (level <= 0.01) {
    return 'Józan';
  }

  if (level < 0.2) {
    return 'Csípett';
  }

  if (level < 0.45) {
    return 'Kótyagos';
  }

  if (level < 0.75) {
    return 'Részeg';
  }

  return 'Kész van';
}

/**
 * Returns the blur radius in pixels for the 3D canvas. Below the onset there
 * is no blur at all; above it the effect grows smoothly towards the maximum.
 */
export function getBlurPx(value: number): number {
  const level = clampDrunkenness(value);

  if (level <= BLUR_ONSET) {
    return 0;
  }

  const progress = (level - BLUR_ONSET) / (1 - BLUR_ONSET);
  const eased = Math.pow(progress, 1.4);

  return Math.round(eased * MAX_BLUR_PX * 10) / 10;
}

/** True once the drunkenness level reached the collapse threshold. */
export function getIsCollapsed(value: number): boolean {
  return clampDrunkenness(value) >= COLLAPSE_THRESHOLD;
}

export function findDrink(id: string): Drink | undefined {
  return DRINK_MENU.find((drink) => drink.id === id);
}

export interface GameState {
  readonly consumedDrinks: Signal<readonly ConsumedDrink[]>;
  readonly drinksCount: Signal<number>;
  readonly drunkenness: Signal<number>;
  readonly drunkennessPercent: Signal<number>;
  readonly drunkennessLabel: Signal<DrunkennessLabel>;
  readonly blurPx: Signal<number>;
  readonly isBlurred: Signal<boolean>;
  readonly isCollapsed: Signal<boolean>;
  readonly kataReaction: Signal<string | null>;
  readonly lastDrinkId: Signal<DrinkId | null>;
  readonly drinkSummary: Signal<readonly DrinkSummaryEntry[]>;
  orderDrink(id: DrinkId): Drink | null;
  clearReaction(): void;
  reset(): void;
}

export function createGameState(): GameState {
  const consumed = signal<readonly ConsumedDrink[]>([]);
  const drunkenness = signal(0);
  const lastDrinkId = signal<DrinkId | null>(null);
  const reaction = signal<string | null>(null);

  const drinksCount = computed(() => consumed().length);
  const drunkennessPercent = computed(() =>
    Math.round(drunkenness() * 100),
  );
  const drunkennessLabel = computed(() =>
    getDrunkennessLabel(drunkenness()),
  );
  const blurPx = computed(() => getBlurPx(drunkenness()));
  const isBlurred = computed(() => blurPx() > 0);
  const isCollapsed = computed(() => getIsCollapsed(drunkenness()));
  const drinkSummary = computed<readonly DrinkSummaryEntry[]>(() => {
    const counts = new Map<DrinkId, number>();

    for (const drink of consumed()) {
      counts.set(drink.id, (counts.get(drink.id) ?? 0) + 1);
    }

    return DRINK_MENU.filter((drink) => counts.has(drink.id)).map((drink) => ({
      id: drink.id,
      name: drink.name,
      count: counts.get(drink.id) ?? 0,
    }));
  });

  /**
   * Drinks are the only source of drunkenness. There is deliberately no
   * public setter: the level rises exclusively through `orderDrink`.
   */
  function raiseDrunkenness(amount: number): void {
    drunkenness.set(clampDrunkenness(drunkenness() + amount));
  }

  function orderDrink(id: DrinkId): Drink | null {
    const drink = findDrink(id);

    if (!drink) {
      return null;
    }

    const consumedDrink: ConsumedDrink = {
      id: drink.id,
      name: drink.name,
      drunkenness: drink.drunkenness,
      orderedAt: Date.now(),
    };

    consumed.update((list) => [...list, consumedDrink]);
    raiseDrunkenness(drink.drunkenness);
    lastDrinkId.set(drink.id);
    reaction.set(DRINK_REACTIONS[drink.id]);

    return drink;
  }

  function clearReaction(): void {
    reaction.set(null);
  }

  function reset(): void {
    consumed.set([]);
    drunkenness.set(0);
    lastDrinkId.set(null);
    reaction.set(null);
  }

  return {
    consumedDrinks: consumed.asReadonly(),
    drinksCount,
    drunkenness: drunkenness.asReadonly(),
    drunkennessPercent,
    drunkennessLabel,
    blurPx,
    isBlurred,
    isCollapsed,
    kataReaction: reaction.asReadonly(),
    lastDrinkId: lastDrinkId.asReadonly(),
    drinkSummary,
    orderDrink,
    clearReaction,
    reset,
  };
}
