import { computed, inject, Injectable, signal, type Signal } from '@angular/core';
import type { CharacterId } from '../core/pub-scene.models';
import {
  CHARACTER_DIALOGUES,
  getCharacterDialogue,
  getCharacterStartPrompt,
  getDialogueNode,
  INITIAL_VISIBLE_LINES,
  isChoiceAvailable,
  isDialogueGuestId,
  isDrunkenLevel,
  resolveChoiceNextNodeId,
  resolveChoiceText,
  resolvePromptLines,
  resolvePromptText,
  resolveReaction,
  type CharacterDialogue,
  type DialogueChoice,
  type DialogueGuestId,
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
  /** Id of the node currently on screen. */
  readonly activeNodeId: Signal<string | null>;
  /** First line of the current node, kept for simple callers. */
  readonly promptText: Signal<string | null>;
  /** Every line of the current node (sober or drunken variant). */
  readonly lines: Signal<readonly string[]>;
  /** Lines already revealed in the compact bottom bar. */
  readonly visibleLines: Signal<readonly string[]>;
  readonly hasMoreLines: Signal<boolean>;
  readonly choices: Signal<readonly DialogueChoiceView[]>;
  readonly selectedChoiceId: Signal<string | null>;
  readonly reactionText: Signal<string | null>;
  /** True when the chosen answer leads to another dialogue node. */
  readonly canAdvance: Signal<boolean>;
  readonly isDrunk: Signal<boolean>;
  readonly isOpen: Signal<boolean>;
  readonly hasReacted: Signal<boolean>;
  open(characterId: CharacterId): boolean;
  choose(choiceId: string): boolean;
  /**
   * Dismisses the reaction shown over the continuation node so its lines and
   * choices become available.
   */
  advance(): boolean;
  /** Reveals one more sentence of the current node. */
  revealNextLine(): boolean;
  /** Starts the next opener (another topic) for the active character. */
  restart(): boolean;
  close(): void;
  reset(): void;
}

/**
 * Framework-agnostic dialogue state. The drunkenness reader is injected so the
 * pure state can be unit tested with a plain Angular signal while the service
 * feeds it the live gameplay level.
 *
 * Conversations are a graph: an opener node has answer buttons, an answer may
 * carry a `nextNodeId`, and choosing it walks to that node. Re-opening the same
 * character starts the next opener, so the regulars keep telling new stories.
 */
export function createDialogueState(
  drunkenness: () => number,
  dialogues: readonly CharacterDialogue[] = CHARACTER_DIALOGUES,
): DialogueState {
  const activeId = signal<DialogueGuestId | null>(null);
  const activeNodeId = signal<string | null>(null);
  const selectedChoiceId = signal<string | null>(null);
  const selectedChoiceData = signal<DialogueChoice | null>(null);
  const revealedLineCount = signal(INITIAL_VISIBLE_LINES);

  /**
   * Non-reactive visit counter: the reactive `activeNodeId` is what the UI
   * observes, while this map only remembers which opener comes next.
   */
  const visitCounts = new Map<DialogueGuestId, number>();

  const isDrunk = computed(() => isDrunkenLevel(drunkenness()));
  const activeDialogue = computed(() => {
    const id = activeId();

    return id === null ? null : (getCharacterDialogue(id, dialogues) ?? null);
  });
  const activeNode = computed(() =>
    getDialogueNode(activeDialogue(), activeNodeId()),
  );
  const speakerName = computed(() => activeDialogue()?.name ?? null);
  const speakerRole = computed(() => activeDialogue()?.role ?? null);
  const promptText = computed(() => {
    const node = activeNode();

    return node ? resolvePromptText(node, isDrunk()) : null;
  });
  const lines = computed<readonly string[]>(() => {
    const node = activeNode();

    return node ? resolvePromptLines(node, isDrunk()) : [];
  });
  const visibleLines = computed<readonly string[]>(() => {
    const allLines = lines();
    const count = Math.max(INITIAL_VISIBLE_LINES, revealedLineCount());

    return allLines.slice(0, count);
  });
  const hasMoreLines = computed(
    () => revealedLineCount() < lines().length,
  );

  const choices = computed<readonly DialogueChoiceView[]>(() => {
    const node = activeNode();

    if (!node) {
      return [];
    }

    const drunk = isDrunk();

    return node.choices
      .filter((choice) => isChoiceAvailable(choice, drunk))
      .map((choice) => ({
        id: choice.id,
        text: resolveChoiceText(choice, drunk),
      }));
  });

  const selectedChoice = selectedChoiceData.asReadonly();

  const reactionText = computed(() => {
    const choice = selectedChoice();

    return choice ? resolveReaction(choice, isDrunk()) : null;
  });

  /**
   * True while the last answer has a continuation node. The answer already
   * moved `activeNodeId` there; `advance()` dismisses the reaction and reveals
   * the new node's lines and choices.
   */
  const canAdvance = computed(() => {
    const choice = selectedChoice();

    if (!choice) {
      return false;
    }

    const nextNodeId = resolveChoiceNextNodeId(choice, isDrunk());

    return (
      nextNodeId !== undefined &&
      getDialogueNode(activeDialogue(), nextNodeId) !== undefined
    );
  });
  const isOpen = computed(() => activeDialogue() !== null);
  const hasReacted = computed(() => reactionText() !== null);

  function resetSelection(): void {
    selectedChoiceId.set(null);
    selectedChoiceData.set(null);
    revealedLineCount.set(INITIAL_VISIBLE_LINES);
  }

  function startConversation(
    dialogue: CharacterDialogue,
    visitIndex: number,
  ): boolean {
    const startPrompt = getCharacterStartPrompt(dialogue, visitIndex);

    if (!startPrompt) {
      return false;
    }

    activeNodeId.set(startPrompt.id);
    resetSelection();

    return true;
  }

  function open(characterId: CharacterId): boolean {
    if (!isDialogueGuestId(characterId)) {
      return false;
    }

    const dialogue = getCharacterDialogue(characterId, dialogues);

    if (!dialogue) {
      return false;
    }

    // Re-opening while the conversation is already on screen keeps the current
    // node. Only a fresh visit walks to the next topic.
    if (activeId() === characterId && activeNodeId() !== null) {
      return true;
    }

    const visitIndex = visitCounts.get(characterId) ?? 0;

    activeId.set(characterId);

    if (!startConversation(dialogue, visitIndex)) {
      activeId.set(null);
      return false;
    }

    visitCounts.set(characterId, visitIndex + 1);

    return true;
  }

  function choose(choiceId: string): boolean {
    const node = activeNode();

    if (!node) {
      return false;
    }

    const choice = node.choices.find(
      (candidate) => candidate.id === choiceId,
    );

    if (!choice || !isChoiceAvailable(choice, isDrunk())) {
      return false;
    }

    selectedChoiceId.set(choiceId);
    selectedChoiceData.set(choice);

    // The answer itself walks to the continuation node, as the branching tree
    // describes. The reaction stays on screen until the player asks for the
    // rest of the new node.
    const nextNodeId = resolveChoiceNextNodeId(choice, isDrunk());
    const nextNode = getDialogueNode(activeDialogue(), nextNodeId);

    if (nextNodeId !== undefined && nextNode) {
      activeNodeId.set(nextNodeId);
      revealedLineCount.set(INITIAL_VISIBLE_LINES);
    }

    return true;
  }

  function advance(): boolean {
    const choice = selectedChoice();

    if (!choice || !canAdvance()) {
      return false;
    }

    selectedChoiceId.set(null);
    selectedChoiceData.set(null);

    return true;
  }

  function revealNextLine(): boolean {
    const lineCount = lines().length;

    if (revealedLineCount() >= lineCount) {
      return false;
    }

    revealedLineCount.update((count) => Math.min(lineCount, count + 1));

    return true;
  }

  function restart(): boolean {
    const dialogue = activeDialogue();
    const characterId = activeId();

    if (!dialogue || characterId === null) {
      return false;
    }

    const visitIndex = visitCounts.get(characterId) ?? 0;

    if (!startConversation(dialogue, visitIndex)) {
      return false;
    }

    visitCounts.set(characterId, visitIndex + 1);

    return true;
  }

  function close(): void {
    activeId.set(null);
    activeNodeId.set(null);
    resetSelection();
  }

  function reset(): void {
    close();
  }

  return {
    activeCharacterId: activeId.asReadonly(),
    speakerName,
    speakerRole,
    activeNodeId: activeNodeId.asReadonly(),
    promptText,
    lines,
    visibleLines,
    hasMoreLines,
    choices,
    selectedChoiceId: selectedChoiceId.asReadonly(),
    reactionText,
    canAdvance,
    isDrunk,
    isOpen,
    hasReacted,
    open,
    choose,
    advance,
    revealNextLine,
    restart,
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
  readonly activeNodeId = this.state.activeNodeId;
  readonly promptText = this.state.promptText;
  readonly lines = this.state.lines;
  readonly visibleLines = this.state.visibleLines;
  readonly hasMoreLines = this.state.hasMoreLines;
  readonly choices = this.state.choices;
  readonly selectedChoiceId = this.state.selectedChoiceId;
  readonly reactionText = this.state.reactionText;
  readonly canAdvance = this.state.canAdvance;
  readonly isDrunk = this.state.isDrunk;
  readonly isOpen = this.state.isOpen;
  readonly hasReacted = this.state.hasReacted;

  open(characterId: CharacterId): boolean {
    return this.state.open(characterId);
  }

  choose(choiceId: string): boolean {
    return this.state.choose(choiceId);
  }

  advance(): boolean {
    return this.state.advance();
  }

  revealNextLine(): boolean {
    return this.state.revealNextLine();
  }

  restart(): boolean {
    return this.state.restart();
  }

  close(): void {
    this.state.close();
  }

  reset(): void {
    this.state.reset();
  }
}
