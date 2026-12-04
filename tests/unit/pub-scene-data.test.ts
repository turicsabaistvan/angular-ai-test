import { describe, expect, it } from 'vitest';
import {
  PUB_CHARACTERS,
  PUB_LOCATION,
  PUB_SCENE_LAYOUT,
  characterNames,
  getCharacterById,
  isInsideRoom,
} from '../../src/app/core/pub-scene.data';

describe('PUB_LOCATION', () => {
  it('places the Gránit presszó at the Retek utca corner', () => {
    expect(PUB_LOCATION.name).toBe('Gránit presszó');
    expect(PUB_LOCATION.address).toBe('Retek utca 14');
  });
});

describe('PUB_CHARACTERS', () => {
  it('lists the five regulars in the expected order', () => {
    expect(PUB_CHARACTERS).toHaveLength(5);
    expect(characterNames()).toBe('Csaba, Kata, Dénes, Robi, Jani');
  });

  it('uses a unique id for every character', () => {
    const ids = PUB_CHARACTERS.map((character) => character.id);

    expect(new Set(ids).size).toBe(PUB_CHARACTERS.length);
  });

  it('describes Csaba with his sunglasses, stubble and quilted yellow jacket', () => {
    const csaba = getCharacterById(PUB_CHARACTERS, 'csaba');

    expect(csaba?.name).toBe('Csaba');
    expect(csaba?.look.hair).toBe('short-brown');
    expect(csaba?.look.glasses).toBe('sunglasses');
    expect(csaba?.look.stubble).toBe(true);
    expect(csaba?.look.quilted).toBe(true);
    expect(csaba?.palette.outer).toBe('#f2c230');
  });

  it('describes Kata as the green-dressed bartender with a ponytail', () => {
    const kata = getCharacterById(PUB_CHARACTERS, 'kata');

    expect(kata?.role).toBe('csapos');
    expect(kata?.look.hair).toBe('ponytail');
    expect(kata?.look.outfit).toBe('v-neck-dress');
    expect(kata?.look.earrings).toBe(true);
    expect(kata?.palette.outer).toBe('#2fbf54');
  });

  it('describes Dénes in a black blazer with clasped hands', () => {
    const denes = getCharacterById(PUB_CHARACTERS, 'denes');

    expect(denes?.look.outfit).toBe('blazer');
    expect(denes?.look.claspedHands).toBe(true);
    expect(denes?.palette.outer).toBe('#1d1d24');
    expect(denes?.palette.top).toBe('#efe9da');
  });

  it('describes Robi and Jani as bald guests', () => {
    const robi = getCharacterById(PUB_CHARACTERS, 'robi');
    const jani = getCharacterById(PUB_CHARACTERS, 'jani');

    expect(robi?.look.hair).toBe('bald');
    expect(robi?.palette.outer).toBe('#ee7a1f');
    expect(jani?.look.hair).toBe('bald');
    expect(jani?.look.glasses).toBe('clear');
    expect(jani?.palette.outer).toBe('#3f9a4a');
    expect(jani?.look.height).toBeLessThan(robi?.look.height ?? 0);
  });

  it('places every character inside the pub', () => {
    for (const character of PUB_CHARACTERS) {
      expect(isInsideRoom(PUB_SCENE_LAYOUT, character.position)).toBe(true);
    }
  });

  it('returns undefined for an unknown character', () => {
    expect(getCharacterById(PUB_CHARACTERS, 'nobody')).toBeUndefined();
  });

  it('builds every character from scene data, not external image paths', () => {
    for (const character of PUB_CHARACTERS) {
      expect(character.palette.outer).toMatch(/^#[0-9a-f]{6}$/i);
      expect(character.look.height).toBeGreaterThan(1);
    }
  });
});

describe('PUB_SCENE_LAYOUT', () => {
  it('describes a room with a bar counter opposite the entrance', () => {
    expect(PUB_SCENE_LAYOUT.room.width).toBe(14);
    expect(PUB_SCENE_LAYOUT.room.depth).toBe(14);
    expect(PUB_SCENE_LAYOUT.room.wainscotHeight).toBeGreaterThan(1);
    expect(PUB_SCENE_LAYOUT.bar.z).toBeLessThan(0);
    expect(PUB_SCENE_LAYOUT.bar.height).toBeGreaterThan(1);
    expect(PUB_SCENE_LAYOUT.bar.width).toBeGreaterThanOrEqual(6);
  });

  it('places two round high tables with bar stools on the right-hand side', () => {
    expect(PUB_SCENE_LAYOUT.tables).toHaveLength(2);

    for (const table of PUB_SCENE_LAYOUT.tables) {
      expect(table.x).toBeGreaterThan(0);
      expect(table.height).toBeGreaterThanOrEqual(1);
      expect(table.radius).toBeGreaterThan(0.5);
      expect(table.stools).toBeGreaterThanOrEqual(4);
    }
  });

  it('places four bar stools on the left-hand side of the room', () => {
    expect(PUB_SCENE_LAYOUT.barStools).toHaveLength(4);

    for (const stool of PUB_SCENE_LAYOUT.barStools) {
      expect(stool.x).toBeLessThan(0);
      expect(isInsideRoom(PUB_SCENE_LAYOUT, stool)).toBe(true);
    }

    const positions = new Set(
      PUB_SCENE_LAYOUT.barStools.map((stool) => `${stool.x}:${stool.z}`),
    );

    expect(positions.size).toBe(PUB_SCENE_LAYOUT.barStools.length);
  });

  it('mounts the TV in the top-right corner at a 45° angle to the walls', () => {
    const { tv, room } = PUB_SCENE_LAYOUT;

    expect(tv.x).toBeGreaterThan(0);
    expect(tv.z).toBeGreaterThan(0);
    expect(tv.y).toBeGreaterThan(room.wainscotHeight);
    expect(tv.y + tv.height / 2).toBeLessThan(room.height);
    expect(tv.width).toBeGreaterThan(1);

    // The screen normal is a quarter turn away from both wall normals, i.e.
    // the set is mounted at exactly 45° across the corner.
    const angleToBackWall = Math.abs(Math.abs(tv.rotationY) - Math.PI);

    expect(angleToBackWall).toBeCloseTo(Math.PI / 4, 5);
  });

  it('checks positions against the room bounds', () => {
    expect(isInsideRoom(PUB_SCENE_LAYOUT, { x: 0, z: 0 })).toBe(true);
    expect(isInsideRoom(PUB_SCENE_LAYOUT, { x: 100, z: 0 })).toBe(false);
    expect(isInsideRoom(PUB_SCENE_LAYOUT, { x: 0, z: -100 })).toBe(false);
  });
});
