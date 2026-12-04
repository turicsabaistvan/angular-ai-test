import { computed, signal, type Signal } from '@angular/core';
import type {
  CharacterId,
  PubCharacter,
  SceneStatus,
} from './pub-scene.models';
import { PUB_CHARACTERS, getCharacterById } from './pub-scene.data';

export interface PubSceneState {
  readonly characters: Signal<readonly PubCharacter[]>;
  readonly selectedCharacter: Signal<PubCharacter | null>;
  readonly autoRotate: Signal<boolean>;
  readonly sceneStatus: Signal<SceneStatus>;
  readonly isLoading: Signal<boolean>;
  readonly isFallback: Signal<boolean>;
  selectCharacter(id: CharacterId | null): void;
  toggleAutoRotate(): void;
  setAutoRotate(value: boolean): void;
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
  const autoRotate = signal(true);
  const sceneStatus = signal<SceneStatus>('idle');

  const selectedCharacter = computed(() => {
    const id = selectedId();

    if (id === null) {
      return null;
    }

    return getCharacterById(characters, id) ?? null;
  });

  const isLoading = computed(() => sceneStatus() === 'loading');
  const isFallback = computed(() => sceneStatus() === 'fallback');

  function selectCharacter(id: CharacterId | null): void {
    if (id !== null && !getCharacterById(characters, id)) {
      return;
    }

    selectedId.set(id);
  }

  function toggleAutoRotate(): void {
    autoRotate.update((value) => !value);
  }

  function setAutoRotate(value: boolean): void {
    autoRotate.set(value);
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
    autoRotate.set(true);
    sceneStatus.set('idle');
  }

  return {
    characters: characterList.asReadonly(),
    selectedCharacter,
    autoRotate: autoRotate.asReadonly(),
    sceneStatus: sceneStatus.asReadonly(),
    isLoading,
    isFallback,
    selectCharacter,
    toggleAutoRotate,
    setAutoRotate,
    beginLoading,
    markReady,
    markFallback,
    reset,
  };
}
