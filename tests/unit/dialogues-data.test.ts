import { describe, expect, it } from 'vitest';
import {
  CHARACTER_DIALOGUES,
  DIALOGUES,
  DRUNKEN_THRESHOLD,
  getCharacterDialogue,
  isChoiceAvailable,
  isDialogueGuestId,
  isDrunkenLevel,
  resolveChoiceText,
  resolvePromptText,
  resolveReaction,
  type DialogueChoice,
  type DialogueGuestId,
  type DialoguePrompt,
} from '../../src/app/data/dialogues.data';

function promptOf(id: DialogueGuestId): DialoguePrompt {
  const dialogue = getCharacterDialogue(id);

  if (!dialogue) {
    throw new Error(`Missing dialogue for ${id}`);
  }

  return dialogue.prompts[0];
}

function choiceOf(id: DialogueGuestId, choiceId: string): DialogueChoice {
  const choice = promptOf(id).choices.find(
    (candidate) => candidate.id === choiceId,
  );

  if (!choice) {
    throw new Error(`Missing choice ${choiceId} for ${id}`);
  }

  return choice;
}

describe('CHARACTER_DIALOGUES', () => {
  it('defines a conversation for Dénes, Jani and Robi', () => {
    expect(CHARACTER_DIALOGUES).toHaveLength(3);
    expect(CHARACTER_DIALOGUES.map((dialogue) => dialogue.characterId)).toEqual([
      'denes',
      'jani',
      'robi',
    ]);
    expect(CHARACTER_DIALOGUES.map((dialogue) => dialogue.name)).toEqual([
      'Dénes',
      'Jani',
      'Robi',
    ]);
    expect(DIALOGUES).toBe(CHARACTER_DIALOGUES);
  });

  it('gives every guest a question and at least three answer buttons', () => {
    for (const dialogue of CHARACTER_DIALOGUES) {
      expect(dialogue.prompts.length).toBeGreaterThan(0);

      const seenChoiceIds = new Set<string>();

      for (const prompt of dialogue.prompts) {
        expect(prompt.id.length).toBeGreaterThan(0);
        expect(prompt.text.length).toBeGreaterThan(0);
        expect(prompt.choices.length).toBeGreaterThanOrEqual(3);

        for (const choice of prompt.choices) {
          expect(choice.id.length).toBeGreaterThan(0);
          expect(choice.text.length).toBeGreaterThan(0);
          expect(choice.reaction.length).toBeGreaterThan(0);
          expect(seenChoiceIds.has(choice.id)).toBe(false);
          seenChoiceIds.add(choice.id);
        }
      }
    }
  });

  it('provides a drunken variant for every guest', () => {
    for (const dialogue of CHARACTER_DIALOGUES) {
      const hasDrunkenVariant = dialogue.prompts.some(
        (prompt) =>
          prompt.drunkenText !== undefined ||
          prompt.choices.some(
            (choice) =>
              choice.drunkenText !== undefined ||
              choice.drunkenReaction !== undefined ||
              choice.drunkenOnly === true,
          ),
      );

      expect(hasDrunkenVariant).toBe(true);
    }
  });

  it('only recognises the three dialogue guests', () => {
    expect(isDialogueGuestId('denes')).toBe(true);
    expect(isDialogueGuestId('jani')).toBe(true);
    expect(isDialogueGuestId('robi')).toBe(true);
    expect(isDialogueGuestId('kata')).toBe(false);
    expect(isDialogueGuestId('csaba')).toBe(false);
    expect(isDialogueGuestId(null)).toBe(false);
    expect(isDialogueGuestId(undefined)).toBe(false);
  });

  it('looks up dialogues by character id', () => {
    expect(getCharacterDialogue('jani')?.name).toBe('Jani');
    expect(getCharacterDialogue('kata')).toBeUndefined();
    expect(getCharacterDialogue('nobody')).toBeUndefined();
  });
});

describe('drunkenness threshold', () => {
  it('switches above 0.5 only', () => {
    expect(DRUNKEN_THRESHOLD).toBe(0.5);
    expect(isDrunkenLevel(0)).toBe(false);
    expect(isDrunkenLevel(0.5)).toBe(false);
    expect(isDrunkenLevel(0.5001)).toBe(true);
    expect(isDrunkenLevel(1)).toBe(true);
    expect(isDrunkenLevel(Number.NaN)).toBe(false);
  });
});

describe('dialogue resolvers', () => {
  it('uses the drunken prompt text above the threshold', () => {
    const prompt = promptOf('denes');

    expect(resolvePromptText(prompt, false)).toBe(prompt.text);
    expect(resolvePromptText(prompt, true)).toBe(prompt.drunkenText);
  });

  it('uses the drunken answer label and reaction when available', () => {
    const choice = choiceOf('denes', 'denes-second-office');

    expect(resolveChoiceText(choice, false)).toBe(choice.text);
    expect(resolveChoiceText(choice, true)).toBe(choice.drunkenText);
    expect(resolveReaction(choice, false)).toBe(choice.reaction);
    expect(resolveReaction(choice, true)).toBe(choice.drunkenReaction);
  });

  it('falls back to the sober text when a drunken variant is missing', () => {
    const choice = choiceOf('jani', 'jani-just-listen');

    expect(resolveChoiceText(choice, true)).toBe(choice.text);
  });

  it('offers drunken-only answers only while drunk', () => {
    const choice = choiceOf('robi', 'robi-three-bars');

    expect(isChoiceAvailable(choice, false)).toBe(false);
    expect(isChoiceAvailable(choice, true)).toBe(true);
  });
});
