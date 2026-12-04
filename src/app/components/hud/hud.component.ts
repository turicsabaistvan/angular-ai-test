import { Component, computed, inject } from '@angular/core';
import { GameStateService } from '../../services/game-state.service';

/**
 * Compact on-canvas status bar: consumed drinks, drunkenness level and the
 * blurred "drunk vision" overlay that sits on top of the Three.js canvas.
 * Everything is anchored to the top-left corner so the pub stays visible.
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
        <span class="hud-stat">
          <span class="hud-label">Italok</span>
          <span class="hud-value" data-testid="hud-drinks-count">
            {{ drinksCount() }} db
          </span>
        </span>

        <span class="hud-divider" aria-hidden="true"></span>

        <span class="hud-stat">
          <span class="hud-label">Költés</span>
          <span class="hud-value" data-testid="hud-spent">
            {{ spentTotal() }} Ft
          </span>
        </span>

        <span class="hud-divider" aria-hidden="true"></span>

        <span class="hud-stat">
          <span class="hud-label">Részegség</span>
          <span class="hud-value" data-testid="hud-drunkenness">
            {{ drunkennessPercent() }}%
          </span>
        </span>

        <span class="hud-state" data-testid="hud-drunkenness-label">
          {{ drunkennessLabel() }}
        </span>

        <span
          class="hud-meter"
          role="meter"
          aria-label="Részegségi szint"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="drunkennessPercent()"
        >
          <span class="hud-meter-fill" [style.width.%]="drunkennessPercent()"></span>
        </span>

        @if (drinkSummary().length > 0) {
          <ul class="hud-list" data-testid="hud-drinks-list">
            @for (entry of drinkSummary(); track entry.id) {
              <li>
                {{ entry.name }}
                <span class="hud-list-count">×{{ entry.count }}</span>
              </li>
            }
          </ul>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        pointer-events: none;
      }

      .hud-root {
        position: static;
        display: block;
      }

      /* The blur/tint overlay still covers the whole canvas, but the status
         panel itself is now a normal flow box so the parent can stack it above
         the title on narrow screens without overlap. */
      .hud-blur {
        position: fixed;
        inset: 0;
        pointer-events: none;
        transition:
          backdrop-filter 260ms ease,
          background-color 260ms ease;
      }

      /* Compact translucent status bar. */
      .hud-panel {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.3rem 0.55rem;
        width: max-content;
        max-width: 100%;
        padding: 0.4rem 0.7rem;
        border: 1px solid rgba(201, 161, 95, 0.42);
        border-radius: 999px;
        background: rgba(20, 17, 14, 0.72);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(8px);
      }

      .hud-stat {
        display: inline-flex;
        align-items: baseline;
        gap: 0.3rem;
        white-space: nowrap;
      }

      .hud-label {
        color: var(--muted);
        font-size: 0.58rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .hud-value {
        color: var(--gold-bright);
        font-family: var(--font-display);
        font-size: 0.88rem;
        font-variant-numeric: tabular-nums;
      }

      .hud-divider {
        width: 1px;
        height: 1.05rem;
        background: rgba(201, 161, 95, 0.3);
      }

      .hud-meter {
        display: block;
        flex: 1 1 3.5rem;
        min-width: 2.5rem;
        height: 4px;
        overflow: hidden;
        border-radius: 999px;
        background: rgba(246, 240, 229, 0.16);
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
        font-size: 0.8rem;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }

      /* Tiny chips, only shown once at least one drink was ordered. */
      .hud-list {
        display: flex;
        flex-basis: 100%;
        flex-wrap: wrap;
        gap: 0.2rem 0.45rem;
        color: var(--cream-soft);
        font-size: 0.62rem;
        line-height: 1.3;
      }

      .hud-list li {
        display: inline-flex;
        gap: 0.15rem;
        align-items: baseline;
      }

      .hud-list-count {
        color: var(--gold);
        font-variant-numeric: tabular-nums;
      }

      @media (max-width: 640px) {
        .hud-panel {
          width: 100%;
          max-width: 100%;
          padding: 0.35rem 0.55rem;
          border-radius: 14px;
          gap: 0.25rem 0.45rem;
          justify-content: center;
        }

        .hud-stat {
          gap: 0.25rem;
        }

        .hud-label {
          font-size: 0.53rem;
          letter-spacing: 0.05em;
        }

        .hud-value {
          font-size: 0.76rem;
        }

        .hud-state {
          font-size: 0.72rem;
        }

        /* Dividers waste precious horizontal room once the bar wraps. */
        .hud-divider {
          display: none;
        }

        .hud-meter {
          display: none;
        }

        .hud-list {
          justify-content: center;
          text-align: center;
          font-size: 0.58rem;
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
  protected readonly spentTotal = this.gameState.spentTotal;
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
