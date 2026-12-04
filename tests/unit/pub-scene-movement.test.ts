import { describe, expect, it } from 'vitest';
import {
  PUB_CHARACTERS,
  PUB_SCENE_LAYOUT,
  getCharacterById,
} from '../../src/app/core/pub-scene.data';
import {
  approachPosition,
  cameraRelativeDirection,
  distanceBetween,
  hasLineOfSight,
  isWalkable,
  resolveWalkTarget,
  stepTowards,
} from '../../src/app/core/pub-scene-movement';

const layout = PUB_SCENE_LAYOUT;
const csabaStart = getCharacterById(PUB_CHARACTERS, 'csaba')?.position ?? {
  x: -1.1,
  z: 2.1,
};

describe('isWalkable', () => {
  it('allows the open floor and Csaba’s starting spot', () => {
    expect(isWalkable(layout, { x: 0, z: 1 })).toBe(true);
    expect(isWalkable(layout, csabaStart)).toBe(true);
  });

  it('blocks the walls, the bar counter and the round tables', () => {
    expect(isWalkable(layout, { x: 100, z: 0 })).toBe(false);
    expect(isWalkable(layout, { x: layout.bar.x, z: layout.bar.z })).toBe(false);
    expect(
      isWalkable(layout, { x: layout.tables[0].x, z: layout.tables[0].z }),
    ).toBe(false);
  });
});

describe('resolveWalkTarget', () => {
  it('keeps a free floor tap unchanged', () => {
    expect(resolveWalkTarget(layout, { x: 1, z: 2 })).toEqual({ x: 1, z: 2 });
  });

  it('snaps a tap on the bar to a walkable spot nearby', () => {
    const target = resolveWalkTarget(layout, {
      x: layout.bar.x,
      z: layout.bar.z,
    });

    expect(isWalkable(layout, target)).toBe(true);
    expect(distanceBetween(target, { x: layout.bar.x, z: layout.bar.z })).toBeLessThan(4);
  });
});

describe('approachPosition', () => {
  for (const id of ['kata', 'denes', 'robi', 'jani'] as const) {
    it(`finds a reachable spot next to ${id}`, () => {
      const character = getCharacterById(PUB_CHARACTERS, id);

      expect(character).toBeDefined();

      const spot = approachPosition(layout, character!.position, csabaStart);

      expect(isWalkable(layout, spot)).toBe(true);
      expect(hasLineOfSight(layout, csabaStart, spot)).toBe(true);
      expect(distanceBetween(spot, character!.position)).toBeLessThan(3);
    });
  }
});

describe('stepTowards', () => {
  it('moves towards the target without leaving walkable ground', () => {
    let position = { x: 0, z: 5 };
    const target = { x: 0, z: -2 };

    for (let step = 0; step < 100; step += 1) {
      position = stepTowards(layout, position, target, 0.2);
      expect(isWalkable(layout, position)).toBe(true);
    }

    expect(distanceBetween(position, target)).toBeLessThan(0.01);
  });

  it('stops in front of the bar instead of walking through it', () => {
    let position = { x: 0, z: 0 };

    for (let step = 0; step < 100; step += 1) {
      position = stepTowards(layout, position, { x: 0, z: -5 }, 0.2);
    }

    expect(position.z).toBeGreaterThan(layout.bar.z);
    expect(isWalkable(layout, position)).toBe(true);
  });
});

describe('cameraRelativeDirection', () => {
  it('maps joystick up to -Z with the default camera', () => {
    const direction = cameraRelativeDirection(0, 0, 1);

    expect(direction.x).toBeCloseTo(0);
    expect(direction.z).toBeCloseTo(-1);
  });

  it('maps joystick right to +X with the default camera', () => {
    const direction = cameraRelativeDirection(0, 1, 0);

    expect(direction.x).toBeCloseTo(1);
    expect(direction.z).toBeCloseTo(0);
  });

  it('rotates the input with the camera azimuth', () => {
    const direction = cameraRelativeDirection(Math.PI / 2, 0, 1);

    expect(direction.x).toBeCloseTo(-1);
    expect(direction.z).toBeCloseTo(0);
  });
});
