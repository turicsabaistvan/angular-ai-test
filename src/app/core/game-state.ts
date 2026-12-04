import { computed, signal, type Signal } from '@angular/core';

export type DrinkId =
  | 'unikum'
  | 'gin'
  | 'whisky'
  | 'vodka'
  | 'sor'
  | 'fraccs'
  | 'hubertus'
  | 'palinka'
  | 'szodaviz';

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
  /** Price of one serving on the pub's drinks menu, in Hungarian forints. */
  readonly price: number;
  /** How much this drink raises the 0–1 drunkenness level. */
  readonly drunkenness: number;
}

export interface ConsumedDrink {
  readonly id: DrinkId;
  readonly name: string;
  readonly price: number;
  readonly drunkenness: number;
  readonly orderedAt: number;
}

export interface DrinkSummaryEntry {
  readonly id: DrinkId;
  readonly name: string;
  readonly count: number;
}

/**
 * Everything Kata can serve at the bar. The list is a proper pub menu: every
 * entry carries its price in forints, and `szodaviz` remains the sober option.
 */
export const DRINK_MENU: readonly Drink[] = [
  {
    id: 'unikum',
    name: 'Unikum',
    description: 'Keserű gyógylikőr, rövidre',
    price: 890,
    drunkenness: 0.2,
  },
  {
    id: 'gin',
    name: 'Gin',
    description: 'Tiszta, jégkockával',
    price: 990,
    drunkenness: 0.24,
  },
  {
    id: 'whisky',
    name: 'Whisky',
    description: 'Füstös single malt',
    price: 1290,
    drunkenness: 0.26,
  },
  {
    id: 'vodka',
    name: 'Vodka',
    description: 'Hideg, citromkarikával',
    price: 990,
    drunkenness: 0.27,
  },
  {
    id: 'sor',
    name: 'Sör',
    description: 'Hideg csapolt világos',
    price: 690,
    drunkenness: 0.14,
  },
  {
    id: 'fraccs',
    name: 'Fröccs',
    description: 'Fehérbor szódával',
    price: 790,
    drunkenness: 0.11,
  },
  {
    id: 'hubertus',
    name: 'Hubertus',
    description: 'Erdei fűszernövényes likőr',
    price: 1090,
    drunkenness: 0.18,
  },
  {
    id: 'palinka',
    name: 'Pálinka',
    description: 'Házi barack, rövidre',
    price: 850,
    drunkenness: 0.22,
  },
  {
    id: 'szodaviz',
    name: 'Szódavíz',
    description: 'Buborékos józanság',
    price: 290,
    drunkenness: 0,
  },
];

export const DRINK_REACTIONS: Readonly<Record<DrinkId, string>> = {
  unikum: 'Unikum? Keserű, mint egy rossz házasság, de legalább melegít.',
  gin: 'Gin, jéggel. Vigyázz, ez nem limonádé, hiába kék a palack.',
  whisky: 'Whisky. Egy korty, két sóhaj, három rossz döntés.',
  vodka: 'Vodka tiszta. Utána a tükör is elnézést kér.',
  sor: 'Egy hideg sört hozok. Vigyázz, mert holnap korán kezdesz!',
  fraccs: 'Fröccs? Nyári esték klasszikusa, máris töltöm.',
  hubertus: 'Hubertus! Ez már majdnem erdei séta, csak kabát nélkül.',
  palinka: 'Pálinka! Hát nem kérsz hozzá egy korty szódát?',
  szodaviz: 'Szódavíz? Rendben, valakinek józannak kell maradnia.',
};

/**
 * After an order Csaba gets this many seconds of grace before his level starts
 * dropping. Continuous drinking resets the timer, so only a pause lets him
 * sober up.
 */
export const SOBERING_DELAY_SECONDS = 8;

/** How much drunkenness drains per second once the grace period is over. */
export const SOBERING_PER_SECOND = 0.035;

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
  /** Total amount Csaba has spent on drinks so far, in forints. */
  readonly spentTotal: Signal<number>;
  /** Seconds spent since the last order, capped at the sobering delay. */
  readonly soberingProgress: Signal<number>;
  orderDrink(id: DrinkId): Drink | null;
  /**
   * Advances the in-game clock. Once {@link SOBERING_DELAY_SECONDS} have
   * passed since the last order, the drunkenness level drains gradually.
   */
  passTime(seconds: number): void;
  clearReaction(): void;
  reset(): void;
}

export function createGameState(): GameState {
  const consumed = signal<readonly ConsumedDrink[]>([]);
  const drunkenness = signal(0);
  const lastDrinkId = signal<DrinkId | null>(null);
  const reaction = signal<string | null>(null);
  const timeSinceDrink = signal(0);

  const spentTotal = computed(() =>
    consumed().reduce((sum, drink) => sum + drink.price, 0),
  );
  const soberingProgress = computed(() =>
    Math.min(timeSinceDrink(), SOBERING_DELAY_SECONDS),
  );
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
      price: drink.price,
      drunkenness: drink.drunkenness,
      orderedAt: Date.now(),
    };

    consumed.update((list) => [...list, consumedDrink]);
    raiseDrunkenness(drink.drunkenness);
    // A fresh order restarts the sobering grace period: Csaba only sobers up
    // when he stops drinking.
    timeSinceDrink.set(0);
    lastDrinkId.set(drink.id);
    reaction.set(DRINK_REACTIONS[drink.id]);

    return drink;
  }

  /**
   * Anything time-based (the scene render loop) feeds the elapsed seconds here.
   * Drunkenness never rises from the clock; it only drains once the grace
   * period after the last drink has passed.
   */
  function passTime(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return;
    }

    const elapsed = seconds;
    const previous = timeSinceDrink();
    const next = Math.min(previous + elapsed, SOBERING_DELAY_SECONDS);
    const soberingSeconds = previous >= SOBERING_DELAY_SECONDS
      ? elapsed
      : Math.max(0, previous + elapsed - SOBERING_DELAY_SECONDS);

    timeSinceDrink.set(next);

    if (soberingSeconds <= 0 || drunkenness() <= 0) {
      return;
    }

    drunkenness.update((level) =>
      clampDrunkenness(level - soberingSeconds * SOBERING_PER_SECOND),
    );
  }

  function clearReaction(): void {
    reaction.set(null);
  }

  function reset(): void {
    consumed.set([]);
    drunkenness.set(0);
    lastDrinkId.set(null);
    reaction.set(null);
    timeSinceDrink.set(0);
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
    spentTotal,
    soberingProgress,
    orderDrink,
    passTime,
    clearReaction,
    reset,
  };
}
