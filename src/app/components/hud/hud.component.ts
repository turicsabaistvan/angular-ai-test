import { Component, computed, inject } from '@angular/core';
import { GameStateService } from '../../services/game-state.service';

/**
 * On-canvas status panel: consumed drinks, drunkenness level and the blurred
 * "drunk vision" overlay that sits on top of the Three.js canvas.
 */
@Component({
  selector: 'app-hud',
  template: `
    <div class="hud-root">
      <div
        class="hud-blur"
        data-testid="hud-blur"
        aria-hidden="true"
        [attr.data-blur-px]="blurPx()"
        [style.backdrop-filter]="blurFilter()"
        [style.background]="blurTint()"
      ></div>

      <div class="hud-panel" data-testid="hud-panel">
        <div class="hud-row">
          <span class="hud-label">Elfogyasztott italok</span>
          <span class="hud-value" data-testid="hud-drinks-count">
            {{ drinksCount() }} db
          </span>
        </div>

        @if (drinkSummary().length > 0) {
          <ul class="hud-list" data-testid="hud-drinks-list">
            @for (entry of drinkSummary(); track entry.id) {
              <li>
                <span>{{ entry.name }}</span>
                <span class="hud-list-count">×{{ entry.count }}</span>
              </li>
            }
          </ul>
        }

        <div class="hud-row">
          <span class="hud-label">Részegség</span>
          <span class="hud-value" data-testid="hud-drunkenness">
            {{ drunkennessPercent() }}%
          </span>
        </div>

        <div
          class="hud-meter"
          role="meter"
          aria-label="Részegségi szint"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="drunkennessPercent()"
        >
          <span class="hud-meter-fill" [style.width.%]="drunkennessPercent()"></span>
        </div>

        <p class="hud-state" data-testid="hud-drunkenness-label">
          {{ drunkennessLabel() }}
        </p>

        <p class="hud-note" data-testid="hud-drunkenness-source">
          Csak a Katától rendelt italok növelik.
        </p>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        pointer-events: none;
      }

      .hud-root {
        position: absolute;
        inset: 0;
        display: block;
      }

      .hud-blur {
        position: absolute;
        inset: 0;
        pointer-events: none;
        transition:
          backdrop-filter 260ms ease,
          background-color 260ms ease;
      }

      .hud-panel {
        position: absolute;
        bottom: 9.7rem;
        left: 1rem;
        width: min(15rem, calc(100% - 2rem));
        padding: 0.75rem 0.85rem;
        border: 1px solid rgba(201, 161, 95, 0.42);
        border-radius: 14px;
        background:
          linear-gradient(180deg, rgba(201, 161, 95, 0.12), transparent 60%),
          rgba(20, 17, 14, 0.88);
        box-shadow: 0 12px 26px rgba(0, 0, 0, 0.38);
        backdrop-filter: blur(6px);
      }

      .hud-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 0.6rem;
      }

      .hud-label {
        color: var(--muted);
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.09em;
        text-transform: uppercase;
      }

      .hud-value {
        color: var(--gold-bright);
        font-family: var(--font-display);
        font-size: 1.05rem;
        font-variant-numeric: tabular-nums;
      }

      .hud-list {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem 0.6rem;
        margin: 0.45rem 0;
        color: var(--cream-soft);
        font-size: 0.72rem;
      }

      .hud-list li {
        display: inline-flex;
        gap: 0.2rem;
        align-items: baseline;
      }

      .hud-list-count {
        color: var(--gold);
        font-variant-numeric: tabular-nums;
      }

      .hud-meter {
        height: 6px;
        margin: 0.45rem 0 0.35rem;
        overflow: hidden;
        border-radius: 999px;
        background: rgba(246, 240, 229, 0.14);
      }

      .hud-meter-fill {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, #7fbf6c, var(--gold-bright) 55%, #e4643c);
        transition: width 220ms ease;
      }

      .hud-state {
        color: var(--gold-bright);
        font-family: var(--font-display);
        font-size: 0.98rem;
        letter-spacing: 0.02em;
      }

      .hud-note {
        margin-top: 0.15rem;
        color: var(--muted);
        font-size: 0.64rem;
        line-height: 1.4;
      }

      @media (max-width: 640px) {
        .hud-panel {
          bottom: 8.4rem;
          left: 0.7rem;
          width: min(11.5rem, calc(100% - 1.4rem));
          padding: 0.6rem 0.7rem;
        }

        .hud-value {
          font-size: 0.95rem;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .hud-blur,
        .hud-meter-fill {
          transition: none;
        }
      }
    `,
  ],
})
export class HudComponent {
  private readonly gameState = inject(GameStateService);

  protected readonly drinksCount = this.gameState.drinksCount;
  protected readonly drinkSummary = this.gameState.drinkSummary;
  protected readonly drunkennessPercent = this.gameState.drunkennessPercent;
  protected readonly drunkennessLabel = this.gameState.drunkennessLabel;
  protected readonly blurPx = this.gameState.blurPx;

  protected readonly blurFilter = computed(() => {
    const px = this.blurPx();

    return px > 0 ? `blur(${px}px)` : 'none';
  });

  protected readonly blurTint = computed(() => {
    const px = this.blurPx();

    if (px <= 0) {
      return 'transparent';
    }

    return `rgba(26, 14, 8, ${Math.min(0.34, px / 34).toFixed(3)})`;
  });
}
