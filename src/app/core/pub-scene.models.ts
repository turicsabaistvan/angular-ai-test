export type CharacterId = 'csaba' | 'kata' | 'denes' | 'robi' | 'jani';

export type CharacterBuild = 'slim' | 'average' | 'stocky';

export type HairStyle = 'short-brown' | 'ponytail' | 'short-dark' | 'bald';

export type GlassesStyle = 'sunglasses' | 'clear' | 'none';

export type OutfitStyle = 'quilted-jacket' | 'v-neck-dress' | 'blazer' | 'coat';

export interface CharacterPalette {
  readonly skin: string;
  readonly skinShade: string;
  readonly hair: string;
  readonly hairShade: string;
  /** Shirt, sweater or the base layer under a jacket. */
  readonly top: string;
  /** Jacket, coat or dress: the dominant outer garment. */
  readonly outer: string;
  readonly legs: string;
  readonly shoes: string;
  /** Eye colour, lens tint or other small accent. */
  readonly accent: string;
  /** Stripes, buttons, stitching and other secondary detail. */
  readonly detail: string;
}

export interface CharacterLook {
  readonly height: number;
  readonly build: CharacterBuild;
  readonly hair: HairStyle;
  readonly glasses: GlassesStyle;
  readonly outfit: OutfitStyle;
  readonly stubble: boolean;
  readonly earrings: boolean;
  readonly claspedHands: boolean;
  readonly quilted: boolean;
}

export interface ScenePosition {
  readonly x: number;
  readonly z: number;
}

export interface PubCharacter {
  readonly id: CharacterId;
  readonly name: string;
  readonly role: string;
  /** Kata is kind, Dénes pedantic, Robi and Jani are the pub jokers. */
  readonly personality: string;
  readonly description: string;
  readonly quote: string;
  readonly look: CharacterLook;
  readonly palette: CharacterPalette;
  readonly position: ScenePosition;
}

export interface RoundTableSpec {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
  readonly stools: number;
}

/** A loose bar stool standing along the left-hand side of the room. */
export interface PubStoolSpec {
  readonly x: number;
  readonly z: number;
  /** Rotation around Y so the seat faces into the room. */
  readonly rotationY: number;
}

/**
 * The wall-mounted TV opposite the counter. It is rotated 45° across the
 * corner (three quarters of a turn from +Z) so the screen faces the bar.
 */
export interface PubTvSpec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rotationY: number;
  readonly width: number;
  readonly height: number;
}

export interface PubSceneRoom {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly wainscotHeight: number;
}

export interface PubBarSpec {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly x: number;
  readonly z: number;
}

export interface PanelHouseSpec {
  /** Centre of the building footprint on the X axis. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** Number of residential floors above the ground floor. */
  readonly floors: number;
  readonly floorHeight: number;
  readonly groundHeight: number;
  /** Z of the street-facing facade; the pub interior sits behind it. */
  readonly frontZ: number;
}

export interface PubFrontageSpec {
  /** The pub occupies the right-most part of the panel house ground floor. */
  readonly width: number;
  readonly left: number;
  readonly right: number;
  /** Half of the frontage is the entrance, the other half is the window. */
  readonly doorShare: number;
  readonly windowShare: number;
  readonly doorWidth: number;
  readonly doorHeight: number;
  readonly doorCenterX: number;
  readonly windowWidth: number;
  readonly windowHeight: number;
  readonly windowCenterX: number;
  /** Clearly visible sign above the entrance. */
  readonly sign: string;
}

/** A round outdoor table with four chairs, standing after the pavement. */
export interface OutdoorTableSpec {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
  readonly chairs: number;
}

export interface TreeSpec {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly crownRadius: number;
}

export interface BusStopSpec {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly roofHeight: number;
  readonly sign: string;
}

export interface PubExteriorSpec {
  readonly panelHouse: PanelHouseSpec;
  readonly frontage: PubFrontageSpec;
  readonly walkable: {
    readonly minX: number;
    readonly maxX: number;
    readonly maxZ: number;
  };
  readonly sidewalk: {
    readonly zStart: number;
    readonly zEnd: number;
    readonly xStart: number;
    readonly xEnd: number;
  };
  /** Four small round tables with four chairs each, past the pavement. */
  readonly tables: readonly OutdoorTableSpec[];
  /** Exactly two trees to the right of the panel house. */
  readonly trees: readonly TreeSpec[];
  readonly busStop: BusStopSpec;
}

/** Where Csaba is standing: on the street or inside the Gránit presszó. */
export type SceneArea = 'street' | 'interior';

export interface PubSceneLayout {
  readonly room: PubSceneRoom;
  readonly bar: PubBarSpec;
  readonly tables: readonly RoundTableSpec[];
  /** Four bar stools lined up on the left-hand side. */
  readonly barStools: readonly PubStoolSpec[];
  /** TV in the top-right corner facing the counter, angled at 45°. */
  readonly tv: PubTvSpec;
  /** Street, panel house, bus stop and outdoor seating in front of the pub. */
  readonly exterior: PubExteriorSpec;
}

export interface PubLocation {
  readonly name: string;
  readonly address: string;
  readonly city: string;
  readonly style: string;
}

export type SceneStatus = 'idle' | 'loading' | 'ready' | 'fallback';

/**
 * `overview` is the wide pub camera, `follow` tracks Csaba around the room.
 * Both can be orbited by dragging on the canvas.
 */
export type CameraMode = 'overview' | 'follow';
