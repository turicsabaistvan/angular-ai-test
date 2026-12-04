import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import type { DialogueGuestId } from '../../data/dialogues.data';
import { DialogueService } from '../../services/dialogue.service';

/**
 * Branching conversation panel for the regulars. A node can hold several
 * sentences; they are revealed one at a time in the compact bottom bar so the
 * 3D pub stays visible. Answer buttons either end the branch or carry a
 * `nextNodeId`, in which case a "Tovább" button walks to the guest's next
 * reaction / story node.
 */
@Component({
  selector: 'app-dialogue-box',
  template: `
    <div
      class="pub-dialogue dialogue-box"
      data-testid="pub-dialogue"
      [attr.data-dialogue-node]="activeNodeId()"
    >
      <div
        class="dialogue-inner"
        data-testid="dialogue-box"
        role="dialog"
        aria-label="Párbeszéd"
        aria-live="polite"
      >
        <div class="pub-dialogue-head dialogue-head">
          <div class="dialogue-meta">
            <span class="pub-dialogue-name" data-testid="dialogue-speaker">
              {{ speakerName() }}
            </span>
            <span class="dialogue-role">{{ speakerRole() }}</span>
          </div>

          @if (isDrunk()) {
            <span
              class="dialogue-drunk"
              data-testid="dialogue-drunk-indicator"
              title="A részegség miatt más sorokat hallasz"
            >
              Részeg mód
            </span>
          }

          <button
            type="button"
            class="pub-dialogue-close"
            data-testid="dialogue-close"
            aria-label="Párbeszéd bezárása"
            (click)="close()"
          >
            ×
          </button>
        </div>

        @if (!hasReacted()) {
          <div class="dialogue-lines" data-testid="dialogue-lines">
            @for (line of visibleLines(); track $index) {
              <p
                class="pub-dialogue-quote dialogue-line"
                [attr.data-testid]="$index === 0 ? 'dialogue-prompt' : null"
              >
                „{{ line }}”
              </p>
            }
          </div>

          @if (hasMoreLines()) {
            <button
              type="button"
              class="dialogue-next-line"
              data-testid="dialogue-next-line"
              (click)="revealNextLine()"
            >
              Tovább…
            </button>
          }

          <div
            class="dialogue-choices"
            role="group"
            aria-label="Csaba válaszai"
            data-testid="dialogue-choices"
          >
            @for (choice of choices(); track choice.id) {
              <button
                type="button"
                class="dialogue-choice"
                [attr.data-testid]="'dialogue-choice-' + choice.id"
                (click)="choose(choice.id)"
              >
                {{ choice.text }}
              </button>
            }
          </div>
        } @else {
          <p
            class="dialogue-reaction"
            data-testid="dialogue-reaction"
            aria-live="polite"
          >
            „{{ reactionText() }}”
          </p>

          <div class="dialogue-actions">
            @if (canAdvance()) {
              <button
                type="button"
                class="dialogue-continue"
                data-testid="dialogue-continue"
                (click)="advance()"
              >
                Tovább a beszélgetésben
              </button>
            }
            <button
              type="button"
              class="dialogue-restart"
              data-testid="dialogue-restart"
              (click)="restart()"
            >
              Másik téma
            </button>
            <button
              type="button"
              class="dialogue-restart dialogue-restart-ghost"
              data-testid="dialogue-finish"
              (click)="close()"
            >
              Ennyi volt
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .dialogue-inner {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }

      .dialogue-head {
        align-items: flex-start;
      }

      .dialogue-meta {
        display: flex;
        flex-direction: column;
        line-height: 1.25;
      }

      .dialogue-role {
        color: var(--muted);
        font-size: 0.62rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }

      .dialogue-drunk {
        margin-left: auto;
        padding: 0.15rem 0.45rem;
        border: 1px solid rgba(228, 100, 60, 0.55);
        border-radius: 999px;
        color: #ffb4a2;
        font-size: 0.6rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      /* The whole node stays in the compact bottom sheet; longer stories
         scroll inside this small block instead of growing the sheet. */
      .dialogue-lines {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
        max-height: 5.4rem;
        margin-top: 0.15rem;
        overflow-y: auto;
        scrollbar-width: thin;
      }

      .dialogue-line {
        margin: 0;
      }

      .dialogue-next-line {
        align-self: flex-start;
        padding: 0.15rem 0.5rem;
        border: 1px dashed rgba(201, 161, 95, 0.45);
        border-radius: 999px;
        background: transparent;
        color: var(--gold);
        cursor: pointer;
        font-size: 0.64rem;
      }

      .dialogue-next-line:hover,
      .dialogue-next-line:focus-visible {
        border-style: solid;
        color: var(--gold-bright);
      }

      .dialogue-choices {
        display: flex;
        flex-wrap: wrap;
        gap: 0.35rem;
        margin-top: 0.45rem;
      }

      .dialogue-choice {
        flex: 1 1 12rem;
        min-width: 0;
        padding: 0.4rem 0.55rem;
        border: 1px solid rgba(201, 161, 95, 0.4);
        border-radius: 9px;
        background: rgba(201, 161, 95, 0.08);
        color: var(--cream);
        cursor: pointer;
        font-size: 0.74rem;
        line-height: 1.35;
        text-align: left;
        transition:
          border-color 150ms ease,
          background-color 150ms ease,
          transform 150ms ease;
      }

      .dialogue-choice:hover,
      .dialogue-choice:focus-visible {
        border-color: var(--gold-bright);
        background: rgba(201, 161, 95, 0.18);
        transform: translateY(-1px);
      }

      .dialogue-reaction {
        margin-top: 0.45rem;
        color: var(--gold-bright);
        font-size: 0.8rem;
        font-style: italic;
        line-height: 1.4;
      }

      .dialogue-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.35rem;
        margin-top: 0.5rem;
      }

      .dialogue-restart,
      .dialogue-continue {
        padding: 0.4rem 0.7rem;
        border: 1px solid var(--gold);
        border-radius: 999px;
        background: rgba(201, 161, 95, 0.12);
        color: var(--gold-bright);
        cursor: pointer;
        font-size: 0.7rem;
        font-weight: 700;
      }

      .dialogue-continue {
        background: var(--gold);
        color: var(--ink-deep);
      }

      .dialogue-restart:hover,
      .dialogue-restart:focus-visible,
      .dialogue-continue:hover,
      .dialogue-continue:focus-visible {
        background: var(--gold);
        color: var(--ink-deep);
      }

      .dialogue-continue:hover,
      .dialogue-continue:focus-visible {
        background: var(--gold-bright);
      }

      .dialogue-restart-ghost {
        border-color: rgba(246, 240, 229, 0.24);
        background: transparent;
        color: var(--muted);
      }

      @media (prefers-reduced-motion: reduce) {
        .dialogue-choice {
          transition: none;
        }
      }
    `,
  ],
})
export class DialogueBoxComponent {
  private readonly dialogue = inject(DialogueService);
  private readonly destroyRef = inject(DestroyRef);

  /** Guest whose conversation should be displayed. */
  readonly characterId = input.required<DialogueGuestId>();

  /** Emitted when the visitor closes the panel. */
  readonly closed = output<void>();

  protected readonly speakerName = this.dialogue.speakerName;
  protected readonly speakerRole = this.dialogue.speakerRole;
  protected readonly activeNodeId = this.dialogue.activeNodeId;
  protected readonly visibleLines = this.dialogue.visibleLines;
  protected readonly hasMoreLines = this.dialogue.hasMoreLines;
  protected readonly choices = this.dialogue.choices;
  protected readonly reactionText = this.dialogue.reactionText;
  protected readonly canAdvance = this.dialogue.canAdvance;
  protected readonly isDrunk = this.dialogue.isDrunk;
  protected readonly hasReacted = this.dialogue.hasReacted;

  constructor() {
    effect(() => {
      this.dialogue.open(this.characterId());
    });

    this.destroyRef.onDestroy(() => this.dialogue.close());
  }

  protected choose(choiceId: string): void {
    this.dialogue.choose(choiceId);
  }

  protected advance(): void {
    this.dialogue.advance();
  }

  protected revealNextLine(): void {
    this.dialogue.revealNextLine();
  }

  protected restart(): void {
    this.dialogue.restart();
  }

  protected close(): void {
    this.dialogue.close();
    this.closed.emit();
  }
}
