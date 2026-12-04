import { describe, expect, it } from 'vitest';
import type { CharacterId } from '../../src/app/core/pub-scene.models';
import { createPubSceneState } from '../../src/app/core/pub-scene-state';

describe('createPubSceneState', () => {
  it('starts idle with no selected character and camera rotation on', () => {
    const state = createPubSceneState();

    expect(state.characters()).toHaveLength(5);
    expect(state.selectedCharacter()).toBeNull();
    expect(state.autoRotate()).toBe(true);
    expect(state.sceneStatus()).toBe('idle');
    expect(state.isLoading()).toBe(false);
    expect(state.isFallback()).toBe(false);
  });

  it('selects a character by id and exposes the full character spec', () => {
    const state = createPubSceneState();

    state.selectCharacter('kata');

    expect(state.selectedCharacter()?.name).toBe('Kata');
    expect(state.selectedCharacter()?.role).toBe('csapos');
  });

  it('ignores unknown character ids and clears the selection', () => {
    const state = createPubSceneState();

    state.selectCharacter('kata');
    state.selectCharacter('unknown-id' as CharacterId);

    expect(state.selectedCharacter()?.id).toBe('kata');

    state.selectCharacter(null);

    expect(state.selectedCharacter()).toBeNull();
  });

  it('toggles the automatic camera rotation', () => {
    const state = createPubSceneState();

    state.toggleAutoRotate();
    expect(state.autoRotate()).toBe(false);

    state.toggleAutoRotate();
    expect(state.autoRotate()).toBe(true);

    state.setAutoRotate(false);
    expect(state.autoRotate()).toBe(false);
  });

  it('tracks the scene lifecycle', () => {
    const state = createPubSceneState();

    state.beginLoading();
    expect(state.isLoading()).toBe(true);

    state.markReady();
    expect(state.sceneStatus()).toBe('ready');
    expect(state.isLoading()).toBe(false);

    state.markFallback();
    expect(state.isFallback()).toBe(true);
  });

  it('reset restores the initial state', () => {
    const state = createPubSceneState();

    state.selectCharacter('robi');
    state.toggleAutoRotate();
    state.markReady();
    state.reset();

    expect(state.selectedCharacter()).toBeNull();
    expect(state.autoRotate()).toBe(true);
    expect(state.sceneStatus()).toBe('idle');
  });
});
