import { Injectable } from '@angular/core';
import type { CameraMode, CharacterId } from './pub-scene.models';
import { createPubSceneState, type PubSceneState } from './pub-scene-state';

@Injectable({ providedIn: 'root' })
export class PubSceneStore implements PubSceneState {
  private readonly state = createPubSceneState();

  readonly characters = this.state.characters;
  readonly selectedCharacter = this.state.selectedCharacter;
  readonly dialogueCharacter = this.state.dialogueCharacter;
  readonly autoRotate = this.state.autoRotate;
  readonly cameraMode = this.state.cameraMode;
  readonly drunkenness = this.state.drunkenness;
  readonly sceneStatus = this.state.sceneStatus;
  readonly isLoading = this.state.isLoading;
  readonly isFallback = this.state.isFallback;

  selectCharacter(id: CharacterId | null): void {
    this.state.selectCharacter(id);
  }

  openDialogue(id: CharacterId): void {
    this.state.openDialogue(id);
  }

  closeDialogue(): void {
    this.state.closeDialogue();
  }

  toggleAutoRotate(): void {
    this.state.toggleAutoRotate();
  }

  setAutoRotate(value: boolean): void {
    this.state.setAutoRotate(value);
  }

  toggleCameraMode(): void {
    this.state.toggleCameraMode();
  }

  setCameraMode(mode: CameraMode): void {
    this.state.setCameraMode(mode);
  }

  setDrunkenness(value: number): void {
    this.state.setDrunkenness(value);
  }

  beginLoading(): void {
    this.state.beginLoading();
  }

  markReady(): void {
    this.state.markReady();
  }

  markFallback(): void {
    this.state.markFallback();
  }

  reset(): void {
    this.state.reset();
  }
}
