import type {
  PubCharacter,
  PubLocation,
  PubSceneLayout,
  ScenePosition,
} from './pub-scene.models';

const RETEK_UTCA = 'Retek utca 14';

export const PUB_LOCATION: PubLocation = {
  name: 'Gránit presszó',
  address: RETEK_UTCA,
  city: 'Budapest',
  style: 'Family Guy ihletésű, rajzfilmes 3D belső tér',
} as const;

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
    position: { x: -1.1, z: 2.1 },
  },
  {
    id: 'kata',
    name: 'Kata',
    role: 'csapos',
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

export function characterNames(
  characters: readonly PubCharacter[] = PUB_CHARACTERS,
): string {
  return characters.map((character) => character.name).join(', ');
}
