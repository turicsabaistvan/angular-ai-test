import * as THREE from 'three';
import type {
  BusStopSpec,
  CameraMode,
  CharacterId,
  OutdoorTableSpec,
  PanelHouseSpec,
  PubCharacter,
  PubFrontageSpec,
  PubSceneLayout,
  PubTvSpec,
  RoundTableSpec,
  SceneArea,
  ScenePosition,
  TreeSpec,
} from '../../core/pub-scene.models';
import {
  CSABA_START_POSITION,
  PUB_CHARACTERS,
  PUB_SCENE_LAYOUT,
} from '../../core/pub-scene.data';
import { COLLAPSE_THRESHOLD } from '../../core/game-state';
import {
  approachPosition,
  cameraRelativeDirection,
  distanceBetween,
  planPath,
  stepTowards,
  type WalkOptions,
} from '../../core/pub-scene-movement';
import {
  createProximityGreeter,
  type GreeterId,
} from '../../core/pub-scene-proximity';
import {
  createAwningTexture,
  createChalkboardTexture,
  createCharacterTexture,
  createFloorTexture,
  createNameLabelTexture,
  createPlaqueTexture,
  createPosterTexture,
  createSignTexture,
  createTvScreenTexture,
  createWoodTexture,
} from './pub-scene.art';

const OUTLINE_COLOR = 0x0d0b09;

interface MutablePosition {
  x: number;
  z: number;
}

interface CharacterRig {
  readonly id: CharacterId;
  readonly sprite: THREE.Sprite;
  readonly label: THREE.Sprite;
  readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  readonly baseY: number;
  readonly labelBaseY: number;
  readonly phase: number;
}

interface MeshOptions {
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly rotateY?: number;
  readonly outline?: boolean;
  readonly outlineScale?: number;
  readonly shadow?: boolean;
}

export interface PubSceneCallbacks {
  /** Fired once Csaba has walked close enough to the tapped character. */
  readonly onCharacterReached?: (id: CharacterId) => void;
  /**
   * Fired the moment Csaba enters a greeter's interaction radius (Kata,
   * Dénes, Jani or Robi), even without tapping them first. It fires only on
   * entry, so standing next to the character does not repeat the greeting
   * every frame; Csaba has to step away and return for a new one.
   */
  readonly onCharacterGreeted?: (id: GreeterId) => void;
  /** Fired whenever Csaba steps through the pub doorway or back outside. */
  readonly onAreaChanged?: (area: SceneArea) => void;
}

export interface PubSceneHandle {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  resize(width: number, height: number): void;
  frame(time: number): void;
  setSelected(id: CharacterId | null): void;
  setAutoRotate(value: boolean): void;
  setDrunkenness(value: number): void;
  setCameraMode(mode: CameraMode): void;
  setMoveInput(x: number, y: number): void;
  orbitBy(deltaX: number, deltaY: number): void;
  walkTo(point: ScenePosition): void;
  walkToCharacter(id: CharacterId): void;
  resetView(): void;
  pick(clientX: number, clientY: number, rect: DOMRect): CharacterId | null;
  pickFloor(clientX: number, clientY: number, rect: DOMRect): ScenePosition | null;
  dispose(): void;
}

function createToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([76, 138, 196, 255]);
  const texture = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;

  return texture;
}

function outlined(mesh: THREE.Mesh, scale = 1.035): THREE.Mesh {
  const outline = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({
      color: OUTLINE_COLOR,
      side: THREE.BackSide,
    }),
  );
  outline.scale.setScalar(scale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);

  return mesh;
}

function box(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
  options: MeshOptions = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(options.x ?? 0, options.y ?? 0, options.z ?? 0);
  mesh.rotation.y = options.rotateY ?? 0;

  if (options.shadow !== false) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  if (options.outline !== false) {
    outlined(mesh, options.outlineScale ?? 1.03);
  }

  return mesh;
}

function cylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  segments: number,
  material: THREE.Material,
  options: MeshOptions = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
  );
  mesh.position.set(options.x ?? 0, options.y ?? 0, options.z ?? 0);
  mesh.rotation.y = options.rotateY ?? 0;

  if (options.shadow !== false) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  if (options.outline !== false) {
    outlined(mesh, options.outlineScale ?? 1.04);
  }

  return mesh;
}

function plane(
  width: number,
  height: number,
  material: THREE.Material,
  options: MeshOptions = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(options.x ?? 0, options.y ?? 0, options.z ?? 0);
  mesh.rotation.y = options.rotateY ?? 0;

  if (options.shadow !== false) {
    mesh.receiveShadow = true;
  }

  return mesh;
}

function disposeScene(
  root: THREE.Object3D,
  extraTextures: readonly THREE.Texture[],
): void {
  const textures = new Set<THREE.Texture>(extraTextures);

  root.traverse((object) => {
    if (object instanceof THREE.Sprite) {
      object.material.map?.dispose();
      object.material.dispose();
      return;
    }

    if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.LineSegments)) {
      return;
    }

    if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
      object.geometry.dispose();
    }

    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];

    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) {
          textures.add(value);
        }
      }

      material.dispose();
    }
  });

  textures.forEach((texture) => texture.dispose());
}

function buildRoom(
  scene: THREE.Scene,
  layout: PubSceneLayout,
  gradient: THREE.DataTexture,
  woodTexture: THREE.Texture,
  floorTexture: THREE.Texture,
): {
  readonly woodMaterial: THREE.MeshToonMaterial;
  readonly darkWoodMaterial: THREE.MeshToonMaterial;
  readonly trimWoodMaterial: THREE.MeshToonMaterial;
  readonly blackMaterial: THREE.MeshToonMaterial;
  readonly brassMaterial: THREE.MeshToonMaterial;
  readonly stoneMaterial: THREE.MeshToonMaterial;
  readonly wallMaterial: THREE.MeshToonMaterial;
} {
  const { room } = layout;

  const woodMaterial = new THREE.MeshToonMaterial({ map: woodTexture, gradientMap: gradient });
  const darkWoodMaterial = new THREE.MeshToonMaterial({ color: 0x5a3418, gradientMap: gradient });
  const trimWoodMaterial = new THREE.MeshToonMaterial({ color: 0x7a4a26, gradientMap: gradient });
  const blackMaterial = new THREE.MeshToonMaterial({ color: 0x2c2a26, gradientMap: gradient });
  const brassMaterial = new THREE.MeshToonMaterial({ color: 0xc9a15f, gradientMap: gradient });
  const stoneMaterial = new THREE.MeshToonMaterial({ color: 0x3c3730, gradientMap: gradient });
  const wallMaterial = new THREE.MeshToonMaterial({ color: 0xe9d3ad, gradientMap: gradient });
  const ceilingMaterial = new THREE.MeshToonMaterial({ color: 0xe0cba6, gradientMap: gradient });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(room.width, room.depth),
    new THREE.MeshToonMaterial({ map: floorTexture, gradientMap: gradient }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(room.width, room.depth),
    ceilingMaterial,
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = room.height;
  scene.add(ceiling);

  const wall = (x: number, z: number, rotateY: number, length: number): THREE.Group => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotateY;

    const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(length, room.height),
      wallMaterial,
    );
    surface.position.y = room.height / 2;
    surface.receiveShadow = true;
    group.add(surface);

    group.add(
      box(length, room.wainscotHeight, 0.09, woodMaterial, {
        y: room.wainscotHeight / 2,
        z: 0.06,
        outlineScale: 1.01,
      }),
    );

    const bays = Math.max(4, Math.round(length / 1.05));

    for (let index = 0; index <= bays; index += 1) {
      const xPosition = -length / 2 + (length / bays) * index;
      group.add(
        box(0.09, room.wainscotHeight, 0.15, trimWoodMaterial, {
          x: xPosition,
          y: room.wainscotHeight / 2,
          z: 0.11,
          outline: false,
          shadow: false,
        }),
      );
    }

    group.add(
      box(length, 0.14, 0.2, trimWoodMaterial, {
        y: room.wainscotHeight,
        z: 0.12,
        outlineScale: 1.01,
      }),
    );
    group.add(
      box(length, 0.14, 0.14, darkWoodMaterial, {
        y: 0.07,
        z: 0.11,
        outline: false,
        shadow: false,
      }),
    );
    group.add(
      box(length, 0.16, 0.2, trimWoodMaterial, {
        y: room.height - 0.08,
        z: 0.1,
        outlineScale: 1.01,
      }),
    );

    scene.add(group);

    return group;
  };

  wall(0, -room.depth / 2, 0, room.width);
  wall(-room.width / 2, 0, Math.PI / 2, room.depth);
  wall(room.width / 2, 0, -Math.PI / 2, room.depth);

  for (let index = 0; index < 5; index += 1) {
    scene.add(
      box(room.width - 0.2, 0.2, 0.2, darkWoodMaterial, {
        y: room.height - 0.2,
        z: -room.depth / 2 + 1.4 + index * 2.8,
        outline: false,
        shadow: false,
      }),
    );
  }

  return {
    woodMaterial,
    darkWoodMaterial,
    trimWoodMaterial,
    blackMaterial,
    brassMaterial,
    stoneMaterial,
    wallMaterial,
  };
}

function buildBar(
  scene: THREE.Scene,
  layout: PubSceneLayout,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const { bar, room } = layout;
  const { woodMaterial, darkWoodMaterial, blackMaterial, brassMaterial, trimWoodMaterial } =
    materials;

  scene.add(
    box(bar.width, bar.height, bar.depth, woodMaterial, {
      x: bar.x,
      y: bar.height / 2,
      z: bar.z,
    }),
  );

  for (let index = -3; index <= 3; index += 1) {
    scene.add(
      box(0.09, bar.height - 0.18, 0.06, darkWoodMaterial, {
        x: bar.x + index,
        y: bar.height / 2 - 0.01,
        z: bar.z + bar.depth / 2 + 0.02,
        outline: false,
        shadow: false,
      }),
    );
  }

  scene.add(
    box(bar.width + 0.5, 0.12, bar.depth + 0.35, materials.stoneMaterial, {
      x: bar.x,
      y: bar.height + 0.06,
      z: bar.z,
    }),
  );

  const rail = cylinder(0.04, 0.04, bar.width - 0.5, 10, brassMaterial, {
    x: bar.x,
    y: 0.3,
    z: bar.z + bar.depth / 2 + 0.24,
    outline: false,
    shadow: false,
  });
  rail.rotation.z = Math.PI / 2;
  scene.add(rail);

  for (let index = -2; index <= 2; index += 1) {
    const support = cylinder(0.025, 0.025, 0.26, 8, brassMaterial, {
      x: index * 1.5,
      y: 0.17,
      z: bar.z + bar.depth / 2 + 0.22,
      outline: false,
      shadow: false,
    });
    scene.add(support);
  }

  // Beer taps on the counter.
  const tapBase = box(0.5, 0.12, 0.36, blackMaterial, {
    x: bar.x - 1.5,
    y: bar.height + 0.18,
    z: bar.z,
  });
  scene.add(tapBase);
  scene.add(
    cylinder(0.05, 0.06, 0.42, 10, brassMaterial, {
      x: bar.x - 1.5,
      y: bar.height + 0.42,
      z: bar.z,
    }),
  );

  for (let index = 0; index < 3; index += 1) {
    const tap = cylinder(0.03, 0.03, 0.24, 8, blackMaterial, {
      x: bar.x - 1.66 + index * 0.16,
      y: bar.height + 0.62,
      z: bar.z + 0.04,
      outline: false,
    });
    tap.rotation.x = 0.8;
    scene.add(tap);
  }

  // Espresso machine.
  scene.add(
    box(0.9, 0.5, 0.5, darkWoodMaterial, {
      x: bar.x + 1.6,
      y: bar.height + 0.37,
      z: bar.z,
    }),
  );
  scene.add(
    box(0.7, 0.08, 0.4, brassMaterial, {
      x: bar.x + 1.6,
      y: bar.height + 0.66,
      z: bar.z,
      outline: false,
    }),
  );
  scene.add(
    cylinder(0.12, 0.12, 0.16, 12, blackMaterial, {
      x: bar.x + 1.55,
      y: bar.height + 0.14,
      z: bar.z + 0.32,
      outline: false,
    }),
  );

  // Back bar: cabinet, mirror, shelves and bottles.
  const backZ = -room.depth / 2 + 0.45;
  scene.add(
    box(8.2, 1.0, 0.6, woodMaterial, {
      x: 0,
      y: 0.5,
      z: backZ,
    }),
  );
  scene.add(
    box(8.4, 0.1, 0.72, darkWoodMaterial, {
      x: 0,
      y: 1.03,
      z: backZ,
      outlineScale: 1.01,
    }),
  );

  const mirror = plane(
    4.1,
    2.05,
    new THREE.MeshToonMaterial({ color: 0x8ba6a0, gradientMap: gradient }),
    { y: 2.2, z: -room.depth / 2 + 0.04 },
  );
  scene.add(mirror);
  scene.add(box(4.3, 0.1, 0.12, trimWoodMaterial, { y: 3.25, z: -room.depth / 2 + 0.1 }));
  scene.add(box(4.3, 0.1, 0.12, trimWoodMaterial, { y: 1.16, z: -room.depth / 2 + 0.1 }));
  scene.add(box(0.1, 2.2, 0.12, trimWoodMaterial, { x: -2.1, y: 2.2, z: -room.depth / 2 + 0.1 }));
  scene.add(box(0.1, 2.2, 0.12, trimWoodMaterial, { x: 2.1, y: 2.2, z: -room.depth / 2 + 0.1 }));

  const bottleColors = [0x2f6b46, 0x8a4a2a, 0x4f6a8a, 0xb08a3a, 0x7a3a3a];
  const bottleMaterials = bottleColors.map(
    (color) => new THREE.MeshToonMaterial({ color, gradientMap: gradient }),
  );

  for (const side of [-1, 1] as const) {
    for (const shelfY of [1.5, 2.12, 2.74]) {
      scene.add(
        box(2.9, 0.08, 0.36, trimWoodMaterial, {
          x: side * 3.55,
          y: shelfY,
          z: backZ - 0.05,
          outlineScale: 1.01,
        }),
      );

      for (let index = 0; index < 7; index += 1) {
        const bottle = cylinder(
          0.06,
          0.07,
          0.3 + (index % 3) * 0.05,
          8,
          bottleMaterials[(index + (side > 0 ? 2 : 0)) % bottleMaterials.length],
          {
            x: side * 3.55 - 1.2 + index * 0.4,
            y: shelfY + 0.2,
            z: backZ - 0.05,
            outline: false,
            shadow: false,
          },
        );
        scene.add(bottle);
      }
    }
  }

  const sign = plane(
    4.1,
    1.37,
    new THREE.MeshBasicMaterial({
      map: createSignTexture('GRÁNIT', 'PRESSZÓ · RETEK UTCA 14'),
    }),
    { y: 3.38, z: -room.depth / 2 + 0.07 },
  );
  scene.add(sign);
}

function buildStool(
  x: number,
  z: number,
  rotateY: number,
  materials: ReturnType<typeof buildRoom>,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotateY;

  group.add(
    cylinder(0.24, 0.24, 0.09, 18, materials.woodMaterial, {
      y: 0.8,
      outlineScale: 1.05,
    }),
  );

  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
    group.add(
      cylinder(0.032, 0.032, 0.78, 8, materials.blackMaterial, {
        x: Math.cos(angle) * 0.17,
        y: 0.39,
        z: Math.sin(angle) * 0.17,
        outline: false,
        shadow: false,
      }),
    );
  }

  const footRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.022, 6, 20),
    materials.blackMaterial,
  );
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.31;
  group.add(footRing);

  group.add(
    box(0.07, 0.5, 0.07, materials.blackMaterial, {
      x: -0.16,
      y: 1.03,
      z: -0.22,
      outline: false,
      shadow: false,
    }),
  );
  group.add(
    box(0.07, 0.5, 0.07, materials.blackMaterial, {
      x: 0.16,
      y: 1.03,
      z: -0.22,
      outline: false,
      shadow: false,
    }),
  );
  group.add(
    box(0.42, 0.12, 0.08, materials.woodMaterial, {
      x: 0,
      y: 1.3,
      z: -0.22,
      outlineScale: 1.04,
    }),
  );

  return group;
}

function buildTable(
  scene: THREE.Scene,
  table: RoundTableSpec,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const group = new THREE.Group();
  group.position.set(table.x, 0, table.z);

  group.add(
    cylinder(0.44, 0.5, 0.08, 20, materials.blackMaterial, {
      y: 0.04,
      outlineScale: 1.02,
    }),
  );
  group.add(
    cylinder(0.075, 0.1, table.height - 0.1, 12, materials.blackMaterial, {
      y: table.height / 2,
      outline: false,
    }),
  );
  group.add(
    cylinder(table.radius, table.radius, 0.1, 32, materials.woodMaterial, {
      y: table.height,
      outlineScale: 1.02,
    }),
  );

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(table.radius, 0.035, 8, 32),
    materials.darkWoodMaterial,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = table.height + 0.02;
  group.add(rim);

  // Coffee cups and a candle on top of every table.
  const cupMaterial = new THREE.MeshToonMaterial({ color: 0xf7f0e2, gradientMap: gradient });
  for (const side of [-1, 1] as const) {
    group.add(
      cylinder(0.09, 0.075, 0.11, 14, cupMaterial, {
        x: side * 0.28,
        y: table.height + 0.11,
        z: side * 0.16,
        outlineScale: 1.05,
        shadow: false,
      }),
    );
  }
  group.add(
    cylinder(0.05, 0.06, 0.16, 10, materials.brassMaterial, {
      y: table.height + 0.13,
      z: -0.24,
      outlineScale: 1.05,
      shadow: false,
    }),
  );
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27a }),
  );
  flame.position.set(0, table.height + 0.23, -0.24);
  group.add(flame);

  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(table.radius + 1.05, 36),
    new THREE.MeshToonMaterial({ color: 0x36513a, gradientMap: gradient }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.008;
  rug.receiveShadow = true;
  group.add(rug);

  for (let index = 0; index < table.stools; index += 1) {
    const angle = (index / table.stools) * Math.PI * 2 + Math.PI / 4;
    const stool = buildStool(
      Math.cos(angle) * 1.3,
      Math.sin(angle) * 1.3,
      -angle + Math.PI / 2,
      materials,
    );
    group.add(stool);
  }

  scene.add(group);
}

function buildBarStools(
  scene: THREE.Scene,
  layout: PubSceneLayout,
  materials: ReturnType<typeof buildRoom>,
): void {
  for (const stool of layout.barStools) {
    scene.add(buildStool(stool.x, stool.z, stool.rotationY, materials));
  }
}

/**
 * Wall-mounted cartoon TV, built from boxes and an animated procedural
 * canvas texture. It sits in the top-right corner and faces the counter.
 */
function buildTv(
  scene: THREE.Scene,
  tv: PubTvSpec,
  materials: ReturnType<typeof buildRoom>,
): { update(timeSeconds: number): void } {
  const screen = createTvScreenTexture();
  const group = new THREE.Group();
  group.position.set(tv.x, tv.y, tv.z);
  group.rotation.y = tv.rotationY;

  // Wall bracket behind the set.
  group.add(
    box(0.24, 0.24, 0.5, materials.blackMaterial, {
      z: -0.32,
      outline: false,
      shadow: false,
    }),
  );

  // Bezel, inner panel and screen.
  group.add(
    box(tv.width + 0.24, tv.height + 0.24, 0.18, materials.blackMaterial, {
      outlineScale: 1.02,
    }),
  );
  group.add(
    box(tv.width + 0.08, tv.height + 0.08, 0.2, materials.stoneMaterial, {
      z: 0.02,
      outline: false,
      shadow: false,
    }),
  );

  group.add(
    plane(tv.width, tv.height, new THREE.MeshBasicMaterial({ map: screen.texture }), {
      z: 0.12,
    }),
  );

  // Aerial antennae on top of the set.
  for (const side of [-1, 1] as const) {
    const antenna = cylinder(0.018, 0.018, 0.5, 6, materials.brassMaterial, {
      x: side * 0.5,
      y: tv.height / 2 + 0.3,
      z: -0.05,
      outline: false,
      shadow: false,
    });
    antenna.rotation.z = side * 0.42;
    group.add(antenna);
  }

  // Little red power LED in the bottom-right bezel.
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xf25c54 }),
  );
  led.position.set(tv.width / 2 + 0.06, -tv.height / 2 - 0.02, 0.11);
  group.add(led);

  scene.add(group);

  return {
    update(timeSeconds: number): void {
      screen.draw(timeSeconds);
    },
  };
}

function buildPendant(
  scene: THREE.Scene,
  x: number,
  z: number,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const cableLength = 1.15;
  const shadeY = 4.2 - cableLength;

  scene.add(
    cylinder(0.012, 0.012, cableLength, 6, materials.blackMaterial, {
      x,
      y: shadeY + cableLength / 2,
      z,
      outline: false,
      shadow: false,
    }),
  );

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.3, 18, 1, true),
    new THREE.MeshToonMaterial({
      color: 0x2c5c3d,
      side: THREE.DoubleSide,
      gradientMap: gradient,
    }),
  );
  shade.position.set(x, shadeY, z);
  scene.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe3a4 }),
  );
  bulb.position.set(x, shadeY - 0.14, z);
  scene.add(bulb);
}

function buildCharacter(
  scene: THREE.Scene,
  character: PubCharacter,
  index: number,
): CharacterRig {
  const texture = createCharacterTexture(character);
  const source = texture.image as { width: number; height: number };
  const aspect = source.width / source.height;
  const height = character.look.height;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.28,
    depthWrite: true,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(height * aspect, height, 1);
  sprite.position.set(character.position.x, height / 2 + 0.03, character.position.z);
  sprite.userData['characterId'] = character.id;
  scene.add(sprite);

  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createNameLabelTexture(character.name),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  // Small and discreet so the labels never hide the characters or furniture.
  label.scale.set(0.6, 0.183, 1);
  label.position.set(character.position.x, height + 0.22, character.position.z);
  scene.add(label);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.58, 36),
    new THREE.MeshBasicMaterial({
      color: 0xf3c75a,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(character.position.x, 0.02, character.position.z);
  ring.visible = false;
  scene.add(ring);

  // Every character is drawn procedurally onto a canvas: the scene never
  // loads portraits or any other external image.

  return {
    id: character.id,
    sprite,
    label,
    ring,
    baseY: sprite.position.y,
    labelBaseY: label.position.y,
    phase: index * 1.15,
  };
}

function buildInteriorDecor(
  scene: THREE.Scene,
  layout: PubSceneLayout,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const { room } = layout;

  // Window with a light awning on the left wall.
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-room.width / 2 + 0.09, 0, 2.3);
  windowGroup.rotation.y = Math.PI / 2;

  windowGroup.add(box(2.7, 2.0, 0.12, materials.trimWoodMaterial, { y: 2.25 }));
  const glass = plane(
    2.3,
    1.6,
    new THREE.MeshToonMaterial({ color: 0xbfe0dd, gradientMap: gradient }),
    { y: 2.3, z: 0.08 },
  );
  windowGroup.add(glass);
  windowGroup.add(box(0.08, 1.65, 0.08, materials.darkWoodMaterial, { y: 2.3, z: 0.14 }));
  windowGroup.add(box(2.35, 0.08, 0.08, materials.darkWoodMaterial, { y: 2.3, z: 0.14 }));
  scene.add(windowGroup);

  const awning = box(3.3, 0.12, 1.05, new THREE.MeshToonMaterial({
    map: createAwningTexture(),
    gradientMap: gradient,
  }), {
    x: -room.width / 2 + 0.55,
    y: 3.35,
    z: 2.3,
    outlineScale: 1.02,
  });
  awning.rotation.z = -0.28;
  scene.add(awning);

  const plaque = plane(
    1.65,
    0.59,
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture() }),
    {
      x: -room.width / 2 + 0.07,
      y: 3.0,
      z: -1.7,
      rotateY: Math.PI / 2,
    },
  );
  scene.add(plaque);

  const chalkboard = plane(
    1.35,
    1.0,
    new THREE.MeshBasicMaterial({ map: createChalkboardTexture() }),
    {
      x: room.width / 2 - 0.07,
      y: 2.45,
      z: 1.2,
      rotateY: -Math.PI / 2,
    },
  );
  scene.add(chalkboard);
  scene.add(box(0.08, 1.12, 1.47, materials.trimWoodMaterial, {
    x: room.width / 2 - 0.1,
    y: 2.45,
    z: 1.2,
  }));

  const posterOne = plane(
    0.9,
    1.18,
    new THREE.MeshBasicMaterial({ map: createPosterTexture('KÁVÉ', '#c9a15f') }),
    {
      x: room.width / 2 - 0.07,
      y: 2.5,
      z: -3.3,
      rotateY: -Math.PI / 2,
    },
  );
  scene.add(posterOne);

  const posterTwo = plane(
    0.82,
    1.08,
    new THREE.MeshBasicMaterial({ map: createPosterTexture('PRESSZÓ', '#4c8b5c') }),
    {
      x: -room.width / 2 + 0.07,
      y: 2.5,
      z: 5.4,
      rotateY: Math.PI / 2,
    },
  );
  scene.add(posterTwo);

  // A plant to break up the corner.
  const plant = new THREE.Group();
  plant.position.set(-5.6, 0, 5.4);
  plant.add(
    cylinder(0.28, 0.22, 0.38, 14, new THREE.MeshToonMaterial({
      color: 0xa8613a,
      gradientMap: gradient,
    }), { y: 0.19 }),
  );
  const leafMaterial = new THREE.MeshToonMaterial({ color: 0x3f7a43, gradientMap: gradient });
  for (let index = 0; index < 6; index += 1) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 8), leafMaterial);
    const angle = (index / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.18, 0.85, Math.sin(angle) * 0.18);
    leaf.rotation.set(Math.cos(angle) * 0.4, 0, Math.sin(angle) * 0.4);
    plant.add(leaf);
  }
  scene.add(plant);

  // Door frame on the left wall near the front.
  const door = new THREE.Group();
  door.position.set(-room.width / 2 + 0.08, 0, 5.6);
  door.rotation.y = Math.PI / 2;
  door.add(box(1.5, 2.75, 0.12, materials.trimWoodMaterial, { y: 1.38 }));
  door.add(box(1.16, 2.4, 0.12, materials.darkWoodMaterial, { y: 1.3, z: 0.02 }));
  door.add(
    plane(
      0.92,
      1.0,
      new THREE.MeshToonMaterial({ color: 0x9fc4c4, gradientMap: gradient }),
      { y: 1.85, z: 0.1 },
    ),
  );
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 8),
    materials.brassMaterial,
  );
  handle.position.set(0.42, 1.15, 0.12);
  door.add(handle);
  scene.add(door);
}

/**
 * The ten-storey panel house that hosts the pub on its right-most ground-floor
 * frontage. The facade is built from boxes and window planes, no external
 * assets.
 */
function buildPanelHouse(
  scene: THREE.Scene,
  house: PanelHouseSpec,
  frontage: PubFrontageSpec,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const panelMaterial = new THREE.MeshToonMaterial({
    color: 0xc8c4ba,
    gradientMap: gradient,
  });
  const panelShadeMaterial = new THREE.MeshToonMaterial({
    color: 0xb0ada6,
    gradientMap: gradient,
  });
  const windowMaterial = new THREE.MeshToonMaterial({
    color: 0x7fa9b8,
    gradientMap: gradient,
  });
  const windowFrameMaterial = new THREE.MeshToonMaterial({
    color: 0x6f716f,
    gradientMap: gradient,
  });

  const left = house.x - house.width / 2;
  const upperHeight = house.floors * house.floorHeight;
  const facadeBottom = house.groundHeight;
  const facadeCenterY = facadeBottom + upperHeight / 2;

  // Main wall above the ground floor.
  scene.add(
    box(house.width, upperHeight, 0.5, panelMaterial, {
      x: house.x,
      y: facadeCenterY,
      z: house.frontZ - 0.25,
      outlineScale: 1.005,
    }),
  );

  // Ground floor wall to the left of the pub frontage.
  const leftWidth = frontage.left - left;

  if (leftWidth > 0) {
    scene.add(
      box(leftWidth, house.groundHeight, 0.5, panelShadeMaterial, {
        x: left + leftWidth / 2,
        y: house.groundHeight / 2,
        z: house.frontZ - 0.25,
        outlineScale: 1.005,
      }),
    );

    // A couple of small shop windows keep the long ground floor alive.
    for (let index = 0; index < 3; index += 1) {
      const windowX = left + 2 + index * 4.4;

      if (windowX > frontage.left - 1.4) {
        break;
      }

      scene.add(
        plane(2.2, 1.6, windowMaterial, {
          x: windowX,
          y: 1.7,
          z: house.frontZ + 0.02,
        }),
      );
    }
  }

  // Ten floors of windows and the horizontal panel seams between them.
  const columns = 8;
  const columnWidth = house.width / columns;

  for (let floor = 0; floor < house.floors; floor += 1) {
    const floorBottom = facadeBottom + floor * house.floorHeight;
    const windowY = floorBottom + house.floorHeight * 0.58;

    scene.add(
      box(house.width + 0.12, 0.14, 0.16, panelShadeMaterial, {
        y: floorBottom,
        x: house.x,
        z: house.frontZ + 0.02,
        outline: false,
        shadow: false,
      }),
    );

    for (let column = 0; column < columns; column += 1) {
      const windowX =
        left + columnWidth * column + columnWidth / 2;

      scene.add(
        plane(1.05, 1.35, windowMaterial, {
          x: windowX,
          y: windowY,
          z: house.frontZ + 0.03,
        }),
      );
      scene.add(
        box(1.2, 0.07, 0.06, windowFrameMaterial, {
          x: windowX,
          y: windowY - 0.72,
          z: house.frontZ + 0.04,
          outline: false,
          shadow: false,
        }),
      );
    }
  }

  // Roof edge and a couple of ventilation boxes on top.
  scene.add(
    box(house.width + 0.4, 0.34, 1.0, panelShadeMaterial, {
      x: house.x,
      y: facadeBottom + upperHeight + 0.17,
      z: house.frontZ - 0.2,
      outlineScale: 1.005,
    }),
  );
  scene.add(
    box(2.4, 1.1, 1.6, panelShadeMaterial, {
      x: house.x + 4,
      y: facadeBottom + upperHeight + 0.55,
      z: house.frontZ - 2,
      outlineScale: 1.01,
    }),
  );

  // The right-hand side of the building, visible from the street corner.
  scene.add(
    box(0.4, facadeBottom + upperHeight, house.depth, panelShadeMaterial, {
      x: house.x + house.width / 2,
      y: (facadeBottom + upperHeight) / 2,
      z: house.z,
      outlineScale: 1.005,
    }),
  );

  // Keep the interior materials referenced so the type of the shared material
  // bag stays in one place; the trim is reused for the pub frontage below.
  void materials;
}

/** The pub entrance: left half is the door, right half is the window. */
function buildPubFrontage(
  scene: THREE.Scene,
  house: PanelHouseSpec,
  frontage: PubFrontageSpec,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const frontZ = house.frontZ;
  const groundHeight = house.groundHeight;
  const doorLeft = frontage.doorCenterX - frontage.doorWidth / 2;
  const doorRight = frontage.doorCenterX + frontage.doorWidth / 2;
  const facadeMaterial = new THREE.MeshToonMaterial({
    color: 0xded9cc,
    gradientMap: gradient,
  });
  const glassMaterial = new THREE.MeshToonMaterial({
    color: 0xbfe0dd,
    gradientMap: gradient,
    transparent: true,
    opacity: 0.46,
  });
  const signTexture = createSignTexture(frontage.sign, 'GRÁNIT PRESSZÓ');

  // Left half of the frontage around the open doorway.
  const leftPierWidth = doorLeft - frontage.left;
  const rightPierWidth = frontage.right - doorRight;

  scene.add(
    box(leftPierWidth, groundHeight, 0.34, facadeMaterial, {
      x: frontage.left + leftPierWidth / 2,
      y: groundHeight / 2,
      z: frontZ - 0.17,
    }),
  );
  scene.add(
    box(rightPierWidth, groundHeight, 0.34, facadeMaterial, {
      x: doorRight + rightPierWidth / 2,
      y: groundHeight / 2,
      z: frontZ - 0.17,
    }),
  );
  scene.add(
    box(frontage.doorWidth, groundHeight - frontage.doorHeight, 0.34, facadeMaterial, {
      x: frontage.doorCenterX,
      y: frontage.doorHeight + (groundHeight - frontage.doorHeight) / 2,
      z: frontZ - 0.17,
    }),
  );

  // Door frame and threshold. The opening itself stays physically open.
  scene.add(
    box(0.14, frontage.doorHeight, 0.5, materials.trimWoodMaterial, {
      x: doorLeft,
      y: frontage.doorHeight / 2,
      z: frontZ,
    }),
  );
  scene.add(
    box(0.14, frontage.doorHeight, 0.5, materials.trimWoodMaterial, {
      x: doorRight,
      y: frontage.doorHeight / 2,
      z: frontZ,
    }),
  );
  scene.add(
    box(frontage.doorWidth + 0.28, 0.14, 0.5, materials.trimWoodMaterial, {
      x: frontage.doorCenterX,
      y: frontage.doorHeight,
      z: frontZ,
    }),
  );
  scene.add(
    box(frontage.doorWidth, 0.06, 0.7, materials.stoneMaterial, {
      x: frontage.doorCenterX,
      y: 0.03,
      z: frontZ,
      outline: false,
      shadow: false,
    }),
  );

  // The open door leaf swung against the inside of the left pier.
  const doorLeaf = box(0.1, frontage.doorHeight - 0.12, frontage.doorWidth * 0.82, materials.darkWoodMaterial, {
    x: doorLeft + 0.08,
    y: frontage.doorHeight / 2,
    z: frontZ - frontage.doorWidth * 0.42,
    outlineScale: 1.01,
  });
  scene.add(doorLeaf);

  // Right half: the large pub window with a cross frame.
  const windowLeft = frontage.windowCenterX - frontage.windowWidth / 2;
  const windowRight = frontage.windowCenterX + frontage.windowWidth / 2;
  const windowBottom = 0.9;
  const windowTop = windowBottom + frontage.windowHeight;
  const windowSideWidth = windowLeft - doorRight;

  scene.add(
    box(windowSideWidth, groundHeight, 0.34, facadeMaterial, {
      x: doorRight + windowSideWidth / 2,
      y: groundHeight / 2,
      z: frontZ - 0.17,
    }),
  );
  scene.add(
    box(frontage.right - windowRight, groundHeight, 0.34, facadeMaterial, {
      x: windowRight + (frontage.right - windowRight) / 2,
      y: groundHeight / 2,
      z: frontZ - 0.17,
    }),
  );
  scene.add(
    box(frontage.windowWidth, windowBottom, 0.34, facadeMaterial, {
      x: frontage.windowCenterX,
      y: windowBottom / 2,
      z: frontZ - 0.17,
    }),
  );
  scene.add(
    box(frontage.windowWidth, groundHeight - windowTop, 0.34, facadeMaterial, {
      x: frontage.windowCenterX,
      y: windowTop + (groundHeight - windowTop) / 2,
      z: frontZ - 0.17,
    }),
  );

  scene.add(
    plane(frontage.windowWidth, frontage.windowHeight, glassMaterial, {
      x: frontage.windowCenterX,
      y: windowBottom + frontage.windowHeight / 2,
      z: frontZ + 0.01,
    }),
  );

  scene.add(
    box(frontage.windowWidth + 0.18, 0.1, 0.18, materials.trimWoodMaterial, {
      x: frontage.windowCenterX,
      y: windowTop,
      z: frontZ + 0.04,
    }),
  );
  scene.add(
    box(frontage.windowWidth + 0.18, 0.1, 0.18, materials.trimWoodMaterial, {
      x: frontage.windowCenterX,
      y: windowBottom,
      z: frontZ + 0.04,
    }),
  );
  scene.add(
    box(0.08, frontage.windowHeight, 0.12, materials.trimWoodMaterial, {
      x: frontage.windowCenterX,
      y: windowBottom + frontage.windowHeight / 2,
      z: frontZ + 0.05,
      outline: false,
      shadow: false,
    }),
  );
  scene.add(
    box(frontage.windowWidth, 0.08, 0.12, materials.trimWoodMaterial, {
      x: frontage.windowCenterX,
      y: windowBottom + frontage.windowHeight * 0.55,
      z: frontZ + 0.05,
      outline: false,
      shadow: false,
    }),
  );

  // Clearly visible "TUDÁS CENTRUM" sign over the entrance.
  scene.add(
    plane(6.4, 2.05, new THREE.MeshBasicMaterial({ map: signTexture }), {
      x: frontage.doorCenterX + 0.9,
      y: 3.42,
      z: frontZ + 0.22,
    }),
  );
  scene.add(
    box(6.7, 2.25, 0.16, materials.trimWoodMaterial, {
      x: frontage.doorCenterX + 0.9,
      y: 3.42,
      z: frontZ + 0.11,
      outlineScale: 1.01,
    }),
  );

  // Small warm lamps on both sides of the door.
  for (const lampX of [doorLeft - 0.35, doorRight + 0.35]) {
    scene.add(
      cylinder(0.09, 0.12, 0.22, 10, materials.blackMaterial, {
        x: lampX,
        y: 2.45,
        z: frontZ + 0.18,
        outline: false,
        shadow: false,
      }),
    );
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd27a }),
    );
    glow.position.set(lampX, 2.26, frontZ + 0.2);
    scene.add(glow);
  }
}

function buildOutdoorTable(
  scene: THREE.Scene,
  table: OutdoorTableSpec,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const group = new THREE.Group();
  group.position.set(table.x, 0, table.z);

  const metalMaterial = new THREE.MeshToonMaterial({
    color: 0x2f3436,
    gradientMap: gradient,
  });
  const topMaterial = new THREE.MeshToonMaterial({
    color: 0x8a5a32,
    gradientMap: gradient,
  });

  group.add(
    cylinder(0.24, 0.3, 0.06, 18, metalMaterial, { y: 0.03 }),
  );
  group.add(
    cylinder(0.06, 0.08, table.height - 0.08, 10, metalMaterial, {
      y: (table.height - 0.08) / 2,
      outline: false,
    }),
  );
  group.add(
    cylinder(table.radius, table.radius, 0.07, 24, topMaterial, {
      y: table.height,
      outlineScale: 1.03,
    }),
  );

  for (let index = 0; index < table.chairs; index += 1) {
    const angle = (index / table.chairs) * Math.PI * 2 + Math.PI / 4;
    const chairDistance = table.radius + 0.62;
    const chair = new THREE.Group();
    chair.position.set(
      Math.cos(angle) * chairDistance,
      0,
      Math.sin(angle) * chairDistance,
    );
    chair.rotation.y = -angle + Math.PI / 2;

    chair.add(
      box(0.44, 0.06, 0.44, topMaterial, { y: 0.46, outlineScale: 1.04 }),
    );
    chair.add(
      box(0.44, 0.5, 0.06, topMaterial, {
        y: 0.72,
        z: -0.19,
        outlineScale: 1.04,
      }),
    );

    for (const sideX of [-1, 1] as const) {
      for (const sideZ of [-1, 1] as const) {
        chair.add(
          cylinder(0.025, 0.025, 0.45, 6, metalMaterial, {
            x: sideX * 0.17,
            y: 0.225,
            z: sideZ * 0.17,
            outline: false,
            shadow: false,
          }),
        );
      }
    }

    group.add(chair);
  }

  scene.add(group);
  void materials;
}

function buildTree(
  scene: THREE.Scene,
  tree: TreeSpec,
  gradient: THREE.DataTexture,
): void {
  const group = new THREE.Group();
  group.position.set(tree.x, 0, tree.z);

  const trunkMaterial = new THREE.MeshToonMaterial({
    color: 0x6b4a2f,
    gradientMap: gradient,
  });
  const leafMaterial = new THREE.MeshToonMaterial({
    color: 0x3f7a43,
    gradientMap: gradient,
  });
  const leafLightMaterial = new THREE.MeshToonMaterial({
    color: 0x4f9452,
    gradientMap: gradient,
  });

  group.add(
    cylinder(0.16, 0.24, tree.height * 0.62, 10, trunkMaterial, {
      y: tree.height * 0.31,
      outlineScale: 1.03,
    }),
  );

  const crownCenter = tree.height * 0.74;
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(tree.crownRadius, 12, 10),
    leafMaterial,
  );
  crown.position.y = crownCenter;
  crown.castShadow = true;
  group.add(crown);

  for (const side of [-1, 1] as const) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(tree.crownRadius * 0.66, 10, 8),
      leafLightMaterial,
    );
    puff.position.set(
      side * tree.crownRadius * 0.55,
      crownCenter + tree.crownRadius * 0.3,
      side * tree.crownRadius * 0.18,
    );
    puff.castShadow = true;
    group.add(puff);
  }

  scene.add(group);
}

function buildBusStop(
  scene: THREE.Scene,
  busStop: BusStopSpec,
  gradient: THREE.DataTexture,
): void {
  const group = new THREE.Group();
  group.position.set(busStop.x, 0, busStop.z);

  const metalMaterial = new THREE.MeshToonMaterial({
    color: 0x35464d,
    gradientMap: gradient,
  });
  const roofMaterial = new THREE.MeshToonMaterial({
    color: 0x2d5b66,
    gradientMap: gradient,
  });
  const glassMaterial = new THREE.MeshToonMaterial({
    color: 0xbcd9dd,
    gradientMap: gradient,
    transparent: true,
    opacity: 0.42,
  });

  const postX = busStop.width / 2 - 0.18;
  const postZ = busStop.depth / 2 - 0.12;

  for (const sideX of [-1, 1] as const) {
    for (const sideZ of [-1, 1] as const) {
      group.add(
        cylinder(0.05, 0.05, busStop.roofHeight, 8, metalMaterial, {
          x: sideX * postX,
          y: busStop.roofHeight / 2,
          z: sideZ * postZ,
          outline: false,
          shadow: false,
        }),
      );
    }
  }

  group.add(
    box(busStop.width, 0.14, busStop.depth, roofMaterial, {
      y: busStop.roofHeight,
      outlineScale: 1.01,
    }),
  );

  // Back glass panel and the bench under it.
  group.add(
    box(busStop.width - 0.2, 1.7, 0.05, glassMaterial, {
      y: 1.35,
      z: -postZ,
      outline: false,
      shadow: false,
    }),
  );
  group.add(
    box(busStop.width - 0.4, 0.1, 0.42, metalMaterial, {
      y: 0.48,
      z: -postZ + 0.3,
      outlineScale: 1.02,
    }),
  );
  for (const side of [-1, 1] as const) {
    group.add(
      box(0.08, 0.46, 0.36, metalMaterial, {
        x: side * (busStop.width / 2 - 0.45),
        y: 0.25,
        z: -postZ + 0.3,
        outline: false,
        shadow: false,
      }),
    );
  }

  // Bus stop sign above the roof, with a readable label.
  group.add(
    cylinder(0.05, 0.05, 2.4, 8, metalMaterial, {
      x: -busStop.width / 2 + 0.25,
      y: 1.2,
      z: postZ + 0.4,
      outline: false,
      shadow: false,
    }),
  );
  const sign = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createNameLabelTexture(busStop.sign),
      transparent: true,
    }),
  );
  sign.scale.set(2.2, 0.67, 1);
  sign.position.set(-busStop.width / 2 + 0.25, 2.65, postZ + 0.4);
  group.add(sign);

  scene.add(group);
}

function buildStreet(
  scene: THREE.Scene,
  layout: PubSceneLayout,
  gradient: THREE.DataTexture,
): void {
  const { exterior } = layout;
  const { frontZ } = exterior.panelHouse;
  const streetMaterial = new THREE.MeshToonMaterial({
    color: 0x565a5e,
    gradientMap: gradient,
  });
  const sidewalkMaterial = new THREE.MeshToonMaterial({
    color: 0xa9a49a,
    gradientMap: gradient,
  });
  const curbMaterial = new THREE.MeshToonMaterial({
    color: 0x8d8981,
    gradientMap: gradient,
  });

  // Asphalt street covering the whole outdoor area.
  const streetWidth = exterior.walkable.maxX - exterior.walkable.minX + 4;
  const streetDepth = exterior.walkable.maxZ - frontZ + 6;

  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(streetWidth, streetDepth),
    streetMaterial,
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(
    (exterior.walkable.minX + exterior.walkable.maxX) / 2,
    -0.01,
    frontZ + streetDepth / 2 - 1.5,
  );
  street.receiveShadow = true;
  scene.add(street);

  const { sidewalk } = exterior;
  const sidewalkWidth = sidewalk.xEnd - sidewalk.xStart;
  const sidewalkDepth = sidewalk.zEnd - sidewalk.zStart;

  scene.add(
    box(sidewalkWidth, 0.12, sidewalkDepth, sidewalkMaterial, {
      x: sidewalk.xStart + sidewalkWidth / 2,
      y: 0.02,
      z: sidewalk.zStart + sidewalkDepth / 2,
      outline: false,
      shadow: false,
    }),
  );
  scene.add(
    box(sidewalkWidth, 0.13, 0.16, curbMaterial, {
      x: sidewalk.xStart + sidewalkWidth / 2,
      y: 0.035,
      z: sidewalk.zEnd,
      outline: false,
      shadow: false,
    }),
  );

  // Sidewalk running to the right, past the trees and ending before the bus
  // stop so the shelter stands beyond the paved path.
  scene.add(
    box(8, 0.12, 3.0, sidewalkMaterial, {
      x: 17,
      y: 0.02,
      z: 8.7,
      outline: false,
      shadow: false,
    }),
  );
  scene.add(
    box(5, 0.1, 3.4, sidewalkMaterial, {
      x: exterior.busStop.x,
      y: 0.015,
      z: exterior.busStop.z,
      outline: false,
      shadow: false,
    }),
  );

  // Road markings.
  const markMaterial = new THREE.MeshToonMaterial({
    color: 0xd8d4c4,
    gradientMap: gradient,
  });

  for (let index = 0; index < 4; index += 1) {
    scene.add(
      box(2.4, 0.02, 0.18, markMaterial, {
        x: -14 + index * 6,
        y: 0.005,
        z: 16.2,
        outline: false,
        shadow: false,
      }),
    );
  }
}

/** Everything on the street side: pavements, panel house, seating and stop. */
function buildExterior(
  scene: THREE.Scene,
  layout: PubSceneLayout,
  materials: ReturnType<typeof buildRoom>,
  gradient: THREE.DataTexture,
): void {
  const { exterior } = layout;

  buildStreet(scene, layout, gradient);
  buildPanelHouse(scene, exterior.panelHouse, exterior.frontage, materials, gradient);
  buildPubFrontage(scene, exterior.panelHouse, exterior.frontage, materials, gradient);

  for (const table of exterior.tables) {
    buildOutdoorTable(scene, table, materials, gradient);
  }

  for (const tree of exterior.trees) {
    buildTree(scene, tree, gradient);
  }

  buildBusStop(scene, exterior.busStop, gradient);

  // Two street lamps flank the bus stop so the street reads at dusk too.
  const lampMaterial = new THREE.MeshToonMaterial({
    color: 0x2f3436,
    gradientMap: gradient,
  });

  for (const lampX of [9.5, 21.5]) {
    scene.add(
      cylinder(0.07, 0.09, 3.2, 8, lampMaterial, {
        x: lampX,
        y: 1.6,
        z: 7.8,
        outline: false,
      }),
    );
    const lampGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe3a4 }),
    );
    lampGlow.position.set(lampX, 3.24, 7.8);
    scene.add(lampGlow);
  }
}

function buildLights(scene: THREE.Scene, layout: PubSceneLayout): void {
  const { room } = layout;

  scene.add(new THREE.HemisphereLight(0xfff2d8, 0x3a2414, 1.25));

  const keyLight = new THREE.DirectionalLight(0xfff1d0, 2.1);
  keyLight.position.set(5.5, 9, 8.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -11;
  keyLight.shadow.camera.right = 11;
  keyLight.shadow.camera.top = 11;
  keyLight.shadow.camera.bottom = -11;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 30;
  keyLight.target.position.set(0, 0, -2);
  scene.add(keyLight);
  scene.add(keyLight.target);

  const barLight = new THREE.PointLight(0xffc978, 26, 14, 2);
  barLight.position.set(0, 3.1, -4.6);
  scene.add(barLight);

  const tableLight = new THREE.PointLight(0xffd9a0, 20, 12, 2);
  tableLight.position.set(4.2, 3.0, 0.8);
  scene.add(tableLight);

  const fillLight = new THREE.PointLight(0xffe3b8, 14, 18, 2);
  fillLight.position.set(-3.5, 3.4, 4.5);
  scene.add(fillLight);

  const windowLight = new THREE.PointLight(0xd8f0ee, 10, 8, 2);
  windowLight.position.set(-room.width / 2 + 0.7, 2.4, 2.3);
  scene.add(windowLight);
}

export function createPubScene(
  canvas: HTMLCanvasElement,
  callbacks: PubSceneCallbacks = {},
): PubSceneHandle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9db9c9);

  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 160);
  camera.position.set(4, 14.5, 44);
  camera.lookAt(4, 11.5, 8);

  const layout = PUB_SCENE_LAYOUT;
  const gradient = createToonGradient();
  const woodTexture = createWoodTexture();
  woodTexture.repeat.set(2, 1);
  const floorTexture = createFloorTexture();
  floorTexture.repeat.set(4, 4);

  const materials = buildRoom(scene, layout, gradient, woodTexture, floorTexture);
  buildExterior(scene, layout, materials, gradient);
  buildLights(scene, layout);
  buildBar(scene, layout, materials, gradient);

  for (const table of layout.tables) {
    buildTable(scene, table, materials, gradient);
  }

  buildBarStools(scene, layout, materials);
  const tv = buildTv(scene, layout.tv, materials);

  buildPendant(scene, -2, -5.4, materials, gradient);
  buildPendant(scene, 0.2, -5.4, materials, gradient);
  buildPendant(scene, 2.2, -5.4, materials, gradient);
  buildPendant(scene, layout.tables[0].x, layout.tables[0].z, materials, gradient);
  buildPendant(scene, layout.tables[1].x, layout.tables[1].z, materials, gradient);

  buildInteriorDecor(scene, layout, materials, gradient);

  const rigs = PUB_CHARACTERS.map((character, index) =>
    buildCharacter(scene, character, index),
  );
  const sprites = rigs.map((rig) => rig.sprite);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const floorHit = new THREE.Vector3();
  const walkOptions: WalkOptions = {
    roomMargin: 0.55,
    radius: 0.35,
    tableClearance: 0.7,
  };

  const csabaCharacter = PUB_CHARACTERS.find((character) => character.id === 'csaba');
  const playerPosition: MutablePosition = {
    x: csabaCharacter?.position.x ?? CSABA_START_POSITION.x,
    z: csabaCharacter?.position.z ?? CSABA_START_POSITION.z,
  };
  const csabaRig = rigs.find((rig) => rig.id === 'csaba');
  const greeterPositions = PUB_CHARACTERS.map((character) => ({
    id: character.id,
    position: character.position,
  }));
  const proximityGreeter = createProximityGreeter();

  let autoRotate = true;
  let drunkenness = 0;
  let cameraMode: CameraMode = 'overview';
  let manualAzimuth = 0;
  let manualPolar = 0;
  let currentAzimuth = 0;
  let selectedId: CharacterId | null = null;
  let walkTarget: ScenePosition | null = null;
  let walkWaypoints: ScenePosition[] = [];
  let pendingDialogue: CharacterId | null = null;
  let currentArea: SceneArea =
    playerPosition.z > layout.exterior.panelHouse.frontZ ? 'street' : 'interior';
  let moveInput = { x: 0, y: 0 };
  let lastFrameTime: number | null = null;
  let walkPhase = 0;
  let isWalking = false;
  // Eases from 0 (standing) to 1 (collapsed on the floor) once Csaba has had
  // one drink too many. It is driven only by the drink-based drunkenness.
  let collapseProgress = 0;

  const cameraPosition = camera.position.clone();
  const lookTarget = new THREE.Vector3(4, 11.5, 8);
  const desiredCameraPosition = new THREE.Vector3();
  const desiredLookTarget = new THREE.Vector3();
  const collapsedLookTarget = new THREE.Vector3();

  const clamp = (value: number, min: number, max: number): number =>
    Math.max(min, Math.min(max, value));

  const aimRay = (clientX: number, clientY: number, rect: DOMRect): void => {
    const width = rect.width || 1;
    const height = rect.height || 1;
    pointer.x = ((clientX - rect.left) / width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  };

  const updateMovement = (dt: number, seconds: number): void => {
    if (dt <= 0) {
      return;
    }

    if (collapseProgress > 0.5) {
      // Csaba is on the floor: no walking until he sobers up.
      isWalking = false;
      walkTarget = null;
      walkWaypoints = [];
      moveInput = { x: 0, y: 0 };
      return;
    }

    // A little drink slows Csaba down and makes his steps wander.
    const speed = Math.max(0.9, 2.5 - drunkenness * 0.6);
    const inputMagnitude = Math.hypot(moveInput.x, moveInput.y);
    isWalking = false;

    if (inputMagnitude > 0.12) {
      const direction = cameraRelativeDirection(
        currentAzimuth,
        moveInput.x,
        moveInput.y,
      );
      const magnitude = Math.hypot(direction.x, direction.z) || 1;
      let dirX = direction.x / magnitude;
      let dirZ = direction.z / magnitude;

      if (drunkenness > 0) {
        const sway = Math.sin(seconds * 2.6) * 0.45 * drunkenness;
        const cos = Math.cos(sway);
        const sin = Math.sin(sway);
        const swayX = dirX * cos - dirZ * sin;
        const swayZ = dirX * sin + dirZ * cos;
        dirX = swayX;
        dirZ = swayZ;
      }

      const step = speed * dt;
      const next = stepTowards(
        layout,
        playerPosition,
        { x: playerPosition.x + dirX * step, z: playerPosition.z + dirZ * step },
        step,
        walkOptions,
      );
      const travelled = distanceBetween(next, playerPosition);
      playerPosition.x = next.x;
      playerPosition.z = next.z;
      isWalking = travelled > 1e-4;
      walkPhase += travelled * 6;
      return;
    }

    walkPhase = 0;

    if (!walkTarget) {
      return;
    }

    const step = speed * dt;
    const next = stepTowards(layout, playerPosition, walkTarget, step, walkOptions);
    const travelled = distanceBetween(next, playerPosition);
    playerPosition.x = next.x;
    playerPosition.z = next.z;
    isWalking = travelled > 1e-4;
    walkPhase += travelled * 6;

    if (distanceBetween(playerPosition, walkTarget) < 0.08) {
      playerPosition.x = walkTarget.x;
      playerPosition.z = walkTarget.z;
      isWalking = false;

      // Street ↔ interior trips are split into doorway waypoints. Consume the
      // next leg before declaring the destination reached.
      const nextWaypoint = walkWaypoints.shift();

      if (nextWaypoint) {
        walkTarget = nextWaypoint;
        return;
      }

      walkTarget = null;

      if (pendingDialogue) {
        const id = pendingDialogue;
        pendingDialogue = null;
        callbacks.onCharacterReached?.(id);
      }

      return;
    }

    if (travelled < 1e-4) {
      walkTarget = null;
      walkWaypoints = [];
      pendingDialogue = null;
      isWalking = false;
    }
  };

  const updateCamera = (seconds: number): void => {
    const swing = autoRotate ? Math.sin(seconds * 0.32) * 0.16 : 0;
    const targetAzimuth = manualAzimuth + swing;
    currentAzimuth += (targetAzimuth - currentAzimuth) * 0.08;
    const onStreet = currentArea === 'street';

    if (cameraMode === 'follow') {
      const followRadius = onStreet ? 5.2 : 4.2;
      const followX =
        playerPosition.x + Math.sin(currentAzimuth) * followRadius;
      let followZ = playerPosition.z + Math.cos(currentAzimuth) * followRadius;

      // Inside the pub the camera has to stay behind the facade, otherwise
      // the panel house wall would block the view.
      if (!onStreet) {
        followZ = Math.min(followZ, layout.exterior.panelHouse.frontZ - 0.7);
      }

      desiredCameraPosition.set(
        clamp(followX, -6.3, 6.3),
        2.4 + manualPolar * 2.6,
        followZ,
      );
      desiredLookTarget.set(playerPosition.x, 1.35, playerPosition.z);
    } else if (onStreet) {
      // From the street the overview frames the panel house, the pub front
      // and the outdoor seating.
      const radius = 35;
      desiredCameraPosition.set(
        4 + Math.sin(currentAzimuth) * radius,
        14.5 + manualPolar * 5.5,
        9 + Math.cos(currentAzimuth) * radius,
      );
      desiredLookTarget.set(4, 11.5, 8);
    } else {
      // Interior overview stays inside the room so the facade never hides it.
      const radius = 5.8;
      desiredCameraPosition.set(
        Math.sin(currentAzimuth) * radius,
        3.25 + manualPolar * 2.2,
        -1.4 + Math.cos(currentAzimuth) * radius,
      );
      desiredLookTarget.set(0, 2.15, -1.4);
    }

    const smoothing = cameraMode === 'follow' ? 0.16 : 0.1;
    cameraPosition.lerp(desiredCameraPosition, smoothing);
    lookTarget.lerp(desiredLookTarget, smoothing);
    camera.position.copy(cameraPosition);

    if (collapseProgress > 0) {
      // The room drops and rolls as Csaba keels over.
      camera.position.y -= collapseProgress * 1.75;
      camera.position.z += collapseProgress * 0.35;
    }

    if (drunkenness > 0) {
      // The buzz: a slow sinusoid on all three axes plus a hint of roll.
      camera.position.x += Math.sin(seconds * 2.1) * 0.34 * drunkenness;
      camera.position.y += Math.cos(seconds * 1.6) * 0.16 * drunkenness;
      camera.position.z += Math.cos(seconds * 1.3) * 0.24 * drunkenness;
    }

    collapsedLookTarget.copy(lookTarget);
    collapsedLookTarget.y -= collapseProgress * 1.25;
    camera.lookAt(collapsedLookTarget);

    if (drunkenness > 0) {
      camera.rotateZ(Math.sin(seconds * 1.8) * 0.03 * drunkenness);
    }

    if (collapseProgress > 0) {
      camera.rotateZ(collapseProgress * 0.24);
    }
  };

  const handle: PubSceneHandle = {
    scene,
    camera,
    renderer,
    resize(width: number, height: number): void {
      const safeWidth = Math.max(1, Math.floor(width));
      const safeHeight = Math.max(1, Math.floor(height));
      camera.aspect = safeWidth / safeHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(safeWidth, safeHeight, false);
    },
    frame(time: number): void {
      const seconds = time / 1000;
      const dt =
        lastFrameTime === null
          ? 0
          : Math.min(Math.max((time - lastFrameTime) / 1000, 0), 0.2);
      lastFrameTime = time;

      const collapseTarget =
        drunkenness >= COLLAPSE_THRESHOLD ? 1 : 0;
      collapseProgress += (collapseTarget - collapseProgress) * 0.12;

      updateMovement(dt, seconds);

      const area: SceneArea =
        playerPosition.z > layout.exterior.panelHouse.frontZ
          ? 'street'
          : 'interior';

      if (area !== currentArea) {
        currentArea = area;
        callbacks.onAreaChanged?.(area);
      }

      // Walking up to a character is the interaction: no separate selection
      // or "start conversation" step is needed. The detector only reports a
      // fresh entry, so the greeting is not re-opened every single frame.
      const greeted = proximityGreeter.update(greeterPositions, playerPosition);

      if (greeted) {
        // The proximity trigger already opened the conversation while
        // walking over; do not open it a second time when the walk target is
        // reached a moment later.
        if (pendingDialogue === greeted) {
          pendingDialogue = null;
        }

        callbacks.onCharacterGreeted?.(greeted);
      }

      updateCamera(seconds);
      tv.update(seconds);

      for (const rig of rigs) {
        const isPlayer = rig.id === 'csaba';
        const idleBob = Math.sin(seconds * 1.4 + rig.phase) * 0.012;
        const stepBob =
          isPlayer && isWalking ? Math.abs(Math.sin(walkPhase)) * 0.05 : 0;
        const collapseDrop = isPlayer ? collapseProgress * 0.72 : 0;
        const collapseTilt = isPlayer
          ? -collapseProgress * (Math.PI / 2.35)
          : 0;

        rig.sprite.position.y = rig.baseY + idleBob + stepBob - collapseDrop;
        rig.label.position.y = rig.labelBaseY + idleBob + stepBob - collapseDrop;
        rig.sprite.material.rotation = collapseTilt;
        rig.label.visible = !isPlayer || collapseProgress < 0.6;

        if (isPlayer) {
          rig.sprite.position.x = playerPosition.x;
          rig.sprite.position.z = playerPosition.z;
          rig.label.position.x = playerPosition.x;
          rig.label.position.z = playerPosition.z;
          rig.ring.position.x = playerPosition.x;
          rig.ring.position.z = playerPosition.z;
        }

        if (rig.ring.visible) {
          rig.ring.material.opacity = 0.58 + Math.sin(seconds * 3.2) * 0.2;
        }
      }

      renderer.render(scene, camera);
    },
    setSelected(id: CharacterId | null): void {
      selectedId = id;

      for (const rig of rigs) {
        rig.ring.visible = rig.id === selectedId;
      }
    },
    setAutoRotate(value: boolean): void {
      autoRotate = value;
    },
    setDrunkenness(value: number): void {
      drunkenness = clamp(value, 0, 1);
    },
    setCameraMode(mode: CameraMode): void {
      cameraMode = mode;
    },
    setMoveInput(x: number, y: number): void {
      const magnitude = Math.hypot(x, y);
      const scale = magnitude > 1 ? 1 / magnitude : 1;
      moveInput = { x: x * scale, y: y * scale };

      if (Math.hypot(moveInput.x, moveInput.y) > 0.12) {
        walkTarget = null;
        walkWaypoints = [];
        pendingDialogue = null;
      }
    },
    orbitBy(deltaX: number, deltaY: number): void {
      manualAzimuth = clamp(manualAzimuth + deltaX, -Math.PI, Math.PI);
      manualPolar = clamp(manualPolar + deltaY, -0.45, 0.75);
    },
    walkTo(point: ScenePosition): void {
      const path = [...planPath(layout, playerPosition, point, walkOptions)];

      walkWaypoints = path.slice(1);
      walkTarget = path[0] ?? null;
      pendingDialogue = null;
      moveInput = { x: 0, y: 0 };
    },
    walkToCharacter(id: CharacterId): void {
      const rig = rigs.find((candidate) => candidate.id === id);

      if (!rig || id === 'csaba') {
        walkTarget = null;
        walkWaypoints = [];
        return;
      }

      const characterPosition: ScenePosition = {
        x: rig.sprite.position.x,
        z: rig.sprite.position.z,
      };
      const approachPoint = approachPosition(
        layout,
        characterPosition,
        playerPosition,
        walkOptions,
      );
      const path = [...planPath(layout, playerPosition, approachPoint, walkOptions)];

      walkWaypoints = path.slice(1);
      walkTarget = path[0] ?? null;
      pendingDialogue = id;
      moveInput = { x: 0, y: 0 };
    },
    resetView(): void {
      manualAzimuth = 0;
      manualPolar = 0;
      currentAzimuth = 0;
      walkTarget = null;
      walkWaypoints = [];
      pendingDialogue = null;
      moveInput = { x: 0, y: 0 };
      cameraMode = 'overview';

      if (currentArea === 'street') {
        cameraPosition.set(4, 14.5, 44);
        lookTarget.set(4, 11.5, 8);
      } else {
        cameraPosition.set(0, 3.25, 4.4);
        lookTarget.set(0, 2.15, -1.4);
      }
    },
    pick(clientX: number, clientY: number, rect: DOMRect): CharacterId | null {
      aimRay(clientX, clientY, rect);

      const hits = raycaster.intersectObjects(sprites, false);

      for (const hit of hits) {
        const id = hit.object.userData['characterId'];

        if (typeof id === 'string') {
          return id as CharacterId;
        }
      }

      return null;
    },
    pickFloor(
      clientX: number,
      clientY: number,
      rect: DOMRect,
    ): ScenePosition | null {
      aimRay(clientX, clientY, rect);

      if (!raycaster.ray.intersectPlane(floorPlane, floorHit)) {
        return null;
      }

      return { x: floorHit.x, z: floorHit.z };
    },
    dispose(): void {
      disposeScene(scene, [woodTexture, floorTexture, gradient]);
      renderer.dispose();
    },
  };

  if (csabaRig) {
    csabaRig.sprite.position.x = playerPosition.x;
    csabaRig.sprite.position.z = playerPosition.z;
    csabaRig.label.position.x = playerPosition.x;
    csabaRig.label.position.z = playerPosition.z;
    csabaRig.ring.position.x = playerPosition.x;
    csabaRig.ring.position.z = playerPosition.z;
  }

  handle.setSelected(null);

  return handle;
}
