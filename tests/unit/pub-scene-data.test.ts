import { describe, expect, it } from 'vitest';
import {
  CSABA_START_POSITION,
  PUB_CHARACTERS,
  PUB_EXTERIOR,
  PUB_LOCATION,
  PUB_SCENE_LAYOUT,
  characterNames,
  getCharacterById,
  getDoorwayPoints,
  getSceneArea,
  isInsideDoorway,
  isInsideExterior,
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

  it('starts Csaba outside while the regulars wait inside the pub', () => {
    const csaba = getCharacterById(PUB_CHARACTERS, 'csaba');

    expect(csaba?.position).toEqual(CSABA_START_POSITION);
    expect(isInsideExterior(PUB_SCENE_LAYOUT, CSABA_START_POSITION)).toBe(true);
    expect(getSceneArea(PUB_SCENE_LAYOUT, CSABA_START_POSITION)).toBe('street');

    for (const character of PUB_CHARACTERS) {
      if (character.id === 'csaba') {
        continue;
      }

      expect(isInsideRoom(PUB_SCENE_LAYOUT, character.position)).toBe(true);
      expect(getSceneArea(PUB_SCENE_LAYOUT, character.position)).toBe(
        'interior',
      );
    }
  });

  it('gives every character a pub personality', () => {
    const personalities = Object.fromEntries(
      PUB_CHARACTERS.map((character) => [
        character.id,
        character.personality,
      ]),
    );

    expect(personalities['kata']).toBe('kedves');
    expect(personalities['denes']).toBe('okoskodó');
    expect(personalities['robi']).toBe('vicces');
    expect(personalities['jani']).toBe('vicces');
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

describe('PUB_EXTERIOR', () => {
  it('describes a ten-storey panel house with the pub on its right edge', () => {
    const { panelHouse, frontage } = PUB_SCENE_LAYOUT.exterior;

    expect(panelHouse.floors).toBe(10);
    expect(panelHouse.width).toBeGreaterThan(frontage.width);
    // The pub frontage ends exactly at the right edge of the house.
    expect(frontage.right).toBe(panelHouse.x + panelHouse.width / 2);
    expect(PUB_EXTERIOR).toBe(PUB_SCENE_LAYOUT.exterior);
  });

  it('splits the pub frontage into a left door and a right window', () => {
    const { frontage } = PUB_SCENE_LAYOUT.exterior;

    expect(frontage.doorShare).toBe(0.5);
    expect(frontage.windowShare).toBe(0.5);
    expect(frontage.doorShare + frontage.windowShare).toBe(1);
    expect(frontage.doorCenterX).toBeLessThan(0);
    expect(frontage.windowCenterX).toBeGreaterThan(0);
    expect(frontage.sign.toLowerCase()).toContain('tudás centrum');
  });

  it('places four round outdoor tables with four chairs each', () => {
    const tables = PUB_SCENE_LAYOUT.exterior.tables;

    expect(tables).toHaveLength(4);
    expect(new Set(tables.map((table) => table.id)).size).toBe(4);

    for (const table of tables) {
      expect(table.chairs).toBe(4);
      expect(table.radius).toBeGreaterThan(0.4);
      expect(table.z).toBeGreaterThan(
        PUB_SCENE_LAYOUT.exterior.sidewalk.zEnd,
      );
      expect(isInsideExterior(PUB_SCENE_LAYOUT, table)).toBe(true);
    }
  });

  it('puts exactly two trees to the right of the panel house', () => {
    const trees = PUB_SCENE_LAYOUT.exterior.trees;
    const rightEdge =
      PUB_SCENE_LAYOUT.exterior.panelHouse.x +
      PUB_SCENE_LAYOUT.exterior.panelHouse.width / 2;

    expect(trees).toHaveLength(2);

    for (const tree of trees) {
      expect(tree.x).toBeGreaterThan(rightEdge);
      expect(tree.height).toBeGreaterThan(2);
    }
  });

  it('places a bus stop after the sidewalk', () => {
    const { busStop, sidewalk, panelHouse } = PUB_SCENE_LAYOUT.exterior;

    expect(busStop.sign).toContain('BUSZ');
    expect(busStop.x).toBeGreaterThan(sidewalk.xEnd);
    expect(busStop.z).toBeGreaterThan(panelHouse.frontZ);
  });

  it('joins the street and the interior through a doorway', () => {
    const points = getDoorwayPoints(PUB_SCENE_LAYOUT);

    expect(isInsideDoorway(PUB_SCENE_LAYOUT, points.outside)).toBe(true);
    expect(isInsideDoorway(PUB_SCENE_LAYOUT, points.inside)).toBe(true);
    expect(getSceneArea(PUB_SCENE_LAYOUT, points.outside)).toBe('street');
    expect(getSceneArea(PUB_SCENE_LAYOUT, points.inside)).toBe('interior');
  });
});
