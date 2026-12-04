import type { PubSceneLayout, ScenePosition } from './pub-scene.models';
import {
  getDoorwayPoints,
  getSceneArea,
  isInsideDoorway,
  isInsideExterior,
  isInsideRoom,
} from './pub-scene.data';

/**
 * Pure helpers that keep Csaba inside the pub and out of the furniture.
 *
 * The 3D battle-tested version of this would use a nav mesh or a grid based
 * A*. The bar is small enough that a handful of analytic obstacles (the room
 * walls, the counter, the back cabinet and the two round tables) is plenty:
 * it stays deterministic, cheap and easy to unit test.
 */
export interface WalkOptions {
  /** Distance kept from the walls. */
  readonly roomMargin?: number;
  /** Half-width of the walking character. */
  readonly radius?: number;
  /** Extra clearance around the tables for the stools. */
  readonly tableClearance?: number;
}

interface ResolvedWalkOptions {
  readonly roomMargin: number;
  readonly radius: number;
  readonly tableClearance: number;
}

const DEFAULT_WALK_OPTIONS: ResolvedWalkOptions = {
  roomMargin: 0.55,
  radius: 0.35,
  tableClearance: 0.7,
};

function resolveOptions(options?: WalkOptions): ResolvedWalkOptions {
  return {
    roomMargin: options?.roomMargin ?? DEFAULT_WALK_OPTIONS.roomMargin,
    radius: options?.radius ?? DEFAULT_WALK_OPTIONS.radius,
    tableClearance: options?.tableClearance ?? DEFAULT_WALK_OPTIONS.tableClearance,
  };
}

function intersectsBar(
  layout: PubSceneLayout,
  position: ScenePosition,
  radius: number,
): boolean {
  const { bar } = layout;

  return (
    Math.abs(position.x - bar.x) <= bar.width / 2 + radius &&
    Math.abs(position.z - bar.z) <= bar.depth / 2 + radius
  );
}

function intersectsBackCabinet(
  layout: PubSceneLayout,
  position: ScenePosition,
  radius: number,
): boolean {
  const backZ = -layout.room.depth / 2 + 0.45;

  return (
    Math.abs(position.x) <= layout.bar.width / 2 + 0.6 + radius &&
    Math.abs(position.z - backZ) <= 0.3 + radius
  );
}

function intersectsTable(
  layout: PubSceneLayout,
  position: ScenePosition,
  radius: number,
  tableClearance: number,
): boolean {
  return layout.tables.some((table) => {
    const dx = position.x - table.x;
    const dz = position.z - table.z;

    return Math.hypot(dx, dz) <= table.radius + tableClearance + radius;
  });
}

function intersectsOutdoorTable(
  layout: PubSceneLayout,
  position: ScenePosition,
  radius: number,
): boolean {
  return layout.exterior.tables.some((table) => {
    const dx = position.x - table.x;
    const dz = position.z - table.z;

    // Chairs surround every table, so keep a generous chair clearance.
    return Math.hypot(dx, dz) <= table.radius + 0.85 + radius;
  });
}

function intersectsTree(
  layout: PubSceneLayout,
  position: ScenePosition,
  radius: number,
): boolean {
  return layout.exterior.trees.some((tree) => {
    const dx = position.x - tree.x;
    const dz = position.z - tree.z;

    return Math.hypot(dx, dz) <= 0.55 + radius;
  });
}

function intersectsBusStop(
  layout: PubSceneLayout,
  position: ScenePosition,
  radius: number,
): boolean {
  const { busStop } = layout.exterior;

  return (
    Math.abs(position.x - busStop.x) <= busStop.width / 2 + radius &&
    Math.abs(position.z - busStop.z) <= busStop.depth / 2 + radius
  );
}

/**
 * True when Csaba can stand at the position without clipping furniture. The
 * walkable world is the pub interior plus the street in front of it, joined
 * only by the doorway in the panel house facade.
 */
export function isWalkable(
  layout: PubSceneLayout,
  position: ScenePosition,
  options?: WalkOptions,
): boolean {
  const { roomMargin, radius, tableClearance } = resolveOptions(options);
  const insideRoom = isInsideRoom(layout, position, roomMargin);
  const inDoorway = isInsideDoorway(layout, position, radius);
  const onStreet = isInsideExterior(layout, position, radius);

  if (!insideRoom && !inDoorway && !onStreet) {
    return false;
  }

  if (insideRoom) {
    if (intersectsBar(layout, position, radius)) {
      return false;
    }

    if (intersectsBackCabinet(layout, position, radius)) {
      return false;
    }

    if (intersectsTable(layout, position, radius, tableClearance)) {
      return false;
    }
  }

  if (onStreet) {
    if (intersectsOutdoorTable(layout, position, radius)) {
      return false;
    }

    if (intersectsTree(layout, position, radius)) {
      return false;
    }

    if (intersectsBusStop(layout, position, radius)) {
      return false;
    }
  }

  return true;
}

/**
 * Builds the waypoint list for a trip. Street ↔ interior trips always pass
 * through both sides of the doorway, so a tapped floor point or a character
 * never leaves Csaba stuck against the facade.
 */
export function planPath(
  layout: PubSceneLayout,
  from: ScenePosition,
  to: ScenePosition,
  options?: WalkOptions,
): readonly ScenePosition[] {
  const resolvedTarget = resolveWalkTarget(layout, to, options);
  const fromArea = getSceneArea(layout, from);
  const toArea = getSceneArea(layout, resolvedTarget);

  if (fromArea === toArea) {
    return [resolvedTarget];
  }

  const doorway = getDoorwayPoints(layout);
  const waypoints =
    fromArea === 'street'
      ? [doorway.outside, doorway.inside, resolvedTarget]
      : [doorway.inside, doorway.outside, resolvedTarget];

  return waypoints;
}

/**
 * Finds the closest walkable point to `desired` by scanning rings outwards.
 * Used for floor taps that land on a table, on the bar or outside the walls.
 */
export function resolveWalkTarget(
  layout: PubSceneLayout,
  desired: ScenePosition,
  options?: WalkOptions,
): ScenePosition {
  if (isWalkable(layout, desired, options)) {
    return { x: desired.x, z: desired.z };
  }

  const step = 0.3;

  for (let ring = 1; ring <= 16; ring += 1) {
    const distance = ring * step;
    const samples = Math.max(12, Math.ceil(distance * 24));

    for (let index = 0; index < samples; index += 1) {
      const angle = (index / samples) * Math.PI * 2;
      const candidate: ScenePosition = {
        x: desired.x + Math.cos(angle) * distance,
        z: desired.z + Math.sin(angle) * distance,
      };

      if (isWalkable(layout, candidate, options)) {
        return candidate;
      }
    }
  }

  // The room centre is always clear in the Gránit presszó layout.
  return { x: 0, z: 0 };
}

/** Samples the straight segment between two points (inclusive of `to`). */
export function hasLineOfSight(
  layout: PubSceneLayout,
  from: ScenePosition,
  to: ScenePosition,
  options?: WalkOptions,
): boolean {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);

  if (distance < 0.01) {
    return isWalkable(layout, to, options);
  }

  const steps = Math.max(2, Math.ceil(distance / 0.25));

  for (let index = 1; index <= steps; index += 1) {
    const ratio = index / steps;
    const sample: ScenePosition = {
      x: from.x + dx * ratio,
      z: from.z + dz * ratio,
    };

    if (!isWalkable(layout, sample, options)) {
      return false;
    }
  }

  return true;
}

/**
 * Picks a spot roughly one step away from a character, preferring the side
 * Csaba is already standing on. Candidates blocked by the counter or tables
 * (and unreachable in a straight line) are skipped.
 */
export function approachPosition(
  layout: PubSceneLayout,
  character: ScenePosition,
  player: ScenePosition,
  options?: WalkOptions,
): ScenePosition {
  const dx = player.x - character.x;
  const dz = player.z - character.z;
  const baseAngle = Math.atan2(dz, dx);
  const distance = 1.05;
  const angleOffsets = [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180];

  for (const offset of angleOffsets) {
    const angle = baseAngle + (offset * Math.PI) / 180;
    const candidate: ScenePosition = {
      x: character.x + Math.cos(angle) * distance,
      z: character.z + Math.sin(angle) * distance,
    };

    if (
      isWalkable(layout, candidate, options) &&
      hasLineOfSight(layout, player, candidate, options)
    ) {
      return candidate;
    }
  }

  // Counter-side fallback: step from the character towards the middle of the
  // room (the walkable side of the bar) and snap to the nearest free spot.
  const roomCentre: ScenePosition = { x: 0, z: layout.room.depth * 0.1 };
  const toCentreX = roomCentre.x - character.x;
  const toCentreZ = roomCentre.z - character.z;
  const toCentreLength = Math.hypot(toCentreX, toCentreZ) || 1;
  const fallbackDistance = Math.min(2.4, toCentreLength);
  const fallback: ScenePosition = {
    x: character.x + (toCentreX / toCentreLength) * fallbackDistance,
    z: character.z + (toCentreZ / toCentreLength) * fallbackDistance,
  };

  return resolveWalkTarget(layout, fallback, options);
}

/**
 * Moves at most `maxStep` towards `target`, sliding along axis-aligned
 * obstacles when the diagonal step is blocked.
 */
export function stepTowards(
  layout: PubSceneLayout,
  current: ScenePosition,
  target: ScenePosition,
  maxStep: number,
  options?: WalkOptions,
): ScenePosition {
  const dx = target.x - current.x;
  const dz = target.z - current.z;
  const distance = Math.hypot(dx, dz);

  if (distance < 1e-4) {
    return { x: current.x, z: current.z };
  }

  const step = Math.min(Math.max(maxStep, 0), distance);
  const nextX = current.x + (dx / distance) * step;
  const nextZ = current.z + (dz / distance) * step;

  if (isWalkable(layout, { x: nextX, z: nextZ }, options)) {
    return { x: nextX, z: nextZ };
  }

  if (isWalkable(layout, { x: nextX, z: current.z }, options)) {
    return { x: nextX, z: current.z };
  }

  if (isWalkable(layout, { x: current.x, z: nextZ }, options)) {
    return { x: current.x, z: nextZ };
  }

  return { x: current.x, z: current.z };
}

export function distanceBetween(a: ScenePosition, b: ScenePosition): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * Converts a screen-space joystick vector (x: right, y: forward) into a world
 * direction relative to the current camera azimuth. With the camera behind the
 * player looking towards -Z, "up" maps to -Z.
 */
export function cameraRelativeDirection(
  azimuth: number,
  inputX: number,
  inputY: number,
): ScenePosition {
  const cos = Math.cos(azimuth);
  const sin = Math.sin(azimuth);

  return {
    x: cos * inputX - sin * inputY,
    z: -sin * inputX - cos * inputY,
  };
}
