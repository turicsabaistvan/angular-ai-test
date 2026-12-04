import { signal } from '@angular/core';
import { describe, expect, it } from 'vitest';
import type { CharacterId } from '../../src/app/core/pub-scene.models';
import { getCharacterDialogue } from '../../src/app/data/dialogues.data';
import {
  createDialogueState,
  type DialogueState,
} from '../../src/app/services/dialogue.service';

function createState(initialDrunkenness = 0): {
  state: DialogueState;
  level: ReturnType<typeof signal<number>>;
} {
  const level = signal(initialDrunkenness);
  const state = createDialogueState(() => level());

  return { state, level };
}

describe('createDialogueState', () => {
  it('starts closed with no prompt or choices', () => {
    const { state } = createState();

    expect(state.isOpen()).toBe(false);
    expect(state.activeCharacterId()).toBeNull();
    expect(state.speakerName()).toBeNull();
    expect(state.promptText()).toBeNull();
    expect(state.choices()).toEqual([]);
    expect(state.reactionText()).toBeNull();
    expect(state.hasReacted()).toBe(false);
  });

  it('opens the requested guest with their question and answer buttons', () => {
    const { state } = createState();

    expect(state.open('denes')).toBe(true);

    expect(state.isOpen()).toBe(true);
    expect(state.activeCharacterId()).toBe('denes');
    expect(state.speakerName()).toBe('Dénes');
    expect(state.speakerRole()).toBe('törzsvendég');
    expect(state.promptText()).toContain('kávézóban');
    expect(state.choices().length).toBeGreaterThanOrEqual(3);
    expect(state.reactionText()).toBeNull();
  });

  it('refuses non-guest character ids and keeps the current dialogue', () => {
    const { state } = createState();

    state.open('jani');

    expect(state.open('kata')).toBe(false);
    expect(state.open('csaba')).toBe(false);
    expect(state.open('nobody' as CharacterId)).toBe(false);
    expect(state.activeCharacterId()).toBe('jani');
  });

  it('records the chosen answer and exposes the guest reaction', () => {
    const { state } = createState();

    state.open('denes');

    const choice = state.choices().find(({ id }) => id === 'denes-tease');

    expect(choice).toBeDefined();
    expect(state.choose('denes-tease')).toBe(true);
    expect(state.selectedChoiceId()).toBe('denes-tease');
    expect(state.hasReacted()).toBe(true);
    expect(state.reactionText()).toContain('társaság');
  });

  it('ignores unknown answers and answers chosen before opening', () => {
    const { state } = createState();

    expect(state.choose('denes-tease')).toBe(false);

    state.open('denes');

    expect(state.choose('does-not-exist')).toBe(false);
    expect(state.reactionText()).toBeNull();
  });

  it('switches questions, answer labels and reactions above 0.5', () => {
    const { state, level } = createState(0.5);

    state.open('denes');

    const soberPrompt = state.promptText();
    const soberChoices = state.choices();
    const soberTease = soberChoices.find(({ id }) => id === 'denes-tease');

    expect(state.isDrunk()).toBe(false);
    expect(soberTease?.text).not.toContain('szag');

    level.set(0.51);

    expect(state.isDrunk()).toBe(true);
    expect(state.promptText()).not.toBe(soberPrompt);
    expect(state.promptText()).toContain('szemed');

    const drunkTease = state.choices().find(({ id }) => id === 'denes-tease');
    expect(drunkTease?.text).toContain('szag');

    state.choose('denes-tease');

    expect(state.reactionText()).toContain('pálinkát');
  });

  it('reveals drunken-only choices only while drunk', () => {
    const { state, level } = createState(0.2);

    state.open('denes');

    expect(
      state.choices().some(({ id }) => id === 'denes-go-home'),
    ).toBe(false);

    level.set(0.8);

    expect(
      state.choices().some(({ id }) => id === 'denes-go-home'),
    ).toBe(true);
  });

  it('does not allow a drunken-only choice while sober', () => {
    const { state } = createState(0.2);

    state.open('robi');

    expect(state.choose('robi-three-bars')).toBe(false);
    expect(state.reactionText()).toBeNull();
  });

  it('resets the selection when another guest is opened', () => {
    const { state } = createState();

    state.open('denes');
    state.choose('denes-tease');
    expect(state.hasReacted()).toBe(true);

    state.open('jani');

    expect(state.activeCharacterId()).toBe('jani');
    expect(state.selectedChoiceId()).toBeNull();
    expect(state.reactionText()).toBeNull();
    expect(state.speakerName()).toBe('Jani');
  });

  it('closes and resets the conversation', () => {
    const { state } = createState();

    state.open('robi');
    state.choose('robi-one-more');
    state.close();

    expect(state.isOpen()).toBe(false);
    expect(state.activeCharacterId()).toBeNull();
    expect(state.speakerName()).toBeNull();
    expect(state.choices()).toEqual([]);
    expect(state.reactionText()).toBeNull();

    state.open('jani');
    state.reset();

    expect(state.isOpen()).toBe(false);
    expect(state.selectedChoiceId()).toBeNull();
  });

  it('reads the data set without duplicating it', () => {
    expect(getCharacterDialogue('denes')?.prompts).toHaveLength(1);
  });
});
