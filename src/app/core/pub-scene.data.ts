import type {
  PubCharacter,
  PubExteriorSpec,
  PubLocation,
  PubSceneLayout,
  ScenePosition,
} from './pub-scene.models';

const RETEK_UTCA = 'Retek utca 14';

export const PUB_LOCATION: PubLocation = {
  name: 'Gránit presszó',
  address: RETEK_UTCA,
  city: 'Budapest',
  style: 'Family Guy ihletésű, rajzfilmes 3D jelenet, kültéri panelházzal',
} as const;

/**
 * Csaba starts on the street, in front of the right edge of the ten-storey
 * panel house. The pub entrance is a short walk to the left.
 */
export const CSABA_START_POSITION: ScenePosition = { x: 8.6, z: 8.2 };

/**
 * The street scene in front of the pub. The Gránit presszó occupies the
 * right-most ground-floor frontage of a ten-storey panel house. Past the
 * pavements there are four outdoor tables, two trees on the right and a bus
 * stop at the end of the sidewalk.
 */
export const PUB_EXTERIOR: PubExteriorSpec = {
  panelHouse: {
    x: -7.5,
    z: 3,
    width: 29,
    depth: 8,
    floors: 10,
    floorHeight: 2.4,
    groundHeight: 4.2,
    frontZ: 7,
  },
  frontage: {
    width: 14,
    left: -7,
    right: 7,
    doorShare: 0.5,
    windowShare: 0.5,
    doorWidth: 2.6,
    doorHeight: 2.7,
    doorCenterX: -3.5,
    windowWidth: 6.4,
    windowHeight: 2.3,
    windowCenterX: 3.5,
    sign: 'TUDÁS CENTRUM',
  },
  walkable: {
    minX: -21.5,
    maxX: 29.5,
    maxZ: 19,
  },
  sidewalk: {
    zStart: 7,
    zEnd: 9.4,
    xStart: -22,
    xEnd: 20,
  },
  tables: [
    { id: 'outdoor-table-1', x: -4.4, z: 11.2, radius: 0.55, height: 0.78, chairs: 4 },
    { id: 'outdoor-table-2', x: 1.6, z: 11.2, radius: 0.55, height: 0.78, chairs: 4 },
    { id: 'outdoor-table-3', x: -4.4, z: 14.8, radius: 0.55, height: 0.78, chairs: 4 },
    { id: 'outdoor-table-4', x: 1.6, z: 14.8, radius: 0.55, height: 0.78, chairs: 4 },
  ],
  trees: [
    { id: 'tree-1', x: 12.4, z: 8.9, height: 3.6, crownRadius: 1.35 },
    { id: 'tree-2', x: 16.4, z: 8.9, height: 4.0, crownRadius: 1.5 },
  ],
  busStop: {
    x: 22.4,
    z: 9.6,
    width: 4.2,
    depth: 1.7,
    roofHeight: 2.75,
    sign: 'BUSZMEGÁLLÓ',
  },
};

/**
 * The five residents of the Gránit presszó. Every field is data-driven so the
 * canvas placeholder art and the future PNG sprite set can share one source of
 * truth.
 */
export const PUB_CHARACTERS: readonly PubCharacter[] = [
  {
    id: 'csaba',
    name: 'Csaba',
    role: 'főszereplő',
    personality: 'kíváncsi vendég',
    description:
      'Rövid barna haj, borosta, fekete napszemüveg kékesszöld tükrös lencsékkel, sárga steppelt kabát és sötétszürke pulóver.',
    quote: 'Egy kávé, és kezdődhet a nap.',
    look: {
      height: 1.82,
      build: 'average',
      hair: 'short-brown',
      glasses: 'sunglasses',
      outfit: 'quilted-jacket',
      stubble: true,
      earrings: false,
      claspedHands: false,
      quilted: true,
    },
    palette: {
      skin: '#f1c69b',
      skinShade: '#d9a273',
      hair: '#6a4527',
      hairShade: '#4a2f1a',
      top: '#3b3b45',
      outer: '#f2c230',
      legs: '#2e3948',
      shoes: '#17161a',
      accent: '#57d6d2',
      detail: '#c99a1c',
    },
    position: CSABA_START_POSITION,
  },
  {
    id: 'kata',
    name: 'Kata',
    role: 'csapos',
    personality: 'kedves',
    description:
      'Sötét vörösesbarna haj magas lófarokban, zöldesszürke szemek, kis fehér fülbevaló és élénkzöld V-nyakú hosszú ujjú ruha.',
    quote: 'A pultnál mindig akad egy hely.',
    look: {
      height: 1.72,
      build: 'slim',
      hair: 'ponytail',
      glasses: 'none',
      outfit: 'v-neck-dress',
      stubble: false,
      earrings: true,
      claspedHands: false,
      quilted: false,
    },
    palette: {
      skin: '#f5cfab',
      skinShade: '#dbaa80',
      hair: '#5b2c20',
      hairShade: '#3f1c14',
      top: '#2fbf54',
      outer: '#2fbf54',
      legs: '#f5cfab',
      shoes: '#1a1a1e',
      accent: '#9db4a6',
      detail: '#1f8f3c',
    },
    position: { x: 1.55, z: -5.15 },
  },
  {
    id: 'denes',
    name: 'Dénes',
    role: 'törzsvendég',
    personality: 'okoskodó',
    description:
      'Rövid sötétbarna haj, fekete zakó, világos vékony csíkos ing, sötét nadrág, lazán összefont kezek.',
    quote: 'Csak egy gyors espressó, aztán megyek.',
    look: {
      height: 1.84,
      build: 'average',
      hair: 'short-dark',
      glasses: 'none',
      outfit: 'blazer',
      stubble: false,
      earrings: false,
      claspedHands: true,
      quilted: false,
    },
    palette: {
      skin: '#edc198',
      skinShade: '#d09a6d',
      hair: '#3a281d',
      hairShade: '#241610',
      top: '#efe9da',
      outer: '#1d1d24',
      legs: '#2a2a32',
      shoes: '#121216',
      accent: '#5a4636',
      detail: '#b9ae95',
    },
    position: { x: 2.4, z: -1.15 },
  },
  {
    id: 'robi',
    name: 'Robi',
    role: 'vendég',
    personality: 'vicces',
    description:
      'Körülbelül 47 éves, átlagos testalkat, kopasz, narancssárga kabát, sötét nadrág.',
    quote: 'A sarok asztal a kedvencem.',
    look: {
      height: 1.78,
      build: 'average',
      hair: 'bald',
      glasses: 'none',
      outfit: 'coat',
      stubble: false,
      earrings: false,
      claspedHands: false,
      quilted: false,
    },
    palette: {
      skin: '#e7b88c',
      skinShade: '#c68f64',
      hair: '#8a6a4f',
      hairShade: '#6b4f37',
      top: '#45454d',
      outer: '#ee7a1f',
      legs: '#2a2a31',
      shoes: '#151519',
      accent: '#4a3423',
      detail: '#c55c0f',
    },
    position: { x: -3.9, z: -0.3 },
  },
  {
    id: 'jani',
    name: 'Jani',
    role: 'vendég',
    personality: 'vicces',
    description:
      'Alacsony, vékony, kopasz, szemüveges, zöld kabát, sötét nadrág.',
    quote: 'Hoztam olvasnivalót is.',
    look: {
      height: 1.6,
      build: 'slim',
      hair: 'bald',
      glasses: 'clear',
      outfit: 'coat',
      stubble: false,
      earrings: false,
      claspedHands: false,
      quilted: false,
    },
    palette: {
      skin: '#f0c8a0',
      skinShade: '#d49d72',
      hair: '#8a6a4f',
      hairShade: '#6b4f37',
      top: '#ece6d8',
      outer: '#3f9a4a',
      legs: '#2b2b33',
      shoes: '#17171b',
      accent: '#3b2f26',
      detail: '#2c7536',
    },
    position: { x: 2.7, z: 2.9 },
  },
];

/**
 * Two round high tables on the right, four loose bar stools on the left and a
 * TV mounted across the top-right corner, opposite the counter.
 */
export const PUB_SCENE_LAYOUT: PubSceneLayout = {
  room: {
    width: 14,
    depth: 14,
    height: 4.2,
    wainscotHeight: 1.35,
  },
  bar: {
    width: 7,
    depth: 0.9,
    height: 1.18,
    x: 0,
    z: -4.2,
  },
  tables: [
    { id: 'table-window', x: 4.4, z: -1.1, radius: 0.74, height: 1.12, stools: 4 },
    { id: 'table-corner', x: 4.4, z: 2.7, radius: 0.74, height: 1.12, stools: 4 },
  ],
  barStools: [
    { x: -5.5, z: -2.1, rotationY: Math.PI / 2 },
    { x: -5.5, z: -0.5, rotationY: Math.PI / 2 },
    { x: -5.5, z: 1.1, rotationY: Math.PI / 2 },
    { x: -5.5, z: 2.7, rotationY: Math.PI / 2 },
  ],
  tv: {
    x: 5.0,
    y: 2.95,
    z: 5.0,
    // Turned three quarters around so the screen faces the counter, making a
    // 45° angle with each wall of the corner.
    rotationY: (-3 * Math.PI) / 4,
    width: 2.4,
    height: 1.35,
  },
  exterior: PUB_EXTERIOR,
};

export function getCharacterById(
  characters: readonly PubCharacter[],
  id: string,
): PubCharacter | undefined {
  return characters.find((character) => character.id === id);
}

export function isInsideRoom(
  layout: PubSceneLayout,
  position: ScenePosition,
  margin = 0.5,
): boolean {
  const halfWidth = layout.room.width / 2 - margin;
  const halfDepth = layout.room.depth / 2 - margin;

  return (
    Math.abs(position.x) <= halfWidth && Math.abs(position.z) <= halfDepth
  );
}

/** True when the point is on the street in front of the panel house. */
export function isInsideExterior(
  layout: PubSceneLayout,
  position: ScenePosition,
  margin = 0.3,
): boolean {
  const { exterior } = layout;
  const { frontZ } = exterior.panelHouse;
  const { minX, maxX, maxZ } = exterior.walkable;

  return (
    position.x >= minX + margin &&
    position.x <= maxX - margin &&
    position.z >= frontZ + margin &&
    position.z <= maxZ - margin
  );
}

/**
 * The doorway is the only opening between the street and the pub. Its small
 * corridor bridges the interior room margin and the exterior pavement so
 * walking through the door never falls into a dead band between the two.
 */
export function isInsideDoorway(
  layout: PubSceneLayout,
  position: ScenePosition,
  radius = 0.35,
): boolean {
  const { frontZ } = layout.exterior.panelHouse;
  const { doorCenterX, doorWidth } = layout.exterior.frontage;
  const halfDoor = Math.max(0.2, doorWidth / 2 - radius);

  return (
    Math.abs(position.x - doorCenterX) <= halfDoor &&
    position.z >= frontZ - 1.4 &&
    position.z <= frontZ + 1.4
  );
}

/**
 * Convenience predicate for the renderer and tests: `street` outside the
 * facade, `interior` once Csaba has stepped through the doorway.
 */
export function getSceneArea(
  layout: PubSceneLayout,
  position: ScenePosition,
): 'street' | 'interior' {
  return position.z > layout.exterior.panelHouse.frontZ ? 'street' : 'interior';
}

/**
 * Waypoints on both sides of the doorway. The scene walker routes every
 * street ↔ interior trip through these points.
 */
export function getDoorwayPoints(layout: PubSceneLayout): {
  readonly outside: ScenePosition;
  readonly inside: ScenePosition;
} {
  const { frontZ } = layout.exterior.panelHouse;
  const { doorCenterX } = layout.exterior.frontage;

  return {
    outside: { x: doorCenterX, z: frontZ + 1.2 },
    inside: { x: doorCenterX, z: frontZ - 1.2 },
  };
}

export function characterNames(
  characters: readonly PubCharacter[] = PUB_CHARACTERS,
): string {
  return characters.map((character) => character.name).join(', ');
}
