import type { CharacterId } from '../core/pub-scene.models';

/**
 * The three regulars Csaba can have a branching conversation with. Kata keeps
 * her drink-ordering dialogue and Csaba is the player character, so neither is
 * part of this data set.
 */
export type DialogueGuestId = Extract<CharacterId, 'denes' | 'jani' | 'robi'>;

/** Above this level the drunken lines and options replace the sober ones. */
export const DRUNKEN_THRESHOLD = 0.5;

/** Alias kept for callers that prefer the shorter name. */
export const DRUNK_THRESHOLD = DRUNKEN_THRESHOLD;

export interface DialogueChoice {
  readonly id: string;
  /** Button label shown while Csaba is sober. */
  readonly text: string;
  /** Guest reaction to the sober label. */
  readonly reaction: string;
  /** Optional different button label shown while Csaba is drunk. */
  readonly drunkenText?: string;
  /** Optional different guest reaction shown while Csaba is drunk. */
  readonly drunkenReaction?: string;
  /** Only offered while Csaba is drunk (`drunkenness > 0.5`). */
  readonly drunkenOnly?: boolean;
}

export interface DialoguePrompt {
  readonly id: string;
  /** The guest's opening question while Csaba is sober. */
  readonly text: string;
  /** Optional drunken variant of the opening question. */
  readonly drunkenText?: string;
  readonly choices: readonly DialogueChoice[];
}

export interface CharacterDialogue {
  readonly characterId: DialogueGuestId;
  readonly name: string;
  readonly role: string;
  /**
   * Prompts are an array so additional conversation rounds can be added
   * without touching the service or the UI.
   */
  readonly prompts: readonly DialoguePrompt[];
}

export const CHARACTER_DIALOGUES: readonly CharacterDialogue[] = [
  {
    characterId: 'denes',
    name: 'Dénes',
    role: 'törzsvendég',
    prompts: [
      {
        id: 'denes-espresso',
        text: 'Csaba, megint itt ülsz? Azt hittem, ma a kávézóban dolgozol.',
        drunkenText:
          'Csaba, te megint itt? Már a szemed is úgy áll, mint aki elfelejtette, hol van.',
        choices: [
          {
            id: 'denes-second-office',
            text: 'A presszó a második irodám.',
            reaction:
              'Értem. Akkor legalább hozz egy tisztességes espressót, és ne a pultot bámuld.',
            drunkenText: 'A presszó az irodám, a sarok meg a hálószobám.',
            drunkenReaction:
              'Persze, a második irodád. A harmadik meg a sarok, ahol mindjárt elalszol.',
          },
          {
            id: 'denes-quick-coffee',
            text: 'Csak egy gyors kávéra jöttem.',
            reaction: 'Gyors kávé, lassú délután. Ismerem a műfajt.',
            drunkenReaction:
              'A gyors kávé nálad már rég lassú pálinkává vált, barátom.',
          },
          {
            id: 'denes-tease',
            text: 'És téged mi szél fújt ide?',
            reaction:
              'A jó társaság és a rossz kávé. Szerencsére a kettő itt mindig kéznél van.',
            drunkenText: 'Téged meg mi fújt ide? Mert engem a szag.',
            drunkenReaction:
              'A szél? Inkább a szag. Azt hittem, valaki pálinkát csapolt a pultnál.',
          },
          {
            id: 'denes-go-home',
            text: 'Szerintem ideje lenne hazamennünk.',
            reaction: 'Helyes. A következő kört már a saját konyhámban állom.',
            drunkenOnly: true,
            drunkenReaction:
              'Hazamenni? Én már azt sem tudom, melyik sarok az enyém. Menjünk.',
          },
        ],
      },
    ],
  },
  {
    characterId: 'jani',
    name: 'Jani',
    role: 'vendég',
    prompts: [
      {
        id: 'jani-reading',
        text: 'Csaba, olvastad már azt a cikket a falon? Azt írják, a kávé segít az emlékezésen.',
        drunkenText:
          'Csaba, te még tudsz olvasni? Mert nekem a falon lógó újság betűi már összefolynak.',
        choices: [
          {
            id: 'jani-palinka',
            text: 'Én inkább a pálinkában hiszek, mint a cikkekben.',
            reaction:
              'No igen, a pálinka legalább nem kér utólagos pontosítást. De azért vigyázz vele.',
            drunkenText: 'A pálinka a legjobb cikk, amit valaha olvastam.',
            drunkenReaction:
              'Én is így vagyok vele. Csak aztán ne felejtsd el, hol a szék.',
          },
          {
            id: 'jani-which-article',
            text: 'Melyik cikkre gondolsz pontosan?',
            reaction:
              'A Jobb oldali, a sárga keretes. Ott van a kávégép fölött, nem nehéz megtalálni.',
            drunkenReaction:
              'Hát... arra, amelyik ott van. Vagy ott volt tegnap. A színek már összemosódnak.',
          },
          {
            id: 'jani-just-listen',
            text: 'Ma inkább csak figyelek.',
            reaction:
              'Bölcs dolog. A legjobb beszélgetések néha csendben kezdődnek.',
            drunkenReaction:
              'Akkor figyelj, mert én most elmondom harmadszor is ugyanazt.',
          },
          {
            id: 'jani-lost-letters',
            text: 'A betűk most tényleg összefolynak.',
            reaction: 'Akkor pihenj egy kicsit. A könyv nem szalad el.',
            drunkenOnly: true,
            drunkenReaction:
              'Látod, erről beszélek. Tegyük le a könyvet, és nézzük meg, hol a kijárat.',
          },
        ],
      },
    ],
  },
  {
    characterId: 'robi',
    name: 'Robi',
    role: 'vendég',
    prompts: [
      {
        id: 'robi-corner-table',
        text: 'Csaba, láttad a meccset? A sarokasztalról egész másnak tűnik a játék.',
        drunkenText:
          'Csaba, hány sarokasztal van itt? Mert én most hármat látok, és mindegyik felém közelít.',
        choices: [
          {
            id: 'robi-bar-view',
            text: 'A sarokból csak a pult látszik rendesen.',
            reaction:
              'Na, azért nem véletlenül ülök ott. Innen mindenki elfér, és a sör is közelebb van.',
            drunkenText: 'A sarokból legalább a pult nem mozog.',
            drunkenReaction:
              'Nálam most minden mozog. A pult, a szék, még a csapos is. De igazad van.',
          },
          {
            id: 'robi-not-match',
            text: 'Ma nem a meccs a lényeg.',
            reaction:
              'Igazad van. A lényeg, hogy egy jó társaság mellett elteljen az este.',
            drunkenReaction:
              'A lényeg... a lényeg az, hogy még egy kört kérjünk, mielőtt elfelejtem.',
          },
          {
            id: 'robi-one-more',
            text: 'Még egy sört, és újranézzük a meccset.',
            reaction:
              'Ez a beszéd! De utána tényleg megnézzük, mert a második félidőt már nem szeretném kihagyni.',
            drunkenText: 'Még három sört, és újranézzük a meccset.',
            drunkenReaction:
              'Hármat? Végül is, a meccs úgyis megismétlik valamikor.',
          },
          {
            id: 'robi-three-bars',
            text: 'Szerintem mindkettőnknek elég volt.',
            reaction: 'Talán igazad van. Egy korty szódavíz, és indulhatunk.',
            drunkenOnly: true,
            drunkenReaction:
              'Elég? Még csak most kezdtem el érteni, miről beszélünk. De jó, egy szódavíz.',
          },
        ],
      },
    ],
  },
];

/** Alias for code that expects the shorter name. */
export const DIALOGUES = CHARACTER_DIALOGUES;

/** Convenience lookup when a caller already has a guest id. */
export const DIALOGUES_BY_CHARACTER: Readonly<
  Record<DialogueGuestId, CharacterDialogue>
> = {
  denes: CHARACTER_DIALOGUES[0],
  jani: CHARACTER_DIALOGUES[1],
  robi: CHARACTER_DIALOGUES[2],
};

const DIALOGUE_GUEST_IDS: readonly DialogueGuestId[] = ['denes', 'jani', 'robi'];

export function isDialogueGuestId(
  value: string | null | undefined,
): value is DialogueGuestId {
  return (
    value !== null &&
    value !== undefined &&
    DIALOGUE_GUEST_IDS.includes(value as DialogueGuestId)
  );
}

export function getCharacterDialogue(
  id: string | null | undefined,
  dialogues: readonly CharacterDialogue[] = CHARACTER_DIALOGUES,
): CharacterDialogue | undefined {
  if (!isDialogueGuestId(id)) {
    return undefined;
  }

  return dialogues.find((dialogue) => dialogue.characterId === id);
}

/**
 * `drunkenness > 0.5` switches the conversation into its drunken variant. The
 * strict comparison is intentional: exactly 0.5 still counts as sober.
 */
export function isDrunkenLevel(drunkenness: number): boolean {
  return Number.isFinite(drunkenness) && drunkenness > DRUNKEN_THRESHOLD;
}

export function resolvePromptText(
  prompt: DialoguePrompt,
  drunken: boolean,
): string {
  return drunken && prompt.drunkenText ? prompt.drunkenText : prompt.text;
}

export function isChoiceAvailable(
  choice: DialogueChoice,
  drunken: boolean,
): boolean {
  return !choice.drunkenOnly || drunken;
}

export function resolveChoiceText(
  choice: DialogueChoice,
  drunken: boolean,
): string {
  return drunken && choice.drunkenText ? choice.drunkenText : choice.text;
}

export function resolveReaction(
  choice: DialogueChoice,
  drunken: boolean,
): string {
  return drunken && choice.drunkenReaction
    ? choice.drunkenReaction
    : choice.reaction;
}
