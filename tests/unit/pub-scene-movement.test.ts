import { describe, expect, it } from 'vitest';
import {
  CSABA_START_POSITION,
  PUB_CHARACTERS,
  PUB_SCENE_LAYOUT,
  getCharacterById,
  getDoorwayPoints,
} from '../../src/app/core/pub-scene.data';
import {
  approachPosition,
  cameraRelativeDirection,
  distanceBetween,
  hasLineOfSight,
  isWalkable,
  planPath,
  resolveWalkTarget,
  stepTowards,
} from '../../src/app/core/pub-scene-movement';

const layout = PUB_SCENE_LAYOUT;
const csabaStart = getCharacterById(PUB_CHARACTERS, 'csaba')?.position ?? {
  x: CSABA_START_POSITION.x,
  z: CSABA_START_POSITION.z,
};
/** The old pub interior starting spot, used for line-of-sight checks. */
const interiorStart = { x: 0, z: 3.5 };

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

      const spot = approachPosition(layout, character!.position, interiorStart);

      expect(isWalkable(layout, spot)).toBe(true);
      expect(hasLineOfSight(layout, interiorStart, spot)).toBe(true);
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

describe('street movement', () => {
  it('makes the pavement and the area around the tables walkable', () => {
    expect(isWalkable(layout, CSABA_START_POSITION)).toBe(true);
    expect(isWalkable(layout, { x: 5, z: 11.5 })).toBe(true);

    // The outdoor table itself is an obstacle.
    const table = layout.exterior.tables[0];

    expect(isWalkable(layout, { x: table.x, z: table.z })).toBe(false);
  });

  it('blocks walking through the facade except at the doorway', () => {
    const frontZ = layout.exterior.panelHouse.frontZ;
    const doorX = layout.exterior.frontage.doorCenterX;

    // In front of the window, halfway through the wall: blocked.
    expect(isWalkable(layout, { x: 4, z: frontZ - 0.2 })).toBe(false);
    expect(isWalkable(layout, { x: 4, z: frontZ + 0.2 })).toBe(false);

    // The doorway itself is the opening.
    expect(isWalkable(layout, { x: doorX, z: frontZ - 0.2 })).toBe(true);
    expect(isWalkable(layout, { x: doorX, z: frontZ + 0.2 })).toBe(true);
  });

  it('routes street ↔ interior trips through the doorway', () => {
    const doorway = getDoorwayPoints(layout);
    const insideTarget = { x: 0, z: 2 };
    const path = planPath(layout, CSABA_START_POSITION, insideTarget);

    expect(path.length).toBeGreaterThanOrEqual(3);
    expect(path[0]).toEqual(doorway.outside);
    expect(path[1]).toEqual(doorway.inside);
    expect(path[path.length - 1].z).toBeLessThan(
      layout.exterior.panelHouse.frontZ,
    );

    const backOut = planPath(layout, insideTarget, CSABA_START_POSITION);

    expect(backOut[0]).toEqual(doorway.inside);
    expect(backOut[1]).toEqual(doorway.outside);
  });

  it('keeps an indoor-only trip as a single destination', () => {
    const path = planPath(layout, { x: 0, z: 3 }, { x: 1, z: 2 });

    expect(path).toHaveLength(1);
    expect(path[0]).toEqual({ x: 1, z: 2 });
  });
});
