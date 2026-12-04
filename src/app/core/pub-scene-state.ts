import { computed, signal, type Signal } from '@angular/core';
import type {
  CameraMode,
  CharacterId,
  PubCharacter,
  SceneStatus,
} from './pub-scene.models';
import { PUB_CHARACTERS, getCharacterById } from './pub-scene.data';

export interface PubSceneState {
  readonly characters: Signal<readonly PubCharacter[]>;
  readonly selectedCharacter: Signal<PubCharacter | null>;
  readonly dialogueCharacter: Signal<PubCharacter | null>;
  readonly autoRotate: Signal<boolean>;
  readonly cameraMode: Signal<CameraMode>;
  readonly drunkenness: Signal<number>;
  readonly sceneStatus: Signal<SceneStatus>;
  readonly isLoading: Signal<boolean>;
  readonly isFallback: Signal<boolean>;
  selectCharacter(id: CharacterId | null): void;
  openDialogue(id: CharacterId): void;
  closeDialogue(): void;
  toggleAutoRotate(): void;
  setAutoRotate(value: boolean): void;
  toggleCameraMode(): void;
  setCameraMode(mode: CameraMode): void;
  setDrunkenness(value: number): void;
  beginLoading(): void;
  markReady(): void;
  markFallback(): void;
  reset(): void;
}

export function createPubSceneState(
  characters: readonly PubCharacter[] = PUB_CHARACTERS,
): PubSceneState {
  const characterList = signal<readonly PubCharacter[]>(characters);
  const selectedId = signal<CharacterId | null>(null);
  const dialogueId = signal<CharacterId | null>(null);
  const autoRotate = signal(true);
  const cameraMode = signal<CameraMode>('overview');
  const drunkenness = signal(0);
  const sceneStatus = signal<SceneStatus>('idle');

  const characterById = (id: CharacterId | null): PubCharacter | null => {
    if (id === null) {
      return null;
    }

    return getCharacterById(characters, id) ?? null;
  };

  const selectedCharacter = computed(() => characterById(selectedId()));
  const dialogueCharacter = computed(() => characterById(dialogueId()));

  const isLoading = computed(() => sceneStatus() === 'loading');
  const isFallback = computed(() => sceneStatus() === 'fallback');

  function selectCharacter(id: CharacterId | null): void {
    if (id !== null && !getCharacterById(characters, id)) {
      return;
    }

    selectedId.set(id);
  }

  function openDialogue(id: CharacterId): void {
    if (!getCharacterById(characters, id)) {
      return;
    }

    selectedId.set(id);
    dialogueId.set(id);
  }

  function closeDialogue(): void {
    dialogueId.set(null);
  }

  function toggleAutoRotate(): void {
    autoRotate.update((value) => !value);
  }

  function setAutoRotate(value: boolean): void {
    autoRotate.set(value);
  }

  function toggleCameraMode(): void {
    cameraMode.update((mode) => (mode === 'overview' ? 'follow' : 'overview'));
  }

  function setCameraMode(mode: CameraMode): void {
    cameraMode.set(mode);
  }

  function setDrunkenness(value: number): void {
    if (!Number.isFinite(value)) {
      return;
    }

    drunkenness.set(Math.min(1, Math.max(0, value)));
  }

  function beginLoading(): void {
    sceneStatus.set('loading');
  }

  function markReady(): void {
    sceneStatus.set('ready');
  }

  function markFallback(): void {
    sceneStatus.set('fallback');
  }

  function reset(): void {
    selectedId.set(null);
    dialogueId.set(null);
    autoRotate.set(true);
    cameraMode.set('overview');
    drunkenness.set(0);
    sceneStatus.set('idle');
  }

  return {
    characters: characterList.asReadonly(),
    selectedCharacter,
    dialogueCharacter,
    autoRotate: autoRotate.asReadonly(),
    cameraMode: cameraMode.asReadonly(),
    drunkenness: drunkenness.asReadonly(),
    sceneStatus: sceneStatus.asReadonly(),
    isLoading,
    isFallback,
    selectCharacter,
    openDialogue,
    closeDialogue,
    toggleAutoRotate,
    setAutoRotate,
    toggleCameraMode,
    setCameraMode,
    setDrunkenness,
    beginLoading,
    markReady,
    markFallback,
    reset,
  };
}
