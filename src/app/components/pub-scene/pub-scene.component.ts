import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DRINK_MENU, type DrinkId } from '../../core/game-state';
import {
  PUB_EXTERIOR,
  PUB_SCENE_LAYOUT,
  characterNames,
} from '../../core/pub-scene.data';
import type { CharacterId } from '../../core/pub-scene.models';
import { PubSceneStore } from '../../core/pub-scene-store';
import {
  isDialogueRegularId,
  type DialogueRegularId,
} from '../../data/dialogues.data';
import { createDialogueState } from '../../services/dialogue.service';
import { GameStateService } from '../../services/game-state.service';
import { DialogueBoxComponent } from '../dialogue-box/dialogue-box.component';
import { HudComponent } from '../hud/hud.component';
import type { PubSceneHandle } from './pub-scene.builder';

@Component({
  selector: 'app-pub-scene',
  imports: [HudComponent, DialogueBoxComponent],
  template: `
    <section
      class="pub-section"
      id="presszo"
      data-testid="pub-scene-section"
      aria-labelledby="pub-scene-title"
    >
      <div
        class="pub-stage"
        data-testid="pub-scene"
        [class.has-dialogue]="dialogueCharacter() !== null"
        [class.roster-open]="rosterOpen()"
        [attr.data-scene-status]="sceneStatus()"
        [attr.data-bar-stools]="barStoolCount"
        [attr.data-tv-angle]="tvAngleDegrees"
        [attr.data-panel-house-floors]="panelHouseFloors"
        [attr.data-outdoor-tables]="outdoorTableCount"
        [attr.data-outdoor-chairs]="outdoorChairCount"
        [attr.data-outdoor-trees]="treeCount"
        [attr.data-bus-stop]="busStopSign"
        [attr.data-pub-sign]="pubSignText"
        [attr.data-csaba-area]="isOutside() ? 'street' : 'interior'"
        [attr.data-sobering-progress]="soberingProgress()"
      >
          <canvas
            #sceneCanvas
            class="pub-canvas"
            data-testid="pub-scene-canvas"
            role="img"
            [style.filter]="canvasBlurFilter()"
            [attr.aria-label]="'Gránit presszó 3D-s jelenete kívül és belül. Szereplők: ' + rosterNames"
          ></canvas>

          <div class="pub-top">
            <app-hud />

            <div class="pub-title">
              <p class="eyebrow">
                <span class="eyebrow-dot" aria-hidden="true"></span>
                Gránit presszó · tudás centrum · Retek utca 14
              </p>
              <h2 id="pub-scene-title">Nézz be a Gránit presszóba</h2>
              <p class="pub-location" data-testid="pub-location">
                {{ isOutside() ? 'Kint vagy: 10 emeletes panelház, buszmegálló' : 'Bent vagy: Gránit presszó' }}
              </p>
            </div>
          </div>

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
              data-testid="pub-toggle-camera"
              [attr.aria-pressed]="cameraMode() === 'follow'"
              (click)="toggleCameraMode()"
            >
              {{ cameraMode() === 'follow' ? 'Áttekintő kamera' : 'Csaba követése' }}
            </button>
            <button
              type="button"
              class="pub-control"
              data-testid="pub-toggle-rotation"
              [attr.aria-pressed]="autoRotate()"
              (click)="toggleAutoRotate()"
            >
              {{ autoRotate() ? 'Kamera megállítása' : 'Kamera forgatása' }}
            </button>
            @if (isOutside()) {
              <button
                type="button"
                class="pub-control pub-control-door"
                data-testid="pub-enter-pub"
                (click)="walkToPubDoor()"
              >
                Belépés a kocsmába
              </button>
            } @else {
              <button
                type="button"
                class="pub-control pub-control-door"
                data-testid="pub-leave-pub"
                (click)="walkToStreet()"
              >
                Kilépés az utcára
              </button>
            }
            <button
              type="button"
              class="pub-control pub-control-ghost"
              data-testid="pub-reset-view"
              (click)="resetView()"
            >
              Nézet visszaállítása
            </button>
            <button
              type="button"
              class="pub-control pub-control-roster"
              data-testid="pub-roster-toggle"
              aria-controls="pub-roster-panel"
              [attr.aria-expanded]="rosterOpen()"
              (click)="toggleRoster()"
            >
              {{ rosterOpen() ? 'Szereplők elrejtése' : 'Szereplők' }}
            </button>
          </div>

          <div class="pub-hud">
            <div
              class="pub-joystick"
              data-testid="pub-joystick"
              role="group"
              aria-label="Virtuális joystick Csaba mozgatásához"
              (pointerdown)="onJoystickDown($event)"
              (pointermove)="onJoystickMove($event)"
              (pointerup)="onJoystickUp($event)"
              (pointercancel)="onJoystickUp($event)"
              (lostpointercapture)="onJoystickUp($event)"
            >
              <span class="pub-joystick-ring" aria-hidden="true"></span>
              <span
                class="pub-joystick-knob"
                [style.transform]="joystickKnobTransform()"
                aria-hidden="true"
              ></span>
            </div>
          </div>

          @if (isCollapsed()) {
            <div
              class="pub-collapse"
              data-testid="pub-collapse"
              role="alert"
              aria-labelledby="pub-collapse-title"
              aria-describedby="pub-collapse-copy"
            >
              <p class="pub-collapse-title" id="pub-collapse-title">
                Csaba összeesett!
              </p>
              <p class="pub-collapse-copy" id="pub-collapse-copy">
                A Katától rendelt italok végül kifektették a padlóra. Ideje
                kijózanodni és újrakezdeni.
              </p>
              <button
                type="button"
                class="pub-collapse-button"
                data-testid="pub-sober-up"
                (click)="soberUp()"
              >
                Kijózanodás / Újrakezdés
              </button>
            </div>
          }

          @if (dialogueCharacter(); as character) {
            @if (guestDialogueId(); as guestId) {
              <app-dialogue-box
                [characterId]="guestId"
                (closed)="closeDialogue()"
              />
            } @else {
              <div
                class="pub-dialogue"
                data-testid="pub-dialogue"
                role="dialog"
                aria-label="Párbeszéd"
                aria-live="polite"
              >
                <div class="pub-dialogue-head">
                  <span class="pub-dialogue-name">{{ character.name }}</span>
                  <button
                    type="button"
                    class="pub-dialogue-close"
                    data-testid="pub-dialogue-close"
                    aria-label="Párbeszéd bezárása"
                    (click)="closeDialogue()"
                  >
                    ×
                  </button>
                </div>

                @if (isKataDialogue()) {
                  <div
                    class="kata-chat"
                    data-testid="kata-dialogue"
                    [attr.data-dialogue-node]="kataNodeId()"
                  >
                    @if (!kataHasReacted()) {
                      <div class="kata-chat-lines" data-testid="kata-dialogue-lines">
                        @for (line of kataLines(); track $index) {
                          <p
                            class="pub-dialogue-quote kata-chat-line"
                            [attr.data-testid]="$index === 0 ? 'pub-kata-question' : null"
                          >
                            „{{ line }}”
                          </p>
                        }
                      </div>

                      @if (kataHasMoreLines()) {
                        <button
                          type="button"
                          class="kata-chat-next-line"
                          data-testid="kata-dialogue-next-line"
                          (click)="revealNextKataLine()"
                        >
                          Tovább…
                        </button>
                      }

                      <div
                        class="kata-chat-choices"
                        role="group"
                        aria-label="Csaba válaszai Katának"
                        data-testid="kata-dialogue-choices"
                      >
                        @for (choice of kataChoices(); track choice.id) {
                          <button
                            type="button"
                            class="kata-chat-choice"
                            [attr.data-testid]="'kata-dialogue-choice-' + choice.id"
                            (click)="chooseKata(choice.id)"
                          >
                            {{ choice.text }}
                          </button>
                        }
                      </div>
                    } @else {
                      <p
                        class="pub-dialogue-quote kata-chat-reaction"
                        data-testid="kata-dialogue-reaction"
                        aria-live="polite"
                      >
                        „{{ kataChatReaction() }}”
                      </p>

                      <div class="kata-chat-actions">
                        @if (kataCanAdvance()) {
                          <button
                            type="button"
                            class="kata-chat-continue"
                            data-testid="kata-dialogue-continue"
                            (click)="advanceKata()"
                          >
                            Tovább a beszélgetésben
                          </button>
                        }
                        <button
                          type="button"
                          class="kata-chat-restart"
                          data-testid="kata-dialogue-restart"
                          (click)="restartKata()"
                        >
                          Másik téma
                        </button>
                      </div>
                    }
                  </div>

                  <div
                    class="pub-drink-menu"
                    data-testid="pub-drink-menu"
                    role="group"
                    aria-label="Kocsmai itallap – válassz italt"
                  >
                    <div class="pub-drink-menu-head">
                      <span class="pub-drink-menu-title">Itallap</span>
                      <span class="pub-drink-menu-spent" data-testid="pub-drink-spent">
                        Eddig költve: {{ spentTotal() }} Ft
                      </span>
                    </div>

                    <div
                      class="pub-drink-options"
                      data-testid="pub-drink-options"
                    >
                      @for (drink of drinks; track drink.id) {
                        <button
                          type="button"
                          class="pub-drink-option"
                          [attr.data-testid]="'pub-drink-' + drink.id"
                          [attr.aria-label]="drink.name + ', ' + drink.price + ' forint'"
                          (click)="orderDrink(drink.id)"
                        >
                          <span class="pub-drink-line">
                            <span class="pub-drink-name">{{ drink.name }}</span>
                            <span class="pub-drink-dots" aria-hidden="true"></span>
                            <span
                              class="pub-drink-price"
                              [attr.data-testid]="'pub-drink-price-' + drink.id"
                            >
                              {{ drink.price }} Ft
                            </span>
                          </span>
                          <span class="pub-drink-description">{{ drink.description }}</span>
                        </button>
                      }
                      <button
                        type="button"
                        class="pub-drink-option pub-drink-cancel"
                        data-testid="pub-drink-cancel"
                        (click)="cancelDrinkOrder()"
                      >
                        <span class="pub-drink-line">
                          <span class="pub-drink-name">Mégsem</span>
                        </span>
                        <span class="pub-drink-description">Most inkább nem kérek</span>
                      </button>
                    </div>
                  </div>

                  @if (kataReaction(); as reaction) {
                    <p
                      class="pub-dialogue-quote pub-kata-reaction"
                      data-testid="pub-kata-reaction"
                      aria-live="polite"
                    >
                      „{{ reaction }}”
                    </p>
                  }
                } @else {
                  <p class="pub-dialogue-quote">„{{ character.quote }}”</p>
                  <p class="pub-dialogue-role">{{ character.role }}</p>
                }
              </div>
            }
          }

          @if (rosterOpen()) {
            <aside
              id="pub-roster-panel"
              class="pub-sidebar"
              data-testid="pub-roster-panel"
              aria-labelledby="pub-roster-title"
            >
              <div class="pub-sidebar-head">
                <h3 id="pub-roster-title">Szereplők</h3>
                <button
                  type="button"
                  class="pub-sidebar-close"
                  data-testid="pub-roster-close"
                  aria-label="Szereplők panel bezárása"
                  (click)="closeRoster()"
                >
                  ×
                </button>
              </div>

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
                        <span class="pub-roster-role">
                          {{ character.role }} · {{ character.personality }}
                        </span>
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

                  @if (character.id === 'kata') {
                    <button
                      type="button"
                      class="pub-order-button"
                      data-testid="pub-order-from-kata"
                      (click)="startKataOrder()"
                    >
                      Ital rendelése Katától
                    </button>
                  } @else if (isGuestCharacter(character.id)) {
                    <button
                      type="button"
                      class="pub-order-button"
                      [attr.data-testid]="'pub-talk-to-' + character.id"
                      (click)="startGuestDialogue(character.id)"
                    >
                      Beszélgetés indítása
                    </button>
                  }
                </div>
              }
            </aside>
          }
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .pub-section {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background:
          radial-gradient(circle at 78% 8%, rgba(201, 161, 95, 0.14), transparent 30rem),
          radial-gradient(circle at 12% 82%, rgba(47, 107, 70, 0.16), transparent 26rem),
          var(--ink-deep);
      }

      /* The pub is the whole experience: the 3D stage fills the viewport and
         every control is a compact overlay that leaves the scene visible. */
      .pub-stage {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: #241812;
        touch-action: none;
      }

      /* Top overlay: the HUD and the title. Narrow screens turn this into a
         normal column so the HUD can wrap freely and the title always sits
         below it instead of being clipped by the controls. */
      .pub-top {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        z-index: 4;
        pointer-events: none;
      }

      .pub-top app-hud {
        position: absolute;
        top: 0.8rem;
        left: 0.8rem;
        width: max-content;
        /* Keep the status bar on the left half so it can never reach the
           centered title, while still allowing its contents to wrap. The
           title's eyebrow is fairly wide, hence the generous 14.5rem reserve. */
        max-width: min(34rem, calc(50% - 14.5rem));
      }

      .pub-title {
        position: absolute;
        top: 0.8rem;
        left: 50%;
        z-index: 2;
        display: flex;
        min-width: 0;
        max-width: calc(100% - 20rem);
        flex-direction: column;
        align-items: center;
        gap: 0.1rem;
        padding: 0.35rem 0.9rem;
        border: 1px solid rgba(201, 161, 95, 0.35);
        border-radius: 999px;
        background: rgba(20, 17, 14, 0.66);
        text-align: center;
        transform: translateX(-50%);
        pointer-events: none;
        backdrop-filter: blur(8px);
      }

      .pub-title .eyebrow {
        max-width: 100%;
        margin: 0;
        overflow: hidden;
        font-size: 0.6rem;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .pub-title h2 {
        max-width: 100%;
        overflow: hidden;
        font-size: clamp(0.95rem, 1.8vw, 1.25rem);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .pub-location {
        max-width: 100%;
        overflow: hidden;
        color: var(--muted);
        font-size: 0.58rem;
        letter-spacing: 0.03em;
        text-overflow: ellipsis;
        white-space: nowrap;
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
        top: 3.8rem;
        left: 50%;
        z-index: 4;
        transform: translateX(-50%);
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
        max-width: min(26rem, calc(100% - 2rem));
        padding: 0.4rem 0.85rem;
        border: 1px solid rgba(201, 161, 95, 0.4);
        border-radius: 999px;
        background: rgba(20, 17, 14, 0.86);
        color: var(--cream);
        font-size: 0.75rem;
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
        top: max(0.75rem, env(safe-area-inset-top));
        right: max(0.75rem, env(safe-area-inset-right));
        z-index: 4;
        display: flex;
        width: min(16rem, calc(100% - 1.5rem));
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
        pointer-events: auto;
      }

      .pub-control {
        min-width: 0;
        padding: 0.55rem 0.95rem;
        border: 1px solid var(--gold);
        border-radius: 999px;
        background: rgba(20, 17, 14, 0.82);
        color: var(--gold-bright);
        cursor: pointer;
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.03em;
        line-height: 1.2;
        text-align: center;
        white-space: nowrap;
        backdrop-filter: blur(6px);
      }

      .pub-control:hover {
        background: var(--gold);
        color: var(--ink-deep);
      }

      .pub-control-door {
        border-color: var(--gold-bright);
        background: rgba(20, 17, 14, 0.88);
        color: var(--gold-bright);
        box-shadow: 0 0 0 1px rgba(227, 192, 136, 0.25);
      }

      .pub-control-roster {
        border-style: dashed;
        border-color: rgba(246, 240, 229, 0.32);
        color: var(--cream-soft);
      }

      .pub-control-roster[aria-expanded='true'] {
        border-style: solid;
        border-color: var(--gold-bright);
        color: var(--gold-bright);
      }

      /* On-demand roster drawer. It starts closed, so the 3D stage is never
         covered by the character list unless the visitor explicitly asks for
         it. */
      .pub-sidebar {
        position: absolute;
        top: 13.5rem;
        right: 0.8rem;
        bottom: 0.8rem;
        z-index: 3;
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: min(15.5rem, calc(100% - 1.6rem));
        padding: 0.8rem;
        overflow-y: auto;
        overscroll-behavior: contain;
        border: 1px solid rgba(201, 161, 95, 0.22);
        border-radius: calc(var(--radius) + 2px);
        background:
          linear-gradient(180deg, rgba(201, 161, 95, 0.07), transparent 38%),
          rgba(20, 17, 14, 0.82);
        pointer-events: auto;
        backdrop-filter: blur(8px);
      }

      .pub-sidebar-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .pub-sidebar h3 {
        font-size: 1.05rem;
      }

      .pub-sidebar-close {
        display: inline-flex;
        width: 26px;
        height: 26px;
        flex: none;
        align-items: center;
        justify-content: center;
        border: 1px solid rgba(201, 161, 95, 0.4);
        border-radius: 50%;
        background: transparent;
        color: var(--cream);
        cursor: pointer;
        font-size: 1rem;
        line-height: 1;
      }

      .pub-sidebar-close:hover,
      .pub-sidebar-close:focus-visible {
        border-color: var(--gold-bright);
        color: var(--gold-bright);
      }

      .pub-sidebar .pub-roster {
        flex-direction: column;
        flex-wrap: nowrap;
        gap: 6px;
      }

      .pub-sidebar .pub-roster-item {
        flex: none;
        width: 100%;
        padding: 0.4rem 0.5rem;
      }

      .pub-sidebar .pub-roster-name {
        font-size: 0.92rem;
      }

      .pub-sidebar .pub-roster-role {
        font-size: 0.6rem;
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

      /* Narrow screens: the top overlays become one normal column (HUD, then
         title), so wrapping text can never slide under the camera buttons.
         The camera/space controls move to the bottom-right corner with a
         consistent 6px gap. */
      @media (max-width: 980px) {
        .pub-top {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 6px;
          padding: max(0.5rem, env(safe-area-inset-top)) 0.5rem 0.5rem;
        }

        .pub-top app-hud {
          position: static;
          width: 100%;
          max-width: 100%;
        }

        .pub-title {
          position: static;
          width: 100%;
          max-width: 100%;
          padding: 0.35rem 0.65rem;
          border-radius: 14px;
          transform: none;
        }

        .pub-title .eyebrow {
          display: none;
        }

        .pub-title h2 {
          font-size: clamp(0.9rem, 3.9vw, 1.05rem);
        }

        .pub-location {
          font-size: 0.56rem;
        }

        /* Loading/fallback notices float in the middle of the free stage. */
        .pub-status {
          top: 50%;
          max-width: calc(100% - 1.2rem);
          text-align: center;
          line-height: 1.4;
          transform: translate(-50%, -50%);
        }

        .pub-controls {
          top: auto;
          right: max(0.5rem, env(safe-area-inset-right));
          bottom: calc(0.5rem + env(safe-area-inset-bottom));
          width: min(13.5rem, calc(100% - 1rem));
          gap: 6px;
          transition:
            opacity 180ms ease,
            transform 180ms ease;
        }

        .pub-control {
          padding: 0.45rem 0.65rem;
          font-size: 0.7rem;
        }

        .has-dialogue .pub-controls,
        .roster-open .pub-controls {
          opacity: 0;
          pointer-events: none;
          transform: translateY(0.5rem);
        }

        .pub-sidebar {
          top: auto;
          right: max(0.5rem, env(safe-area-inset-right));
          bottom: calc(0.5rem + env(safe-area-inset-bottom));
          z-index: 5;
          width: min(16rem, calc(100% - 1rem));
          max-height: min(42vh, 21rem);
          padding: 0.65rem;
          border-radius: 16px;
        }
      }

      @media (max-width: 430px) {
        .pub-top {
          padding-inline: 0.4rem;
        }

        .pub-controls {
          width: min(12.5rem, calc(100% - 0.8rem));
        }

        .pub-control {
          padding: 0.42rem 0.55rem;
          font-size: 0.66rem;
        }

        .pub-sidebar {
          width: min(15rem, calc(100% - 0.8rem));
          max-height: min(38vh, 20rem);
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
  private readonly gameState = inject(GameStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef =
    viewChild.required<ElementRef<HTMLCanvasElement>>('sceneCanvas');

  protected readonly characters = this.store.characters;
  protected readonly selectedCharacter = this.store.selectedCharacter;
  protected readonly dialogueCharacter = this.store.dialogueCharacter;
  protected readonly cameraMode = this.store.cameraMode;
  protected readonly autoRotate = this.store.autoRotate;
  protected readonly sceneStatus = this.store.sceneStatus;
  protected readonly rosterNames = characterNames();
  protected readonly isCollapsed = this.gameState.isCollapsed;
  protected readonly spentTotal = this.gameState.spentTotal;
  protected readonly soberingProgress = this.gameState.soberingProgress;
  protected readonly barStoolCount = PUB_SCENE_LAYOUT.barStools.length;
  protected readonly tvAngleDegrees = 45;
  protected readonly panelHouseFloors = PUB_EXTERIOR.panelHouse.floors;
  protected readonly outdoorTableCount = PUB_EXTERIOR.tables.length;
  protected readonly outdoorChairCount = PUB_EXTERIOR.tables.reduce(
    (total, table) => total + table.chairs,
    0,
  );
  protected readonly treeCount = PUB_EXTERIOR.trees.length;
  protected readonly busStopSign = PUB_EXTERIOR.busStop.sign;
  protected readonly pubSignText = PUB_EXTERIOR.frontage.sign;
  protected readonly drinks = DRINK_MENU;
  protected readonly kataReaction = this.gameState.kataReaction;
  /** Csaba starts on the street in front of the panel house. */
  protected readonly isOutside = signal(true);
  /** The roster drawer is opt-in; the 3D stage stays unobstructed by default. */
  protected readonly rosterOpen = signal(false);
  protected readonly isKataDialogue = computed(
    () => this.store.dialogueCharacter()?.id === 'kata',
  );

  /**
   * Kata's bar chat is driven by the same dialogue graph as the regulars. The
   * local state keeps her drink menu and her stories independent, while still
   * reacting to Csaba's drunkenness and rotating through her topics.
   */
  private readonly kataDialogue = createDialogueState(() =>
    this.gameState.drunkenness(),
  );
  protected readonly kataNodeId = this.kataDialogue.activeNodeId;
  protected readonly kataLines = this.kataDialogue.visibleLines;
  protected readonly kataHasMoreLines = this.kataDialogue.hasMoreLines;
  protected readonly kataChoices = this.kataDialogue.choices;
  protected readonly kataChatReaction = this.kataDialogue.reactionText;
  protected readonly kataCanAdvance = this.kataDialogue.canAdvance;
  protected readonly kataHasReacted = this.kataDialogue.hasReacted;
  protected readonly guestDialogueId = computed<DialogueRegularId | null>(() => {
    const id = this.store.dialogueCharacter()?.id;

    return id !== undefined && isDialogueRegularId(id) ? id : null;
  });
  protected readonly canvasBlurFilter = computed(() => {
    const px = this.gameState.blurPx();

    return px > 0 ? `blur(${px}px)` : 'none';
  });

  private readonly joystickPointerId = signal<number | null>(null);
  private readonly joystickOffset = signal({ x: 0, y: 0 });
  protected readonly joystickKnobTransform = computed(() => {
    const offset = this.joystickOffset();

    return `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`;
  });

  private handle: PubSceneHandle | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private frameId = 0;
  private destroyed = false;
  private readonly pointer = { active: false, lastX: 0, lastY: 0, moved: 0 };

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

    effect(() => {
      const mode = this.store.cameraMode();
      this.handle?.setCameraMode(mode);
    });

    effect(() => {
      // Drunkenness comes exclusively from the drinks ordered at Kata's bar;
      // this effect only mirrors that gameplay value into the 3D presentation.
      const level = this.gameState.drunkenness();
      this.handle?.setDrunkenness(level);
    });

    effect(() => {
      // Opening Kata's bar panel also starts her multi-round chat. Closing the
      // panel resets the local conversation so the next visit starts a new
      // topic instead of repeating the previous story.
      if (this.isKataDialogue()) {
        this.kataDialogue.open('kata');
      } else {
        this.kataDialogue.close();
      }
    });

    this.destroyRef.onDestroy(() => {
      this.teardown();
    });
  }

  protected selectCharacter(id: CharacterId): void {
    const isSelected = this.store.selectedCharacter()?.id === id;

    if (isSelected) {
      this.store.closeDialogue();
    }

    this.store.selectCharacter(isSelected ? null : id);
    this.handle?.setSelected(isSelected ? null : id);

    // Selecting a regular from the roster is already an interaction, so open
    // their branching conversation right away. Kata keeps her dedicated drink
    // button and Csaba has no dialogue of his own.
    if (!isSelected && isDialogueRegularId(id)) {
      this.store.openDialogue(id);
      this.handle?.walkToCharacter(id);
      this.closeRosterIfNarrow();
    }
  }

  protected toggleRoster(): void {
    this.rosterOpen.update((open) => !open);
  }

  protected closeRoster(): void {
    this.rosterOpen.set(false);
  }

  /** On phones the drawer must not stay on top of a freshly opened dialogue. */
  private closeRosterIfNarrow(): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (window.matchMedia('(max-width: 980px)').matches) {
      this.rosterOpen.set(false);
    }
  }

  protected isGuestCharacter(id: CharacterId): boolean {
    return isDialogueRegularId(id);
  }

  /** Opens the branching dialogue for Dénes, Jani or Robi. */
  protected startGuestDialogue(id: CharacterId): void {
    if (!isDialogueRegularId(id)) {
      return;
    }

    this.store.selectCharacter(id);
    this.store.openDialogue(id);
    this.handle?.walkToCharacter(id);
    this.closeRosterIfNarrow();
  }

  protected toggleAutoRotate(): void {
    this.store.toggleAutoRotate();
  }

  protected toggleCameraMode(): void {
    this.store.toggleCameraMode();
  }

  protected closeDialogue(): void {
    this.store.closeDialogue();
  }

  /**
   * Opens Kata's drink menu. Clicking her in the 3D scene already walks Csaba
   * to the bar; this button is the accessible equivalent for the roster.
   */
  protected startKataOrder(): void {
    this.store.selectCharacter('kata');
    this.store.openDialogue('kata');
    this.handle?.walkToCharacter('kata');
    this.closeRosterIfNarrow();
  }

  /** Reveals one more sentence of Kata's current story. */
  protected revealNextKataLine(): void {
    this.kataDialogue.revealNextLine();
  }

  /** Picks one of Csaba's answers in Kata's bar chat. */
  protected chooseKata(choiceId: string): void {
    this.kataDialogue.choose(choiceId);
  }

  /** Walks to the node Kata's last answer pointed at. */
  protected advanceKata(): void {
    this.kataDialogue.advance();
  }

  /** Starts another one of Kata's topics without closing the bar panel. */
  protected restartKata(): void {
    this.kataDialogue.restart();
  }

  protected orderDrink(id: DrinkId): void {
    this.gameState.orderDrink(id);
  }

  protected cancelDrinkOrder(): void {
    this.gameState.clearReaction();
    this.store.closeDialogue();
  }

  protected resetView(): void {
    this.store.selectCharacter(null);
    this.store.closeDialogue();
    this.store.setAutoRotate(true);
    this.store.setCameraMode('overview');
    this.handle?.setSelected(null);
    this.handle?.setAutoRotate(true);
    this.handle?.resetView();
  }

  /** Walks Csaba through the doorway into the pub. */
  protected walkToPubDoor(): void {
    this.store.closeDialogue();
    this.handle?.walkTo({ x: -1.2, z: 3.2 });
  }

  /** Walks Csaba back out to the street and the bus stop. */
  protected walkToStreet(): void {
    this.store.closeDialogue();
    this.handle?.walkTo({ x: 5.5, z: 11 });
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

      const handle = createPubScene(canvas, {
        onCharacterReached: (id) => {
          this.store.openDialogue(id);
          this.closeRosterIfNarrow();
        },
        // Walking into Kata's or a guest's interaction radius is enough to
        // start the conversation: the character immediately greets Csaba in
        // the compact bottom dialogue bar, without a separate selection step.
        onCharacterGreeted: (id) => {
          this.store.openDialogue(id);
          this.closeRosterIfNarrow();
        },
        onAreaChanged: (area) => {
          this.isOutside.set(area === 'street');
        },
      });
      this.handle = handle;
      handle.setAutoRotate(this.store.autoRotate());
      handle.setSelected(this.store.selectedCharacter()?.id ?? null);
      handle.setCameraMode(this.store.cameraMode());
      handle.setDrunkenness(this.gameState.drunkenness());

      this.observeSize(canvas, handle);
      this.attachPointer(canvas, handle);

      // The loop always runs: movement and user-driven camera work even when
      // the visitor prefers reduced motion, only the ambient rotation is
      // controlled by the existing toggle.
      let previousTime: number | null = null;
      const loop = (time: number): void => {
        const deltaSeconds =
          previousTime === null
            ? 0
            : Math.min(Math.max((time - previousTime) / 1000, 0), 0.25);
        previousTime = time;

        // The clock also drives sobering: a pause between rounds slowly
        // lowers the drunkenness level without any player action.
        this.gameState.passTime(deltaSeconds);
        handle.frame(time);
        this.frameId = window.requestAnimationFrame(loop);
      };
      this.frameId = window.requestAnimationFrame(loop);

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
    this.pointer.lastY = event.clientY;
    this.pointer.moved = 0;
    this.canvas?.setPointerCapture?.(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.pointer.active) {
      return;
    }

    const deltaX = event.clientX - this.pointer.lastX;
    const deltaY = event.clientY - this.pointer.lastY;
    this.pointer.lastX = event.clientX;
    this.pointer.lastY = event.clientY;
    this.pointer.moved += Math.hypot(deltaX, deltaY);
    this.pointerHandle?.orbitBy(deltaX * 0.004, deltaY * 0.003);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.pointer.active) {
      return;
    }

    this.pointer.active = false;

    if (this.canvas?.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }

    if (this.pointer.moved >= 6 || !this.pointerHandle || !this.canvas) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const id = this.pointerHandle.pick(event.clientX, event.clientY, rect);

    if (id === 'csaba') {
      this.store.selectCharacter('csaba');
      this.pointerHandle.setSelected('csaba');
      return;
    }

    if (id) {
      // Tapping one of the regulars walks Csaba over and opens the dialogue
      // once he arrives (handled by the builder callback).
      this.store.selectCharacter(id);
      this.pointerHandle.setSelected(id);
      this.pointerHandle.walkToCharacter(id);
      return;
    }

    const floorPoint = this.pointerHandle.pickFloor(event.clientX, event.clientY, rect);

    if (floorPoint) {
      this.store.selectCharacter(null);
      this.store.closeDialogue();
      this.pointerHandle.setSelected(null);
      this.pointerHandle.walkTo(floorPoint);
    }
  };

  private readonly onPointerCancel = (): void => {
    this.pointer.active = false;
  };

  protected onJoystickDown(event: PointerEvent): void {
    this.joystickPointerId.set(event.pointerId);
    this.store.closeDialogue();

    const target = event.currentTarget as HTMLElement | null;
    target?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    this.updateJoystick(event);
  }

  protected onJoystickMove(event: PointerEvent): void {
    if (this.joystickPointerId() !== event.pointerId) {
      return;
    }

    event.preventDefault();
    this.updateJoystick(event);
  }

  protected onJoystickUp(event: PointerEvent): void {
    if (this.joystickPointerId() !== event.pointerId) {
      return;
    }

    this.joystickPointerId.set(null);
    this.joystickOffset.set({ x: 0, y: 0 });
    this.handle?.setMoveInput(0, 0);

    const target = event.currentTarget as HTMLElement | null;

    if (target?.hasPointerCapture?.(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
  }

  /**
   * Resets the drink-driven drunkenness and puts the scene back on its feet
   * after Csaba has collapsed. It never sets an arbitrary level: the only way
   * up is to order again from Kata.
   */
  protected soberUp(): void {
    this.gameState.reset();
    this.store.closeDialogue();
    this.store.selectCharacter(null);
    this.store.setCameraMode('overview');
    this.store.setAutoRotate(true);
    this.handle?.setSelected(null);
    this.handle?.setAutoRotate(true);
    this.handle?.setDrunkenness(0);
    this.handle?.resetView();
  }

  private updateJoystick(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement | null;

    if (!target) {
      return;
    }

    const rect = target.getBoundingClientRect();
    const centreX = rect.left + rect.width / 2;
    const centreY = rect.top + rect.height / 2;
    const radius = Math.min(rect.width, rect.height) * 0.36;
    let offsetX = event.clientX - centreX;
    let offsetY = event.clientY - centreY;
    const distance = Math.hypot(offsetX, offsetY);

    if (distance > radius && distance > 0) {
      offsetX = (offsetX / distance) * radius;
      offsetY = (offsetY / distance) * radius;
    }

    this.joystickOffset.set({ x: offsetX, y: offsetY });

    const normalX = radius > 0 ? offsetX / radius : 0;
    const normalY = radius > 0 ? offsetY / radius : 0;
    // Screen "up" (negative Y) is forward, so the handle receives +Y forward.
    this.handle?.setMoveInput(normalX, -normalY);
  }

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
