import { Injectable } from '@angular/core';
import type { CharacterId } from './pub-scene.models';
import { createPubSceneState, type PubSceneState } from './pub-scene-state';

@Injectable({ providedIn: 'root' })
export class PubSceneStore implements PubSceneState {
  private readonly state = createPubSceneState();

  readonly characters = this.state.characters;
  readonly selectedCharacter = this.state.selectedCharacter;
  readonly autoRotate = this.state.autoRotate;
  readonly sceneStatus = this.state.sceneStatus;
  readonly isLoading = this.state.isLoading;
  readonly isFallback = this.state.isFallback;

  selectCharacter(id: CharacterId | null): void {
    this.state.selectCharacter(id);
  }

  toggleAutoRotate(): void {
    this.state.toggleAutoRotate();
  }

  setAutoRotate(value: boolean): void {
    this.state.setAutoRotate(value);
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
