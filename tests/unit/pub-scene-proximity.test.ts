import { describe, expect, it } from 'vitest';
import { PUB_CHARACTERS, getCharacterById } from '../../src/app/core/pub-scene.data';
import type { CharacterId } from '../../src/app/core/pub-scene.models';
import {
  GREETER_INTERACTION_RADIUS,
  createProximityGreeter,
  findGreeterInRange,
  isGreeterId,
  type GreeterPosition,
} from '../../src/app/core/pub-scene-proximity';

const greeters: readonly GreeterPosition[] = PUB_CHARACTERS.map((character) => ({
  id: character.id,
  position: character.position,
}));

function positionOf(id: CharacterId): GreeterPosition {
  const character = getCharacterById(PUB_CHARACTERS, id);

  if (!character) {
    throw new Error(`Missing character ${id}`);
  }

  return { id: character.id, position: character.position };
}

/** A point `offset` units away from `origin` along the +X axis. */
function near(
  origin: GreeterPosition,
  offset: number,
): { x: number; z: number } {
  return { x: origin.position.x + offset, z: origin.position.z };
}

describe('isGreeterId', () => {
  it('accepts Kata and the three guests', () => {
    for (const id of ['kata', 'denes', 'jani', 'robi']) {
      expect(isGreeterId(id)).toBe(true);
    }
  });

  it('rejects Csaba and unknown or empty values', () => {
    expect(isGreeterId('csaba')).toBe(false);
    expect(isGreeterId('unknown')).toBe(false);
    expect(isGreeterId(null)).toBe(false);
    expect(isGreeterId(undefined)).toBe(false);
  });
});

describe('findGreeterInRange', () => {
  it('returns null while Csaba is in the middle of the room', () => {
    expect(findGreeterInRange(greeters, { x: 0, z: 3.5 })).toBeNull();
  });

  it('ignores Csaba when looking for a greeter', () => {
    const csaba = positionOf('csaba');

    expect(
      findGreeterInRange([csaba], { x: csaba.position.x, z: csaba.position.z }),
    ).toBeNull();
  });

  it('greets at each guest once Csaba steps inside their radius', () => {
    for (const id of ['denes', 'jani', 'robi'] as const) {
      const greeter = positionOf(id);
      const radius = GREETER_INTERACTION_RADIUS[id];

      expect(findGreeterInRange(greeters, near(greeter, radius - 0.05))).toBe(id);
      expect(findGreeterInRange(greeters, near(greeter, radius + 0.5))).not.toBe(id);
    }
  });

  it('uses a wider radius for Kata because the counter separates her', () => {
    const kata = positionOf('kata');
    const guestRadius = GREETER_INTERACTION_RADIUS.denes;
    const kataRadius = GREETER_INTERACTION_RADIUS.kata;

    expect(kataRadius).toBeGreaterThan(guestRadius);
    expect(findGreeterInRange(greeters, near(kata, 1.8))).toBe('kata');
  });

  it('picks the closest greeter when two radii overlap', () => {
    const denes = positionOf('denes');
    const radii = {
      ...GREETER_INTERACTION_RADIUS,
      denes: 10,
      robi: 10,
    };
    // Right next to Dénes but still far from Robi, with both radii widened.
    const player = { x: denes.position.x - 1, z: denes.position.z };

    expect(findGreeterInRange(greeters, player, radii)).toBe('denes');
  });
});

describe('createProximityGreeter', () => {
  it('greets once on entry and not while Csaba keeps standing there', () => {
    const detector = createProximityGreeter();
    const robi = positionOf('robi');
    const inside = near(robi, 1);

    expect(detector.update(greeters, inside)).toBe('robi');
    expect(detector.currentGreeter).toBe('robi');

    // Same spot, several frames: no repeated greeting.
    expect(detector.update(greeters, inside)).toBeNull();
    expect(detector.update(greeters, near(robi, 0.5))).toBeNull();
  });

  it('greets again only after Csaba leaves the radius and returns', () => {
    const detector = createProximityGreeter();
    const jani = positionOf('jani');

    expect(detector.update(greeters, near(jani, 1))).toBe('jani');

    // Walk away: the detector remembers that Csaba is no longer nearby.
    expect(detector.update(greeters, { x: 0, z: 6 })).toBeNull();
    expect(detector.currentGreeter).toBeNull();

    // Coming back starts a fresh round.
    expect(detector.update(greeters, near(jani, 1))).toBe('jani');
  });

  it('greets the next character when Csaba walks from one to another', () => {
    const detector = createProximityGreeter();
    const denes = positionOf('denes');
    const robi = positionOf('robi');

    expect(detector.update(greeters, near(denes, 1))).toBe('denes');
    expect(detector.update(greeters, near(robi, 1))).toBe('robi');
  });

  it('reset clears the remembered state', () => {
    const detector = createProximityGreeter();
    const kata = positionOf('kata');

    expect(detector.update(greeters, near(kata, 1))).toBe('kata');

    detector.reset();

    expect(detector.currentGreeter).toBeNull();
    expect(detector.update(greeters, near(kata, 1))).toBe('kata');
  });
});
