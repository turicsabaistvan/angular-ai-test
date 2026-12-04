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
 * Branching conversation panel for Dénes, Jani and Robi. The guest asks a
 * question, Csaba picks one of the predefined answer buttons, and the guest
 * reacts. Both the question and the reactions switch to a drunken variant once
 * Csaba's drunkenness passes the threshold in `dialogues.data.ts`.
 */
@Component({
  selector: 'app-dialogue-box',
  template: `
    <div class="pub-dialogue dialogue-box" data-testid="pub-dialogue">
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

        <p class="pub-dialogue-quote" data-testid="dialogue-prompt">
          „{{ promptText() }}”
        </p>

        @if (!hasReacted()) {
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
            <button
              type="button"
              class="dialogue-restart"
              data-testid="dialogue-restart"
              (click)="restart()"
            >
              Újra kérdezhetnék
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

      .dialogue-restart {
        padding: 0.4rem 0.7rem;
        border: 1px solid var(--gold);
        border-radius: 999px;
        background: rgba(201, 161, 95, 0.12);
        color: var(--gold-bright);
        cursor: pointer;
        font-size: 0.7rem;
        font-weight: 700;
      }

      .dialogue-restart:hover,
      .dialogue-restart:focus-visible {
        background: var(--gold);
        color: var(--ink-deep);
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
  protected readonly promptText = this.dialogue.promptText;
  protected readonly choices = this.dialogue.choices;
  protected readonly reactionText = this.dialogue.reactionText;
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

  protected restart(): void {
    this.dialogue.open(this.characterId());
  }

  protected close(): void {
    this.dialogue.close();
    this.closed.emit();
  }
}
