import { describe, expect, it } from 'vitest';
import type { CharacterId } from '../../src/app/core/pub-scene.models';
import { createPubSceneState } from '../../src/app/core/pub-scene-state';

describe('createPubSceneState', () => {
  it('starts idle with no selected character and camera rotation on', () => {
    const state = createPubSceneState();

    expect(state.characters()).toHaveLength(5);
    expect(state.selectedCharacter()).toBeNull();
    expect(state.autoRotate()).toBe(true);
    expect(state.cameraMode()).toBe('overview');
    expect(state.drunkenness()).toBe(0);
    expect(state.dialogueCharacter()).toBeNull();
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

  it('toggles between the overview and follow cameras', () => {
    const state = createPubSceneState();

    state.toggleCameraMode();
    expect(state.cameraMode()).toBe('follow');

    state.toggleCameraMode();
    expect(state.cameraMode()).toBe('overview');

    state.setCameraMode('follow');
    expect(state.cameraMode()).toBe('follow');
  });

  it('clamps the drunkenness level to the 0–1 range', () => {
    const state = createPubSceneState();

    state.setDrunkenness(0.45);
    expect(state.drunkenness()).toBe(0.45);

    state.setDrunkenness(-2);
    expect(state.drunkenness()).toBe(0);

    state.setDrunkenness(8);
    expect(state.drunkenness()).toBe(1);

    state.setDrunkenness(Number.NaN);
    expect(state.drunkenness()).toBe(1);
  });

  it('opens a dialogue and selects the speaker', () => {
    const state = createPubSceneState();

    state.openDialogue('denes');

    expect(state.dialogueCharacter()?.name).toBe('Dénes');
    expect(state.selectedCharacter()?.id).toBe('denes');

    state.closeDialogue();

    expect(state.dialogueCharacter()).toBeNull();
    expect(state.selectedCharacter()?.id).toBe('denes');
  });

  it('ignores dialogue requests for unknown characters', () => {
    const state = createPubSceneState();

    state.openDialogue('unknown-id' as CharacterId);

    expect(state.dialogueCharacter()).toBeNull();
    expect(state.selectedCharacter()).toBeNull();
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
    state.openDialogue('robi');
    state.toggleAutoRotate();
    state.toggleCameraMode();
    state.setDrunkenness(0.8);
    state.markReady();
    state.reset();

    expect(state.selectedCharacter()).toBeNull();
    expect(state.dialogueCharacter()).toBeNull();
    expect(state.autoRotate()).toBe(true);
    expect(state.cameraMode()).toBe('overview');
    expect(state.drunkenness()).toBe(0);
    expect(state.sceneStatus()).toBe('idle');
  });
});
