import {
  afterNextRender,
  Component,
  DestroyRef,
  type ElementRef,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { characterNames } from '../../core/pub-scene.data';
import type { CharacterId } from '../../core/pub-scene.models';
import { PubSceneStore } from '../../core/pub-scene-store';
import type { PubSceneHandle } from './pub-scene.builder';

@Component({
  selector: 'app-pub-scene',
  template: `
    <section class="pub-section section" id="presszo" data-testid="pub-scene-section">
      <div class="container pub-heading">
        <div class="pub-heading-copy">
          <p class="eyebrow">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            Gránit presszó · Retek utca 14
          </p>
          <h2>Nézz be a Gránit presszóba</h2>
          <p class="section-intro">
            Saroképület földszinti presszója, Family Guy ihletésű rajzfilmes
            megjelenítéssel: fa lambériás falak, szemben a pult, jobbra két magas
            körasztal fa bárszékekkel — és persze az öt törzsvendég.
          </p>
        </div>

        <ul class="pub-badges" aria-label="A jelenet jellemzői">
          <li>Fa lambéria</li>
          <li>Szemben a pult</li>
          <li>2 magas körasztal</li>
          <li>5 szereplő</li>
        </ul>
      </div>

      <div class="container pub-layout">
        <div class="pub-stage" data-testid="pub-scene" [attr.data-scene-status]="sceneStatus()">
          <canvas
            #sceneCanvas
            class="pub-canvas"
            data-testid="pub-scene-canvas"
            role="img"
            [attr.aria-label]="'Gránit presszó 3D-s belső tere. Szereplők: ' + rosterNames"
          ></canvas>

          @if (sceneStatus() === 'loading' || sceneStatus() === 'idle') {
            <div class="pub-status" data-testid="pub-scene-loading" role="status">
              <span class="pub-status-dot" aria-hidden="true"></span>
              3D jelenet betöltése…
            </div>
          } @else if (sceneStatus() === 'fallback') {
            <div class="pub-status pub-status-warn" data-testid="pub-scene-fallback" role="status">
              A böngésző nem tudta elindítani a WebGL jelenetet. A helyszín és a
              szereplők leírása alább továbbra is elérhető.
            </div>
          }

          <div class="pub-controls">
            <button
              type="button"
              class="pub-control"
              data-testid="pub-toggle-rotation"
              [attr.aria-pressed]="autoRotate()"
              (click)="toggleAutoRotate()"
            >
              {{ autoRotate() ? 'Kamera megállítása' : 'Kamera forgatása' }}
            </button>
            <button
              type="button"
              class="pub-control pub-control-ghost"
              data-testid="pub-reset-view"
              (click)="resetView()"
            >
              Nézet visszaállítása
            </button>
          </div>
        </div>

        <aside class="pub-sidebar">
          <h3>Szereplők</h3>
          <p class="pub-sidebar-copy">
            Kattints egy névre vagy a jelenetben az alakjára a részletekhez.
          </p>

          <ul class="pub-roster" data-testid="pub-roster">
            @for (character of characters(); track character.id) {
              <li>
                <button
                  type="button"
                  class="pub-roster-item"
                  [class.is-active]="selectedCharacter()?.id === character.id"
                  [attr.data-testid]="'pub-character-' + character.id"
                  [attr.aria-pressed]="selectedCharacter()?.id === character.id"
                  (click)="selectCharacter(character.id)"
                >
                  <span
                    class="pub-roster-swatch"
                    [style.background]="character.palette.outer"
                    aria-hidden="true"
                  ></span>
                  <span class="pub-roster-text">
                    <span class="pub-roster-name">{{ character.name }}</span>
                    <span class="pub-roster-role">{{ character.role }}</span>
                  </span>
                </button>
              </li>
            }
          </ul>

          @if (selectedCharacter(); as character) {
            <div
              class="pub-detail"
              data-testid="pub-character-detail"
              role="status"
              aria-live="polite"
            >
              <h4>{{ character.name }} · {{ character.role }}</h4>
              <p>{{ character.description }}</p>
              <p class="pub-quote">„{{ character.quote }}”</p>
            </div>
          } @else {
            <p class="pub-hint" data-testid="pub-hint">
              Válassz egy szereplőt a listából, vagy kattints a jelenetben az
              alakjára.
            </p>
          }
        </aside>
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .pub-section {
        position: relative;
        background:
          radial-gradient(circle at 78% 8%, rgba(201, 161, 95, 0.14), transparent 30rem),
          radial-gradient(circle at 12% 82%, rgba(47, 107, 70, 0.16), transparent 26rem),
          var(--ink-deep);
        border-block: 1px solid rgba(201, 161, 95, 0.14);
      }

      .pub-heading {
        display: grid;
        grid-template-columns: minmax(0, 1.4fr) minmax(0, 0.6fr);
        align-items: end;
        gap: 2rem;
        margin-bottom: 2.2rem;
      }

      .pub-badges {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 0.5rem;
      }

      .pub-badges li {
        padding: 0.35rem 0.8rem;
        border: 1px solid rgba(201, 161, 95, 0.4);
        border-radius: 999px;
        background: rgba(201, 161, 95, 0.08);
        color: var(--gold-bright);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .pub-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 320px;
        align-items: stretch;
        gap: 1.2rem;
      }

      .pub-stage {
        position: relative;
        height: clamp(360px, 46vw, 620px);
        overflow: hidden;
        border: 1px solid rgba(201, 161, 95, 0.38);
        border-radius: calc(var(--radius) + 6px);
        background: #241812;
        box-shadow: var(--shadow);
        touch-action: none;
      }

      .pub-canvas {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        cursor: grab;
      }

      .pub-status {
        position: absolute;
        top: 1rem;
        left: 1rem;
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.5rem 0.9rem;
        border: 1px solid rgba(201, 161, 95, 0.4);
        border-radius: 999px;
        background: rgba(20, 17, 14, 0.86);
        color: var(--cream);
        font-size: 0.8rem;
      }

      .pub-status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--gold-bright);
        animation: pub-pulse 1.2s ease-in-out infinite;
      }

      .pub-status-warn {
        max-width: 22rem;
        border-color: rgba(255, 180, 162, 0.55);
        border-radius: var(--radius);
        color: var(--danger);
        line-height: 1.5;
      }

      .pub-controls {
        position: absolute;
        top: 1rem;
        right: 1rem;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0.5rem;
      }

      .pub-control {
        padding: 0.55rem 0.95rem;
        border: 1px solid var(--gold);
        border-radius: 999px;
        background: rgba(20, 17, 14, 0.82);
        color: var(--gold-bright);
        cursor: pointer;
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        backdrop-filter: blur(6px);
      }

      .pub-control:hover {
        background: var(--gold);
        color: var(--ink-deep);
      }

      .pub-sidebar {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
        padding: 1.4rem;
        border: 1px solid rgba(201, 161, 95, 0.22);
        border-radius: calc(var(--radius) + 6px);
        background:
          linear-gradient(180deg, rgba(201, 161, 95, 0.07), transparent 38%),
          var(--surface);
      }

      .pub-sidebar h3 {
        font-size: 1.45rem;
      }

      .pub-sidebar-copy {
        color: var(--muted);
        font-size: 0.82rem;
      }

      .pub-roster {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
      }

      .pub-roster-item {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        width: 100%;
        padding: 0.6rem 0.7rem;
        border: 1px solid rgba(201, 161, 95, 0.16);
        border-radius: 12px;
        background: rgba(13, 11, 9, 0.42);
        color: var(--cream);
        cursor: pointer;
        text-align: left;
        transition:
          border-color 150ms ease,
          background-color 150ms ease,
          transform 150ms ease;
      }

      .pub-roster-item:hover,
      .pub-roster-item.is-active {
        border-color: var(--gold);
        background: rgba(201, 161, 95, 0.12);
        transform: translateX(3px);
      }

      .pub-roster-swatch {
        flex: none;
        width: 26px;
        height: 26px;
        border: 2px solid var(--ink-deep);
        border-radius: 50%;
        box-shadow: 0 0 0 1px rgba(246, 240, 229, 0.4);
      }

      .pub-roster-text {
        display: flex;
        flex-direction: column;
        line-height: 1.3;
      }

      .pub-roster-name {
        font-family: var(--font-display);
        font-size: 1.02rem;
      }

      .pub-roster-role {
        color: var(--muted);
        font-size: 0.7rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }

      .pub-detail {
        padding: 0.95rem;
        border: 1px solid rgba(201, 161, 95, 0.32);
        border-radius: 12px;
        background: rgba(201, 161, 95, 0.08);
      }

      .pub-detail h4 {
        margin-bottom: 0.35rem;
        color: var(--gold-bright);
        font-size: 1.1rem;
      }

      .pub-detail p {
        color: var(--cream-soft);
        font-size: 0.82rem;
        line-height: 1.55;
      }

      .pub-quote {
        margin-top: 0.5rem;
        color: var(--gold) !important;
        font-style: italic;
      }

      .pub-hint {
        color: var(--muted);
        font-size: 0.8rem;
        line-height: 1.55;
      }

      @keyframes pub-pulse {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.45;
          transform: scale(0.82);
        }
      }

      @media (max-width: 980px) {
        .pub-layout,
        .pub-heading {
          grid-template-columns: minmax(0, 1fr);
        }

        .pub-badges {
          justify-content: flex-start;
        }
      }

      @media (max-width: 640px) {
        .pub-controls {
          top: 0.7rem;
          right: 0.7rem;
        }

        .pub-status {
          top: 0.7rem;
          left: 0.7rem;
          max-width: 55%;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .pub-status-dot {
          animation: none;
        }
      }
    `,
  ],
})
export class PubSceneComponent {
  private readonly store = inject(PubSceneStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef =
    viewChild.required<ElementRef<HTMLCanvasElement>>('sceneCanvas');

  protected readonly characters = this.store.characters;
  protected readonly selectedCharacter = this.store.selectedCharacter;
  protected readonly autoRotate = this.store.autoRotate;
  protected readonly sceneStatus = this.store.sceneStatus;
  protected readonly rosterNames = characterNames();

  private handle: PubSceneHandle | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private frameId = 0;
  private destroyed = false;
  private readonly pointer = { active: false, lastX: 0, moved: 0 };

  constructor() {
    afterNextRender(() => {
      void this.mountScene();
    });

    effect(() => {
      const selected = this.store.selectedCharacter();
      this.handle?.setSelected(selected?.id ?? null);
    });

    effect(() => {
      const rotating = this.store.autoRotate();
      this.handle?.setAutoRotate(rotating);
    });

    this.destroyRef.onDestroy(() => {
      this.teardown();
    });
  }

  protected selectCharacter(id: CharacterId): void {
    const isSelected = this.store.selectedCharacter()?.id === id;
    this.store.selectCharacter(isSelected ? null : id);
    this.handle?.setSelected(isSelected ? null : id);
  }

  protected toggleAutoRotate(): void {
    this.store.toggleAutoRotate();
  }

  protected resetView(): void {
    this.store.selectCharacter(null);
    this.store.setAutoRotate(true);
    this.handle?.setSelected(null);
    this.handle?.setAutoRotate(true);
    this.handle?.resetView();
  }

  private async mountScene(): Promise<void> {
    const canvas = this.canvasRef().nativeElement;

    if (this.destroyed) {
      return;
    }

    this.store.beginLoading();

    try {
      const { createPubScene } = await import('./pub-scene.builder');

      if (this.destroyed) {
        return;
      }

      const handle = createPubScene(canvas);
      this.handle = handle;
      handle.setAutoRotate(this.store.autoRotate());
      handle.setSelected(this.store.selectedCharacter()?.id ?? null);

      this.observeSize(canvas, handle);
      this.attachPointer(canvas, handle);

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduceMotion) {
        handle.frame(0);
      } else {
        const loop = (time: number): void => {
          handle.frame(time);
          this.frameId = window.requestAnimationFrame(loop);
        };
        this.frameId = window.requestAnimationFrame(loop);
      }

      this.store.markReady();
    } catch (error) {
      console.error('A Gránit presszó 3D jelenete nem indult el.', error);
      this.store.markFallback();
    }
  }

  private observeSize(canvas: HTMLCanvasElement, handle: PubSceneHandle): void {
    const host = canvas.parentElement;

    if (!host) {
      return;
    }

    let lastWidth = 0;
    let lastHeight = 0;

    const applySize = (): void => {
      const rect = host.getBoundingClientRect();
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);

      if (width > 0 && height > 0 && (width !== lastWidth || height !== lastHeight)) {
        lastWidth = width;
        lastHeight = height;
        handle.resize(width, height);
      }
    };

    applySize();
    this.resizeObserver = new ResizeObserver(applySize);
    this.resizeObserver.observe(host);
  }

  private attachPointer(canvas: HTMLCanvasElement, handle: PubSceneHandle): void {
    this.canvas = canvas;

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);
    canvas.addEventListener('pointerleave', this.onPointerCancel);

    this.pointerHandle = handle;
  }

  private pointerHandle: PubSceneHandle | null = null;

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.pointer.active = true;
    this.pointer.lastX = event.clientX;
    this.pointer.moved = 0;
    this.canvas?.setPointerCapture?.(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.pointer.active) {
      return;
    }

    const delta = event.clientX - this.pointer.lastX;
    this.pointer.lastX = event.clientX;
    this.pointer.moved += Math.abs(delta);
    this.pointerHandle?.orbitBy(delta * 0.004);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.pointer.active) {
      return;
    }

    this.pointer.active = false;
    this.canvas?.releasePointerCapture?.(event.pointerId);

    if (this.pointer.moved < 6 && this.pointerHandle && this.canvas) {
      const id = this.pointerHandle.pick(
        event.clientX,
        event.clientY,
        this.canvas.getBoundingClientRect(),
      );

      if (id) {
        this.store.selectCharacter(id);
        this.pointerHandle.setSelected(id);
      }
    }
  };

  private readonly onPointerCancel = (): void => {
    this.pointer.active = false;
  };

  private teardown(): void {
    this.destroyed = true;

    if (this.frameId) {
      window.cancelAnimationFrame(this.frameId);
      this.frameId = 0;
    }

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.onPointerDown);
      this.canvas.removeEventListener('pointermove', this.onPointerMove);
      this.canvas.removeEventListener('pointerup', this.onPointerUp);
      this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
      this.canvas.removeEventListener('pointerleave', this.onPointerCancel);
      this.canvas = null;
    }

    this.pointerHandle = null;
    this.handle?.dispose();
    this.handle = null;
  }
}
