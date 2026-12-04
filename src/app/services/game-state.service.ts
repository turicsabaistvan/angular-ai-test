import { Injectable } from '@angular/core';
import {
  createGameState,
  type Drink,
  type DrinkId,
  type GameState,
} from '../core/game-state';

/**
 * In-memory game state for the Gránit presszó. No persistence is involved:
 * drinks ordered from Kata and the resulting drunkenness live for the
 * lifetime of the page.
 */
@Injectable({ providedIn: 'root' })
export class GameStateService implements GameState {
  private readonly state = createGameState();

  readonly consumedDrinks = this.state.consumedDrinks;
  readonly drinksCount = this.state.drinksCount;
  readonly drunkenness = this.state.drunkenness;
  readonly drunkennessPercent = this.state.drunkennessPercent;
  readonly drunkennessLabel = this.state.drunkennessLabel;
  readonly blurPx = this.state.blurPx;
  readonly isBlurred = this.state.isBlurred;
  readonly isCollapsed = this.state.isCollapsed;
  readonly kataReaction = this.state.kataReaction;
  readonly lastDrinkId = this.state.lastDrinkId;
  readonly drinkSummary = this.state.drinkSummary;
  readonly spentTotal = this.state.spentTotal;
  readonly soberingProgress = this.state.soberingProgress;

  orderDrink(id: DrinkId): Drink | null {
    return this.state.orderDrink(id);
  }

  passTime(seconds: number): void {
    this.state.passTime(seconds);
  }

  clearReaction(): void {
    this.state.clearReaction();
  }

  reset(): void {
    this.state.reset();
  }
}
