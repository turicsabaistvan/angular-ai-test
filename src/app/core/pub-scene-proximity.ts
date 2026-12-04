import type { CharacterId, ScenePosition } from './pub-scene.models';

/**
 * Characters who greet Csaba automatically when he walks up to them. Kata
 * stands behind the counter, the other three are the seated guests.
 */
export type GreeterId = Extract<CharacterId, 'kata' | 'denes' | 'jani' | 'robi'>;

export const GREETER_IDS: readonly GreeterId[] = [
  'kata',
  'denes',
  'jani',
  'robi',
];

/**
 * Kata is separated from the room by the counter, so Csaba can never get as
 * close to her as to the guests. Her radius is therefore a little wider: it
 * matches the walkable strip in front of the bar.
 */
export const KATA_INTERACTION_RADIUS = 2;

/** Dénes, Jani and Robi are reachable at arm's length. */
export const GUEST_INTERACTION_RADIUS = 1.6;

/** Per-character distance at which the automatic greeting starts. */
export const GREETER_INTERACTION_RADIUS: Readonly<Record<GreeterId, number>> = {
  kata: KATA_INTERACTION_RADIUS,
  denes: GUEST_INTERACTION_RADIUS,
  jani: GUEST_INTERACTION_RADIUS,
  robi: GUEST_INTERACTION_RADIUS,
};

export interface GreeterPosition {
  readonly id: CharacterId;
  readonly position: ScenePosition;
}

export function isGreeterId(
  value: string | null | undefined,
): value is GreeterId {
  return (
    value === 'kata' ||
    value === 'denes' ||
    value === 'jani' ||
    value === 'robi'
  );
}

/** Distance between two points on the pub floor (the Y axis is ignored). */
export function flatDistance(a: ScenePosition, b: ScenePosition): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * Returns the closest greeter whose interaction radius contains Csaba, or
 * `null` when he is not standing next to anyone. Non-greeter characters
 * (Csaba himself) are ignored.
 */
export function findGreeterInRange(
  greeters: readonly GreeterPosition[],
  player: ScenePosition,
  radii: Readonly<Record<GreeterId, number>> = GREETER_INTERACTION_RADIUS,
): GreeterId | null {
  let nearest: GreeterId | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const greeter of greeters) {
    if (!isGreeterId(greeter.id)) {
      continue;
    }

    const distance = flatDistance(player, greeter.position);

    if (distance <= radii[greeter.id] && distance < nearestDistance) {
      nearest = greeter.id;
      nearestDistance = distance;
    }
  }

  return nearest;
}

export interface ProximityGreeter {
  /** The greeter Csaba is currently inside the radius of, if any. */
  readonly currentGreeter: GreeterId | null;
  /**
   * Feeds the current positions into the detector. It returns a greeter only
   * when Csaba has just *entered* that greeter's radius; standing still or
   * remaining inside the radius returns `null`, which keeps the automatic
   * greeting from restarting on every animation frame. Once Csaba steps out
   * and comes back, the greeting fires again.
   */
  update(
    greeters: readonly GreeterPosition[],
    player: ScenePosition,
    radii?: Readonly<Record<GreeterId, number>>,
  ): GreeterId | null;
  reset(): void;
}

export function createProximityGreeter(): ProximityGreeter {
  let current: GreeterId | null = null;

  return {
    get currentGreeter(): GreeterId | null {
      return current;
    },
    update(
      greeters: readonly GreeterPosition[],
      player: ScenePosition,
      radii: Readonly<Record<GreeterId, number>> = GREETER_INTERACTION_RADIUS,
    ): GreeterId | null {
      const nearest = findGreeterInRange(greeters, player, radii);

      if (nearest === current) {
        return null;
      }

      current = nearest;

      return nearest;
    },
    reset(): void {
      current = null;
    },
  };
}
