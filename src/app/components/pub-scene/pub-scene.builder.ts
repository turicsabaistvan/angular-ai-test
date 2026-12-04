import * as THREE from 'three';
import type {
  CameraMode,
  CharacterId,
  PubCharacter,
  PubSceneLayout,
  PubTvSpec,
  RoundTableSpec,
  ScenePosition,
} from '../../core/pub-scene.models';
import { PUB_CHARACTERS, PUB_SCENE_LAYOUT } from '../../core/pub-scene.data';
import { COLLAPSE_THRESHOLD } from '../../core/game-state';
import {
  approachPosition,
  cameraRelativeDirection,
  distanceBetween,
  resolveWalkTarget,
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
  scene.background = new THREE.Color(0x241812);

  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 80);
  camera.position.set(0, 3.4, 13.5);
  camera.lookAt(0, 2.15, -1.4);

  const layout = PUB_SCENE_LAYOUT;
  const gradient = createToonGradient();
  const woodTexture = createWoodTexture();
  woodTexture.repeat.set(2, 1);
  const floorTexture = createFloorTexture();
  floorTexture.repeat.set(4, 4);

  const materials = buildRoom(scene, layout, gradient, woodTexture, floorTexture);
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
    x: csabaCharacter?.position.x ?? 0,
    z: csabaCharacter?.position.z ?? 0,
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
  let pendingDialogue: CharacterId | null = null;
  let moveInput = { x: 0, y: 0 };
  let lastFrameTime: number | null = null;
  let walkPhase = 0;
  let isWalking = false;
  // Eases from 0 (standing) to 1 (collapsed on the floor) once Csaba has had
  // one drink too many. It is driven only by the drink-based drunkenness.
  let collapseProgress = 0;

  const cameraPosition = camera.position.clone();
  const lookTarget = new THREE.Vector3(0, 2.15, -1.4);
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
      walkTarget = null;
      isWalking = false;

      if (pendingDialogue) {
        const id = pendingDialogue;
        pendingDialogue = null;
        callbacks.onCharacterReached?.(id);
      }

      return;
    }

    if (travelled < 1e-4) {
      walkTarget = null;
      pendingDialogue = null;
      isWalking = false;
    }
  };

  const updateCamera = (seconds: number): void => {
    const swing = autoRotate ? Math.sin(seconds * 0.32) * 0.16 : 0;
    const targetAzimuth = manualAzimuth + swing;
    currentAzimuth += (targetAzimuth - currentAzimuth) * 0.08;

    if (cameraMode === 'follow') {
      const followRadius = 4.8;
      desiredCameraPosition.set(
        playerPosition.x + Math.sin(currentAzimuth) * followRadius,
        2.4 + manualPolar * 2.6,
        playerPosition.z + Math.cos(currentAzimuth) * followRadius,
      );
      desiredLookTarget.set(playerPosition.x, 1.35, playerPosition.z);
    } else {
      const radius = 13.5;
      desiredCameraPosition.set(
        Math.sin(currentAzimuth) * radius,
        3.4 + manualPolar * 5.5,
        Math.cos(currentAzimuth) * radius,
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
          : Math.min(Math.max((time - lastFrameTime) / 1000, 0), 0.05);
      lastFrameTime = time;

      const collapseTarget =
        drunkenness >= COLLAPSE_THRESHOLD ? 1 : 0;
      collapseProgress += (collapseTarget - collapseProgress) * 0.12;

      updateMovement(dt, seconds);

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
        pendingDialogue = null;
      }
    },
    orbitBy(deltaX: number, deltaY: number): void {
      manualAzimuth = clamp(manualAzimuth + deltaX, -Math.PI, Math.PI);
      manualPolar = clamp(manualPolar + deltaY, -0.45, 0.75);
    },
    walkTo(point: ScenePosition): void {
      walkTarget = resolveWalkTarget(layout, point, walkOptions);
      pendingDialogue = null;
      moveInput = { x: 0, y: 0 };
    },
    walkToCharacter(id: CharacterId): void {
      const rig = rigs.find((candidate) => candidate.id === id);

      if (!rig || id === 'csaba') {
        walkTarget = null;
        return;
      }

      const characterPosition: ScenePosition = {
        x: rig.sprite.position.x,
        z: rig.sprite.position.z,
      };

      walkTarget = approachPosition(
        layout,
        characterPosition,
        playerPosition,
        walkOptions,
      );
      pendingDialogue = id;
      moveInput = { x: 0, y: 0 };
    },
    resetView(): void {
      manualAzimuth = 0;
      manualPolar = 0;
      currentAzimuth = 0;
      walkTarget = null;
      pendingDialogue = null;
      moveInput = { x: 0, y: 0 };
      cameraMode = 'overview';
      cameraPosition.set(0, 3.4, 13.5);
      lookTarget.set(0, 2.15, -1.4);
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
