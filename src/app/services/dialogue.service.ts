import { computed, inject, Injectable, signal, type Signal } from '@angular/core';
import type { CharacterId } from '../core/pub-scene.models';
import {
  CHARACTER_DIALOGUES,
  getCharacterDialogue,
  isChoiceAvailable,
  isDialogueGuestId,
  isDrunkenLevel,
  resolveChoiceText,
  resolvePromptText,
  resolveReaction,
  type CharacterDialogue,
  type DialogueChoice,
  type DialogueGuestId,
  type DialoguePrompt,
} from '../data/dialogues.data';
import { GameStateService } from './game-state.service';

/** A choice button as the dialogue box should render it right now. */
export interface DialogueChoiceView {
  readonly id: string;
  readonly text: string;
}

export interface DialogueState {
  readonly activeCharacterId: Signal<DialogueGuestId | null>;
  readonly speakerName: Signal<string | null>;
  readonly speakerRole: Signal<string | null>;
  readonly promptText: Signal<string | null>;
  readonly choices: Signal<readonly DialogueChoiceView[]>;
  readonly selectedChoiceId: Signal<string | null>;
  readonly reactionText: Signal<string | null>;
  readonly isDrunk: Signal<boolean>;
  readonly isOpen: Signal<boolean>;
  readonly hasReacted: Signal<boolean>;
  open(characterId: CharacterId): boolean;
  choose(choiceId: string): boolean;
  close(): void;
  reset(): void;
}

function firstPrompt(
  dialogue: CharacterDialogue | null,
): DialoguePrompt | null {
  return dialogue?.prompts[0] ?? null;
}

/**
 * Framework-agnostic dialogue state. The drunkenness reader is injected so the
 * pure state can be unit tested with a plain Angular signal while the service
 * feeds it the live gameplay level.
 */
export function createDialogueState(
  drunkenness: () => number,
  dialogues: readonly CharacterDialogue[] = CHARACTER_DIALOGUES,
): DialogueState {
  const activeId = signal<DialogueGuestId | null>(null);
  const selectedChoiceId = signal<string | null>(null);

  const isDrunk = computed(() => isDrunkenLevel(drunkenness()));
  const activeDialogue = computed(() => {
    const id = activeId();

    return id === null ? null : (getCharacterDialogue(id, dialogues) ?? null);
  });
  const prompt = computed(() => firstPrompt(activeDialogue()));
  const speakerName = computed(() => activeDialogue()?.name ?? null);
  const speakerRole = computed(() => activeDialogue()?.role ?? null);
  const promptText = computed(() => {
    const currentPrompt = prompt();

    return currentPrompt
      ? resolvePromptText(currentPrompt, isDrunk())
      : null;
  });

  const choices = computed<readonly DialogueChoiceView[]>(() => {
    const currentPrompt = prompt();

    if (!currentPrompt) {
      return [];
    }

    const drunk = isDrunk();

    return currentPrompt.choices
      .filter((choice) => isChoiceAvailable(choice, drunk))
      .map((choice) => ({
        id: choice.id,
        text: resolveChoiceText(choice, drunk),
      }));
  });

  const selectedChoice = computed<DialogueChoice | null>(() => {
    const id = selectedChoiceId();

    if (id === null) {
      return null;
    }

    return prompt()?.choices.find((choice) => choice.id === id) ?? null;
  });

  const reactionText = computed(() => {
    const choice = selectedChoice();

    return choice ? resolveReaction(choice, isDrunk()) : null;
  });

  const isOpen = computed(() => activeDialogue() !== null);
  const hasReacted = computed(() => reactionText() !== null);

  function open(characterId: CharacterId): boolean {
    if (!isDialogueGuestId(characterId)) {
      return false;
    }

    const dialogue = getCharacterDialogue(characterId, dialogues);

    if (!dialogue) {
      return false;
    }

    activeId.set(characterId);
    selectedChoiceId.set(null);

    return true;
  }

  function choose(choiceId: string): boolean {
    const currentPrompt = prompt();

    if (!currentPrompt) {
      return false;
    }

    const choice = currentPrompt.choices.find(
      (candidate) => candidate.id === choiceId,
    );

    if (!choice || !isChoiceAvailable(choice, isDrunk())) {
      return false;
    }

    selectedChoiceId.set(choiceId);

    return true;
  }

  function close(): void {
    activeId.set(null);
    selectedChoiceId.set(null);
  }

  function reset(): void {
    close();
  }

  return {
    activeCharacterId: activeId.asReadonly(),
    speakerName,
    speakerRole,
    promptText,
    choices,
    selectedChoiceId: selectedChoiceId.asReadonly(),
    reactionText,
    isDrunk,
    isOpen,
    hasReacted,
    open,
    choose,
    close,
    reset,
  };
}

/**
 * Root-level dialogue store shared by the scene and the dialogue box. It reads
 * Csaba's drunkenness from {@link GameStateService}, so every open conversation
 * automatically picks the sober or drunken variant.
 */
@Injectable({ providedIn: 'root' })
export class DialogueService implements DialogueState {
  private readonly gameState = inject(GameStateService);
  private readonly state = createDialogueState(() =>
    this.gameState.drunkenness(),
  );

  readonly activeCharacterId = this.state.activeCharacterId;
  readonly speakerName = this.state.speakerName;
  readonly speakerRole = this.state.speakerRole;
  readonly promptText = this.state.promptText;
  readonly choices = this.state.choices;
  readonly selectedChoiceId = this.state.selectedChoiceId;
  readonly reactionText = this.state.reactionText;
  readonly isDrunk = this.state.isDrunk;
  readonly isOpen = this.state.isOpen;
  readonly hasReacted = this.state.hasReacted;

  open(characterId: CharacterId): boolean {
    return this.state.open(characterId);
  }

  choose(choiceId: string): boolean {
    return this.state.choose(choiceId);
  }

  close(): void {
    this.state.close();
  }

  reset(): void {
    this.state.reset();
  }
}
