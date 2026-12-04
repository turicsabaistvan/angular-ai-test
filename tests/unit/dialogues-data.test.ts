import { describe, expect, it } from 'vitest';
import {
  CHARACTER_DIALOGUES,
  DIALOGUES,
  DRUNKEN_THRESHOLD,
  getCharacterDialogue,
  getCharacterStartPrompt,
  getDialogueNode,
  getDialogueNodes,
  isChoiceAvailable,
  isDialogueGuestId,
  isDialogueRegularId,
  isDrunkenLevel,
  resolveChoiceNextNodeId,
  resolveChoiceText,
  resolvePromptLines,
  resolvePromptText,
  resolveReaction,
  type CharacterDialogue,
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

function allChoices(dialogue: CharacterDialogue): readonly DialogueChoice[] {
  return getDialogueNodes(dialogue).flatMap((node) => node.choices);
}

describe('CHARACTER_DIALOGUES', () => {
  it('defines a conversation for Kata, Dénes, Jani and Robi', () => {
    expect(CHARACTER_DIALOGUES).toHaveLength(4);
    expect(CHARACTER_DIALOGUES.map((dialogue) => dialogue.characterId)).toEqual([
      'kata',
      'denes',
      'jani',
      'robi',
    ]);
    expect(CHARACTER_DIALOGUES.map((dialogue) => dialogue.name)).toEqual([
      'Kata',
      'Dénes',
      'Jani',
      'Robi',
    ]);
    expect(DIALOGUES).toBe(CHARACTER_DIALOGUES);
  });

  it('gives every character several topics and 2–4 answer buttons per node', () => {
    for (const dialogue of CHARACTER_DIALOGUES) {
      expect(dialogue.prompts.length).toBeGreaterThanOrEqual(3);
      expect(getDialogueNodes(dialogue).length).toBeGreaterThan(
        dialogue.prompts.length,
      );

      for (const node of getDialogueNodes(dialogue)) {
        expect(node.id.length).toBeGreaterThan(0);
        expect(node.text.length).toBeGreaterThan(0);
        expect(node.choices.length).toBeGreaterThanOrEqual(2);
        expect(node.choices.length).toBeLessThanOrEqual(4);
      }

      for (const prompt of dialogue.prompts) {
        expect(prompt.choices.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('keeps every choice id unique inside a character', () => {
    for (const dialogue of CHARACTER_DIALOGUES) {
      const seenChoiceIds = new Set<string>();

      for (const choice of allChoices(dialogue)) {
        expect(choice.id.length).toBeGreaterThan(0);
        expect(choice.text.length).toBeGreaterThan(0);
        expect(choice.reaction.length).toBeGreaterThan(0);
        expect(seenChoiceIds.has(choice.id)).toBe(false);
        seenChoiceIds.add(choice.id);
      }
    }
  });

  it('turns every conversation into a multi-round tree', () => {
    for (const dialogue of CHARACTER_DIALOGUES) {
      const allNodes = getDialogueNodes(dialogue);
      const topicIds = new Set(dialogue.prompts.map((prompt) => prompt.id));
      const nodeIds = new Set(allNodes.map((node) => node.id));

      expect(topicIds.size).toBeGreaterThanOrEqual(3);
      expect(nodeIds.size).toBe(allNodes.length);
      expect(nodeIds.size).toBeGreaterThanOrEqual(8);

      const choicesWithNext = allChoices(dialogue).filter(
        (choice) => choice.nextNodeId !== undefined,
      );

      expect(choicesWithNext.length).toBeGreaterThanOrEqual(4);

      for (const choice of choicesWithNext) {
        expect(nodeIds.has(choice.nextNodeId as string)).toBe(true);
      }
    }
  });

  it('delivers several sentences per node in the compact dialogue bar', () => {
    for (const dialogue of CHARACTER_DIALOGUES) {
      const multiLineNodes = getDialogueNodes(dialogue).filter(
        (node) => (node.lines?.length ?? 0) >= 2,
      );

      expect(multiLineNodes.length).toBeGreaterThanOrEqual(8);
    }
  });

  it('provides a drunken variant for every character', () => {
    for (const dialogue of CHARACTER_DIALOGUES) {
      const hasDrunkenVariant = getDialogueNodes(dialogue).some(
        (node) =>
          node.drunkenText !== undefined ||
          node.drunkenLines !== undefined ||
          node.choices.some(
            (choice) =>
              choice.drunkenText !== undefined ||
              choice.drunkenReaction !== undefined ||
              choice.drunkenOnly === true,
          ),
      );

      expect(hasDrunkenVariant).toBe(true);
    }
  });

  it('only recognises the four dialogue characters', () => {
    expect(isDialogueGuestId('kata')).toBe(true);
    expect(isDialogueGuestId('denes')).toBe(true);
    expect(isDialogueGuestId('jani')).toBe(true);
    expect(isDialogueGuestId('robi')).toBe(true);
    expect(isDialogueGuestId('csaba')).toBe(false);
    expect(isDialogueGuestId(null)).toBe(false);
    expect(isDialogueGuestId(undefined)).toBe(false);
  });

  it('separates the regulars from the bartender', () => {
    expect(isDialogueRegularId('denes')).toBe(true);
    expect(isDialogueRegularId('jani')).toBe(true);
    expect(isDialogueRegularId('robi')).toBe(true);
    expect(isDialogueRegularId('kata')).toBe(false);
    expect(isDialogueRegularId('csaba')).toBe(false);
  });

  it('looks up dialogues and nodes by id', () => {
    const denes = getCharacterDialogue('denes');

    expect(getCharacterDialogue('jani')?.name).toBe('Jani');
    expect(getCharacterDialogue('kata')?.name).toBe('Kata');
    expect(getCharacterDialogue('nobody')).toBeUndefined();

    if (!denes) {
      throw new Error('Missing Dénes');
    }

    expect(getDialogueNode(denes, 'denes-espresso')?.id).toBe(
      'denes-espresso',
    );
    expect(getDialogueNode(denes, 'denes-espresso-folyt')?.id).toBe(
      'denes-espresso-folyt',
    );
    expect(getDialogueNode(denes, 'missing-node')).toBeUndefined();
    expect(getDialogueNode(null, 'denes-espresso')).toBeUndefined();
  });

  it('gives every character the pub personality from the issue', () => {
    const personalities = Object.fromEntries(
      CHARACTER_DIALOGUES.map((dialogue) => [
        dialogue.characterId,
        dialogue.personality,
      ]),
    );

    expect(personalities['kata']).toBe('kedves');
    expect(personalities['denes']).toBe('okoskodó');
    expect(personalities['jani']).toBe('vicces');
    expect(personalities['robi']).toBe('vicces');
  });

  it('keeps the new pub topics and drink references in the data', () => {
    const allText = CHARACTER_DIALOGUES.flatMap((dialogue) =>
      getDialogueNodes(dialogue).flatMap((node) => [
        node.text,
        ...(node.lines ?? []),
        ...node.choices.map((choice) => `${choice.text} ${choice.reaction}`),
      ]),
    ).join(' ');

    expect(getCharacterDialogue('kata')?.prompts.map((prompt) => prompt.id)).toContain(
      'kata-topic-udvozles',
    );
    expect(getCharacterDialogue('denes')?.prompts.map((prompt) => prompt.id)).toContain(
      'denes-topic-itallap',
    );
    expect(getCharacterDialogue('robi')?.prompts.map((prompt) => prompt.id)).toContain(
      'robi-topic-kocsmai-vicc',
    );
    expect(getCharacterDialogue('jani')?.prompts.map((prompt) => prompt.id)).toContain(
      'jani-topic-kocsma-vicc',
    );

    const lowerText = allText.toLowerCase();

    for (const drink of [
      'Unikum',
      'Gin',
      'Whisky',
      'Vodka',
      'Sör',
      'Fröccs',
      'Hubertus',
    ]) {
      expect(lowerText).toContain(drink.toLowerCase());
    }
  });

  it('rotates the opener so a returning guest tells a different story', () => {
    const denes = getCharacterDialogue('denes');

    const first = getCharacterStartPrompt(denes, 0);
    const second = getCharacterStartPrompt(denes, 1);
    const wrapped = getCharacterStartPrompt(denes, denes?.prompts.length ?? 0);

    expect(first?.id).toBe('denes-espresso');
    expect(second?.id).not.toBe(first?.id);
    expect(wrapped?.id).toBe(first?.id);
    expect(getCharacterStartPrompt(undefined, 0)).toBeUndefined();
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

  it('returns every line of a node and switches to the drunken lines', () => {
    const prompt = promptOf('denes');

    expect(resolvePromptLines(prompt, false)).toEqual(prompt.lines);
    expect(resolvePromptLines(prompt, false).length).toBeGreaterThan(1);
    expect(resolvePromptLines(prompt, true)).toEqual(prompt.drunkenLines);
  });

  it('falls back to a single line when a node stores only text', () => {
    const prompt: DialoguePrompt = {
      id: 'single-line',
      text: 'Egyetlen mondat.',
      choices: [],
    };

    expect(resolvePromptLines(prompt, false)).toEqual(['Egyetlen mondat.']);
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

  it('exposes the next node of an answer', () => {
    const choice = choiceOf('denes', 'denes-second-office');

    expect(resolveChoiceNextNodeId(choice, false)).toBe(
      'denes-espresso-folyt',
    );
    expect(choiceOf('denes', 'denes-go-home').nextNodeId).toBe(
      'denes-haza-folyt',
    );
  });
});
