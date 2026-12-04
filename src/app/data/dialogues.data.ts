import type { CharacterId } from '../core/pub-scene.models';

/**
 * Everyone Csaba can have a conversation with at the Gránit presszó. Kata is
 * the bartender and still serves the drinks, but she also has her own
 * multi-round bar chat. Dénes, Jani and Robi are the three regulars.
 */
export type DialogueGuestId = Extract<
  CharacterId,
  'kata' | 'denes' | 'jani' | 'robi'
>;

/** The three regulars who get the standalone branching dialogue panel. */
export type DialogueRegularId = Extract<
  DialogueGuestId,
  'denes' | 'jani' | 'robi'
>;

/** Above this level the drunken lines and options replace the sober ones. */
export const DRUNKEN_THRESHOLD = 0.5;

/** Alias kept for callers that prefer the shorter name. */
export const DRUNK_THRESHOLD = DRUNKEN_THRESHOLD;

/** How many lines of a node are visible when it first opens. */
export const INITIAL_VISIBLE_LINES = 1;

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
  /**
   * Conversation node this answer leads to. When present the player can step
   * the conversation forward after reading the reaction; when absent the
   * branch ends and the guest can be asked about another topic.
   */
  readonly nextNodeId?: string;
  /** Drunken alternative for {@link nextNodeId}, chosen above the threshold. */
  readonly drunkenNextNodeId?: string;
}

export interface DialoguePrompt {
  readonly id: string;
  /** First line of the node, kept for simple callers and tests. */
  readonly text: string;
  /** Optional drunken variant of {@link text}. */
  readonly drunkenText?: string;
  /**
   * Multi-sentence delivery. A node can hold several lines; the dialogue box
   * reveals them one at a time in the compact bottom bar so the 3D scene stays
   * visible.
   */
  readonly lines?: readonly string[];
  /** Drunken alternative for {@link lines}. */
  readonly drunkenLines?: readonly string[];
  readonly choices: readonly DialogueChoice[];
  /** Short human-readable topic label, handy for debugging and tests. */
  readonly topic?: string;
}

/** The pub persona each regular plays in every conversation. */
export type CharacterPersonality =
  | 'kedves'
  | 'okoskodó'
  | 'vicces';

export interface CharacterDialogue {
  readonly characterId: DialogueGuestId;
  readonly name: string;
  readonly role: string;
  /** Kata is kind, Dénes a know-it-all, Robi and Jani are the jokers. */
  readonly personality: CharacterPersonality;
  /**
   * Conversation openers. Re-opening a character walks to the next prompt in
   * the list, so the same regular never greets Csaba twice with the same story.
   */
  readonly prompts: readonly DialoguePrompt[];
  /** Continuation nodes reached through `DialogueChoice.nextNodeId`. */
  readonly nodes?: readonly DialoguePrompt[];
}

export const CHARACTER_DIALOGUES: readonly CharacterDialogue[] = [
  {
    characterId: 'kata',
    name: 'Kata',
    role: 'csapos',
    personality: 'kedves',
    prompts: [
      {
        id: 'kata-topic-pult',
        topic: 'A pult titkai',
        text: 'Mit iszik, Csaba? A pultnál mindig akad egy hely, még ha a könyökömnek nem is tetszik.',
        lines: [
          'Mit iszik, Csaba? A pultnál mindig akad egy hely, még ha a könyökömnek nem is tetszik.',
          'Ma reggel a sörcsap úgy köpött, mintha politikai véleménye lenne: először hab, aztán semmi, végül a szemembe.',
          'Aztán rájöttem, hogy csak a nyomás rossz, nem a világ. De azért a világot is megkérdeztem.',
        ],
        drunkenText:
          'Mit iszik, Csaba? Ne bámuld azt a csapot, attól nem lesz tele a pohár, én meg pláne nem.',
        drunkenLines: [
          'Mit iszik, Csaba? Ne bámuld azt a csapot, attól nem lesz tele a pohár, én meg pláne nem.',
          'A sörcsap ma megint harcolt velem. Vesztettem. A sört viszont megnyertem: ott van a padlón.',
          'Ha még egyet rendelsz, azt már nem én csapolom, hanem a gravitáció.',
        ],
        choices: [
          {
            id: 'kata-pult-foam',
            text: 'Miért habzik ennyire minden sör, mintha szappannal mosnád a poharat?',
            reaction:
              'Mert a sörnek is lehet véleménye. Ha túl melegen jön, habzik, mint Dénes, amikor meghallja, hogy elfogyott a rántott hús.',
            drunkenText: 'A sör azért habzik, mert rám néz, és megijed.',
            drunkenReaction:
              'A sör azért habzik, mert rám néz, és megijed. Vagy én nézek rá úgy, hogy megijed. A lényeg, hogy nem az én hibám.',
            nextNodeId: 'kata-pult-folyt',
          },
          {
            id: 'kata-pult-denes',
            text: 'Dénes megint a pultot törölgeti, mintha az lenne a második műszaka?',
            reaction:
              'Dénes szerint a pult törlése olyan, mint a jóga: lassít, nyugtat, és közben mindenki láthatja, hogy dolgozik. Ő legalább hisz benne.',
            drunkenText: 'Dénes azt hiszi, a pult a barátja. Lehet, hogy igaza van.',
            drunkenReaction:
              'Dénes azt hiszi, a pult a barátja. Lehet, hogy igaza van, mert engem már nem nagyon hallgat meg senki.',
            nextNodeId: 'kata-pult-denes-folyt',
          },
          {
            id: 'kata-pult-korty',
            text: 'Egy kortyot sem kérek, csak beszélgessünk egy kicsit.',
            reaction:
              'Ritka vendég, aki fizetés nélkül is hajlandó itt maradni. Na jó, mesélek valamit a pult alatti világról.',
            nextNodeId: 'kata-pult-nyugalom',
          },
          {
            id: 'kata-pult-sor',
            text: 'Egy sört, és ne filozofálj.',
            reaction:
              'Rendben, egy sört. A filozófiát ingyen adom, de a sört ki kell fizetni. Ez a ház üzletpolitikája.',
            drunkenReaction:
              'Rendben, egy sört. A filozófiát már úgyis elfelejtetted, a sört viszont hozom.',
          },
        ],
      },
      {
        id: 'kata-topic-konyha',
        topic: 'A konyha üzenete',
        text: 'Ha éhes vagy, ma pörkölt van. Ha nem vagy éhes, akkor is pörkölt van, csak kevesebb lelkesedéssel.',
        lines: [
          'Ha éhes vagy, ma pörkölt van. Ha nem vagy éhes, akkor is pörkölt van, csak kevesebb lelkesedéssel.',
          'Hajnal négykor kezdtem el főzni, mert a hagyma nem boldog, ha sietni kell.',
          'Aztán bejött Dénes, és megkérdezte, hogy a pörkölt tartalmaz-e bármit, ami a múlt hónapi fogadását idézi. Mondtam, hogy csak a sót.',
        ],
        drunkenText:
          'Ha éhes vagy, ma pörkölt van. Ha nem, akkor is van, de már azt sem emlékszem, melyik kondérban.',
        drunkenLines: [
          'Ha éhes vagy, ma pörkölt van. Ha nem, akkor is van, de már azt sem emlékszem, melyik kondérban.',
          'Hajnal négykor kezdtem főzni. Legalábbis a füst szerint. A hagyma most is itt lebeg valahol a plafon alatt.',
          'Aztán bejött Dénes, és megkérdezte, hogy a pörkölt tartalmaz-e bármit, ami a múlt hónapi fogadását idézi. Mondtam, hogy csak a bűntudatot.',
        ],
        choices: [
          {
            id: 'kata-konyha-porkolt',
            text: 'Milyen a pörkölt? A szag alapján akár történelmi jelentőségű is lehet.',
            reaction:
              'A pörkölt olyan, mint egy jó beszéd: lassan indul, aztán mindenkit a sarokba szorít. Hozok belőle egy kis kóstolót.',
            nextNodeId: 'kata-konyha-folyt',
          },
          {
            id: 'kata-konyha-rantott',
            text: 'Nincs rántott hús? Dénes szerint a rántott hús a barátság alapja.',
            reaction:
              'Dénes szerint a rántott hús a barátság és a külpolitika alapja is. Ma sajnos csak pörkölt van, de ettől még szerethetjük egymást.',
            nextNodeId: 'kata-konyha-folyt',
          },
          {
            id: 'kata-konyha-ments',
            text: 'Ki segített a konyhában?',
            reaction:
              'Jani felajánlotta, hogy megkóstolja az első adagot. Két órán keresztül kóstolta, majd közölte, hogy a leves túl folyékony. A pörkölt volt. Megettük.',
            drunkenText: 'Ki segített? Jani. Aztán a kutyának kellett telefonálni, hogy jöjjön elmosni a tányérokat.',
            drunkenReaction:
              'Ki segített? Jani. Aztán a kutyának kellett telefonálni, hogy jöjjön elmosni a tányérokat. A kutya nem jött, de a szomszéd igen, és ő legalább hozott kenyeret.',
            nextNodeId: 'kata-konyha-segely',
          },
          {
            id: 'kata-konyha-nem',
            text: 'Köszönöm, ma inkább csak innék valamit.',
            reaction:
              'Jó döntés. Az evéshez felelősség kell, az iváshoz csak egy tiszta pohár. A felelősséget későbbre ütemezzük.',
          },
        ],
      },
      {
        id: 'kata-topic-csapolas',
        topic: 'Fröccs és arányok',
        text: 'Csapolás közben az embernek sok ideje van gondolkodni. A fröccs arányairól például egész estig.',
        lines: [
          'Csapolás közben az embernek sok ideje van gondolkodni. A fröccs arányairól például egész estig.',
          'A fröccs nem ital, hanem életforma: egy kevés bor, egy kis szóda, és egy nagy adag önmagunkba vetett hit.',
          'A múlt héten valaki kérte, hogy félig bor legyen, félig szóda, de a poharat döntse 45 fokba. Kiborult. Mindkettő.',
        ],
        drunkenText:
          'Csapolás közben az embernek sok ideje van gondolkodni. Már csak arra emlékszem, hogy a fröccs valahogy fontos volt.',
        drunkenLines: [
          'Csapolás közben az embernek sok ideje van gondolkodni. Már csak arra emlékszem, hogy a fröccs valahogy fontos volt.',
          'A fröccs nem ital, hanem életforma. A szódától könnyebb leszel, a bortól bölcsebb. A másnaposságtól pedig költő.',
          'A múlt héten valaki kérte, hogy félig bor legyen, félig szóda, de a poharat döntse 45 fokba. Kiborult. Mindkettő. Veled is megtörténhet.',
        ],
        choices: [
          {
            id: 'kata-csapolas-arany',
            text: 'Melyik a legjobb fröccs?',
            reaction:
              'A legjobb fröccs az, amelyiket éppen a kezedbe nyomnak, miközben te mást tervezel. Van egy arany arányom, de csak akkor mondom el, ha nem írod le.',
            nextNodeId: 'kata-csapolas-folyt',
          },
          {
            id: 'kata-csapolas-bor',
            text: 'A boronál sokkal egyszerűbb a helyzet.',
            reaction:
              'A bor őszinte. Megmondja, hogy milyen évjárat, mennyi cukor és mennyi bánat van benne. A szóda csak hazudik, hogy könnyű.',
            drunkenText: 'A bor őszinte. A szóda hazudik. Én már mindkettővel összevesztem.',
            drunkenReaction:
              'A bor őszinte. A szóda hazudik. Én már mindkettővel összevesztem, és a poharak vették a legrosszabbul.',
            nextNodeId: 'kata-csapolas-folyt',
          },
          {
            id: 'kata-csapolas-viz',
            text: 'Inkább szódavizet kérek, tisztán.',
            reaction:
              'Tisztán? Bátor dolog. A szóda olyan, mint az őszinteség: rögtön kiderül, mennyire bírod.',
            nextNodeId: 'kata-csapolas-szodaviz',
          },
          {
            id: 'kata-csapolas-engedj',
            text: 'Akaratlanul is igazat adok neked.',
            reaction:
              'Ez a legjobb fajta igazság. Nem kell hozzá vita, csak egy csapos, aki elég ideig néz rád.',
          },
        ],
      },
      {
        id: 'kata-topic-sokat-iszol',
        topic: 'Ha Csaba sokat iszik',
        text: 'Csaba, az utolsó öt pohár után már a pult is dőlni látszik. Ez nem jó jel, mert a pult stabil.',
        lines: [
          'Csaba, az utolsó öt pohár után már a pult is dőlni látszik. Ez nem jó jel, mert a pult stabil.',
          'Én nem szólok bele, ki mennyit iszik, de ha a széket kétszer kell alád tolni, az már nem a szék hibája.',
          'Ha mégis folytatni akarod, előbb mondd meg a neved, lakcímed és azt, ki vigyen haza. A nevünket már tudjuk.',
        ],
        drunkenText:
          'Csaba, te már a pultot is három példányban látod. A középső az enyém, a szélsőket hagyd békén.',
        drunkenLines: [
          'Csaba, te már a pultot is három példányban látod. A középső az enyém, a szélsőket hagyd békén.',
          'Én nem szólok bele, ki mennyit iszik, de ha a széket kétszer kell alád tolni, az már nem a szék hibája, hanem a gravitációé.',
          'Ha mégis folytatni akarod, előbb mondd meg a neved, lakcímed és azt, ki vigyen haza. A nevünket már tudjuk, a többit is sejtjük.',
        ],
        choices: [
          {
            id: 'kata-sokat-meg',
            text: 'Még egy kört, Kata. A világ úgyis holnap áll össze.',
            reaction:
              'A világ holnap is összeáll, de a fejedről nem biztos, hogy ugyanezt elmondhatjuk. Egy kört adok, aztán egy pohár víz jön kötelezően.',
            nextNodeId: 'kata-sokat-folyt',
          },
          {
            id: 'kata-sokat-szoda',
            text: 'Igazad van, most egy szódavíz jön.',
            reaction:
              'Látod, ez a felnőtt beszélgetés. A szódavíz nem csodaszer, de legalább nem hazudik a tükörnek.',
            nextNodeId: 'kata-sokat-szodaviz',
          },
          {
            id: 'kata-sokat-vallal',
            text: 'Én bírom. A csaposok mindig túloznak.',
            reaction:
              'A csaposok nem túloznak, csak korábban látják a végét, mint a vendég. De te vagy a főszereplő, úgyhogy tiéd a döntés.',
            drunkenOnly: true,
            drunkenText: 'Én bírom, csak a padló mozog alattam.',
            drunkenReaction:
              'A padló nem mozog, Csaba. Te mozogsz rajta. De ezt most tényleg nem azért mondom, hogy elrontsam a bulit.',
            nextNodeId: 'kata-sokat-folyt',
          },
          {
            id: 'kata-sokat-haza',
            text: 'Rendben, talán tényleg ideje hazamenni.',
            reaction:
              'Ez a legjobb mondat, amit ma hallottam tőled. A következő sört már a saját hűtődben keresd, ott legalább nem én mosom el.',
          },
        ],
      },
      {
        id: 'kata-topic-udvozles',
        topic: 'Kedves kocsmai fogadtatás',
        text: 'Isten hozott a Gránitban, Csaba! Az itallap a pultra van írva, a jókedv pedig ingyen jár.',
        lines: [
          'Isten hozott a Gránitban, Csaba! Az itallap a pultra van írva, a jókedv pedig ingyen jár.',
          'Ha nem tudod, mit válassz, kérdezz nyugodtan. Én nem sietek, a sör pedig addig hűvös marad, amíg meg nem beszéljük.',
          'A törzsvendégek közül Dénes okoskodik, Robi és Jani meg viccelődik. Te csak ülj le, és érezd jól magad nálunk.',
        ],
        drunkenText:
          'Isten hozott, Csaba! Az itallap ma kicsit táncol a szemed előtt, de nyugodtan kérdezz, én türelmes csapos vagyok.',
        drunkenLines: [
          'Isten hozott, Csaba! Az itallap ma kicsit táncol a szemed előtt, de nyugodtan kérdezz, én türelmes csapos vagyok.',
          'Ha nem tudod, mit válassz, mondd csak azt, mihez van kedved: valami keserűhöz, valami erőshez vagy csak egy kisfröccshöz.',
          'A többiek megint a sarokban nevetnek, de ígérem, rajtad nem fognak. Legfeljebb a következő körön.',
        ],
        choices: [
          {
            id: 'kata-udvozles-unikum',
            text: 'Köszönöm, Kata. Egy Unikumot kérek, ha már itt vagyok.',
            reaction:
              'Hozom. Unikumot csak lassan, apró kortyokban, mert ez a likőr nem siet, és téged sem enged sietni.',
          },
          {
            id: 'kata-udvozles-hubertus',
            text: 'Milyen a Hubertus? Még soha nem kóstoltam.',
            reaction:
              'Erdei fűszerek, egy kis melegség, és egy olyan utóíz, ami alapján az ember elhiszi, hogy túlélte a napot. Kóstold meg, nem fogsz csalódni.',
          },
          {
            id: 'kata-udvozles-kedes',
            text: 'Kedves vagy, ahogy mindig.',
            reaction:
              'Jó vendéghez jó csapos jár. Ez nem üzleti számítás, csak egyszerű kocsmai szabály.',
          },
          {
            id: 'kata-udvozles-torzs',
            text: 'Kik a mai törzsvendégek?',
            reaction:
              'Dénes a pult mellett okoskodik, Robi a sarokasztalnál viccel, Jani pedig mindenkinek mesél. Ha hozzájuk szólsz, figyelj oda: a jó kocsmai sztori mindig kétszer annyit ér, mint a hivatalos hír.',
          },
        ],
      },
    ],
    nodes: [
      {
        id: 'kata-pult-folyt',
        topic: 'A csap nyomása',
        text: 'A csap nyomása olyan, mint a jó kapcsolat: ha túl erősen szorítod, minden a szemedbe fröccsen.',
        lines: [
          'A csap nyomása olyan, mint a jó kapcsolat: ha túl erősen szorítod, minden a szemedbe fröccsen.',
          'Az új hordót mindig lassan kell felnyitni. Ezt a szabályt én találtam ki, miután egyszer a plafonig söröztem a pultot.',
          'Azóta itt a plafonon van egy folt. A vendégek azt hiszik, művészet. Én hagyom, hogy higgyék.',
        ],
        drunkenText:
          'A csap nyomása olyan, mint a jó kapcsolat: ha túl erősen szorítod, a sör a plafonon köt ki. Ezt tapasztalatból mondom.',
        drunkenLines: [
          'A csap nyomása olyan, mint a jó kapcsolat: ha túl erősen szorítod, a sör a plafonon köt ki. Ezt tapasztalatból mondom.',
          'Az új hordót lassan kell felnyitni. Ezt a szabályt én találtam ki, miután egyszer a plafonig söröztem a pultot, és a plafon nem kért elnézést.',
          'Az a folt ott fent nem művészet. Bár ha valaki megkérdezi, azt mondom, hogy az. A kortárs művészetben bármi eladható.',
        ],
        choices: [
          {
            id: 'kata-pult-folyt-hab',
            text: 'Akkor a hab a plafonról származik?',
            reaction:
              'A hab onnan származik, hogy a csapot nem szabad sürgetni. Ha sürgeted, ő is sürget, csak rossz irányba.',
            nextNodeId: 'kata-pult-nyugalom',
          },
          {
            id: 'kata-pult-folyt-szoda',
            text: 'Most már értem, miért iszik mindenki szódát.',
            reaction:
              'A szóda azért népszerű, mert nem tud a plafonra menni. Legalábbis eddig még senkitől nem láttam olyat, aki megpróbálta volna.',
          },
          {
            id: 'kata-pult-folyt-uj',
            text: 'Kérek egy újra csapolt sört, és hagyjuk a plafont a művészettörténészekre.',
            reaction:
              'Bölcs döntés. A plafon marad, te kapod a sört. Mindenki nyer, kivéve a művészettörténészeket.',
          },
        ],
      },
      {
        id: 'kata-pult-denes-folyt',
        topic: 'Dénes és a törlőkendő',
        text: 'Dénes háromféle törlőkendőt hord magánál. Szerinte ez nem megszállottság, hanem életmód.',
        lines: [
          'Dénes háromféle törlőkendőt hord magánál. Szerinte ez nem megszállottság, hanem életmód.',
          'A sárgát a régi foltokra, a zöldet az új foltokra, a pirosat pedig arra az esetre használja, ha valaki megkérdezi, miért van nála háromfajta törlőkendő.',
          'A pirosat még soha nem láttam. Lehet, hogy csak a titkait törli vele.',
        ],
        choices: [
          {
            id: 'kata-pult-denes-folyt-kerd',
            text: 'Szerinted a pirosat mire tartogatja?',
            reaction:
              'A piros az érzelmeké. Ha egyszer valaki igazán meghatja, előveszi, és megtörli a pultot. Nem a szemét. A pultot.',
            nextNodeId: 'kata-pult-nyugalom',
          },
          {
            id: 'kata-pult-denes-folyt-enged',
            text: 'Hagyd, hadd törölgessen. Nekem is van valami hülyeségem.',
            reaction:
              'Mindannyiunknak van. Az enyém az, hogy közben mesélek a csapokról. A tiedet inkább nem kérdezem meg, mert lehet, hogy hosszabb, mint a műszakom.',
          },
        ],
      },
      {
        id: 'kata-pult-nyugalom',
        topic: 'A pult alatti világ',
        text: 'A pult alatt külön világ van. Ott találta meg a múlt héten a törölközőt, egy fél zsemlét és egy emléket, amiről nem tudom, kié.',
        lines: [
          'A pult alatt külön világ van. Ott találta meg a múlt héten a törölközőt, egy fél zsemlét és egy emléket, amiről nem tudom, kié.',
          'Az emlék egy cetli volt: „Csaba, ne felejtsd el hazavinni a kulcsot.” A kulcsot nem találtuk meg, a cetlit azóta is őrzöm.',
          'Ha egyszer nagyon józan leszel, és nem találod a kulcsodat, tudod, kihez fordulj. Hozzám, de előbb fizess.',
        ],
        drunkenText:
          'A pult alatt külön világ van. Ott lakik a kulcsod, a zsemléd és annak a lánynak a telefonszáma, akit tavaly elfelejtettél felhívni.',
        drunkenLines: [
          'A pult alatt külön világ van. Ott lakik a kulcsod, a zsemléd és annak a lánynak a telefonszáma, akit tavaly elfelejtettél felhívni.',
          'Az emlék egy cetli volt: „Csaba, ne felejtsd el hazavinni a kulcsot.” A kulcsot nem találtuk meg, de a cetlit azóta is őrzöm, mert szép kézírásod van.',
          'Ha egyszer nagyon józan leszel, és nem találod a kulcsodat, tudod, kihez fordulj. Hozzám, de előbb fizess. A kulcsot utána is csak kölcsön adom.',
        ],
        choices: [
          {
            id: 'kata-pult-nyugalom-keres',
            text: 'Most komolyan: hol a kulcsom?',
            reaction:
              'A kulcsod a harmadik pohár alatt van, de csak akkor vedd el, ha megígéred, hogy nem vezetsz. A pohár alatti világ nem ismer kifogásokat.',
          },
          {
            id: 'kata-pult-nyugalom-uj',
            text: 'Mesélj még a pult alatti emlékekről.',
            reaction:
              'Egyszer találtam egy fényképet, amin hárman nevettek. Nem tudtam, kik, de úgy döntöttem, hogy boldogok voltak. Azóta sem dobom ki.',
            nextNodeId: 'kata-pult-enek',
          },
        ],
      },
      {
        id: 'kata-pult-enek',
        topic: 'Ki énekelt a pultnál',
        text: 'Azt kérdezted, ki szokta elénekelni a Himnuszt? Robi. Mindig a második kör után, amikor még hiszi, hogy jó hangja van.',
        lines: [
          'Azt kérdezted, ki szokta elénekelni a Himnuszt? Robi. Mindig a második kör után, amikor még hiszi, hogy jó hangja van.',
          'Dénes ilyenkor feláll, és úgy tesz, mintha karmester lenne. Jani pedig elkezdi elemezni a szöveget, ami általában megmenti az estét.',
          'Én csak töltök. A csapos dolga, hogy a zene alatt is biztos kézzel tartsa a poharat. És hogy ne nevessen túl hangosan.',
        ],
        drunkenText:
          'Ki énekelt? Robi. Mindig a második kör után, amikor már mindenki azt hiszi, hogy jó hangja van, de leginkább ő.',
        drunkenLines: [
          'Ki énekelt? Robi. Mindig a második kör után, amikor már mindenki azt hiszi, hogy jó hangja van, de leginkább ő.',
          'Dénes ilyenkor feláll, és úgy tesz, mintha karmester lenne. Jani elemzi a szöveget, én pedig a menekülési útvonalat.',
          'A csapos dolga, hogy a zene alatt is biztos kézzel tartsa a poharat. És hogy ne nevessen túl hangosan. Ez utóbbi ma nem sikerül.',
        ],
        choices: [
          {
            id: 'kata-pult-enek-duet',
            text: 'Legközelebb én is beszállok, ha Robi énekel.',
            reaction:
              'Akkor előre sajnálom a szomszédokat. De legalább lesz, aki tartja a ritmust. Robi nem fogja.',
          },
          {
            id: 'kata-pult-enek-vedd',
            text: 'Inkább rendelek még egy szódát, és hagyom, hogy a zene menjen.',
            reaction:
              'Ez a legbölcsebb mondat ma este. A zene elmúlik, a szóda marad, és holnap mindketten emlékezni fogunk rá. Talán.',
          },
        ],
      },
      {
        id: 'kata-konyha-folyt',
        topic: 'A pörkölt titka',
        text: 'A pörkölt titka a türelem. A második titka, hogy ha valaki sokat kérdez, azt mondom, hogy a titok a paprika.',
        lines: [
          'A pörkölt titka a türelem. A második titka, hogy ha valaki sokat kérdez, azt mondom, hogy a titok a paprika.',
          'A harmadik titok, hogy a hagymát nem kell sajnálni. Ha sajnálod, visszaköszön neked a levesben, és kérdezősködni kezd.',
          'Dénes egyszer azt mondta, hogy az én pörköltem olyan, mint egy jó bűnügyi regény: lassan indul, de a végére mindenki éhes lesz.',
        ],
        drunkenText:
          'A pörkölt titka a türelem. A második titka, hogy már nem emlékszem, mennyi paprika ment bele, de a színe bizalomgerjesztő.',
        drunkenLines: [
          'A pörkölt titka a türelem. A második titka, hogy már nem emlékszem, mennyi paprika ment bele, de a színe bizalomgerjesztő.',
          'A hagymát nem kell sajnálni. Ha sajnálod, visszaköszön neked a levesben, és kérdezősködni kezd. Ma este már kérdezett.',
          'Dénes szerint az én pörköltem olyan, mint egy jó bűnügyi regény: lassan indul, de a végére mindenki éhes lesz. Szerintem csak éhes volt.',
        ],
        choices: [
          {
            id: 'kata-konyha-folyt-paprika',
            text: 'Akkor a paprika a lényeg?',
            reaction:
              'A paprika a hangulat. A hús a cselekmény. A hagyma pedig a rejtély, amit senki nem fejt meg, de mindenki megírja róla a véleményét.',
            nextNodeId: 'kata-konyha-segely',
          },
          {
            id: 'kata-konyha-folyt-kerj',
            text: 'Kérek egy adagot, és ha Dénes kérdez, mondd, hogy a véletlen műve.',
            reaction:
              'Rendben. Ha Dénes kérdez, azt mondom, hogy a véletlen műve, és hogy a pörkölt magától főzött. Ő el fogja hinni, mert szereti a rendet.',
          },
        ],
      },
      {
        id: 'kata-konyha-segely',
        topic: 'Jani kóstolója',
        text: 'Jani kóstolója egy külön műfaj. Először mindig megkérdezi, mi van benne, aztán megmondja, mi hiányzik belőle, aztán kér még.',
        lines: [
          'Jani kóstolója egy külön műfaj. Először mindig megkérdezi, mi van benne, aztán megmondja, mi hiányzik belőle, aztán kér még.',
          'A múlt héten azt mondta, hogy a pörkölt „filozófiailag gazdag, de textúrálisan bizonytalan”. Adtam neki egy kanalat, és onnantól minden rendben volt.',
          'Azt hiszem, ő csak azt szereti, ha valaki meghallgatja. A pörkölt csak ürügy. A kanál pedig eszköz.',
        ],
        drunkenText:
          'Jani kóstolója egy külön műfaj. A múlt héten azt mondta, hogy a pörkölt filozófiailag gazdag, de textúrálisan bizonytalan. Adtam neki egy kanalat, és onnantól minden rendben volt.',
        choices: [
          {
            id: 'kata-konyha-segely-egyetert',
            text: 'Jani igazából mindenkivel csak beszélgetni akar.',
            reaction:
              'Pontosan. A pörkölt, a bor, a cikkek, a betűk: mind csak ürügy. Ha meghallgatod, ő már a legjobb vacsoráját eszi, akár van pörkölt, akár nincs.',
          },
          {
            id: 'kata-konyha-segely-ujra',
            text: 'Akkor legközelebb ketten kóstoljuk meg. Hozok egy kanalat.',
            reaction:
              'Két kanál, egy kondér, és egy csomó vélemény. Ez a Gránit presszó gasztronómiai bizottsága. A jegyzőkönyvet Jani vezeti.',
          },
        ],
      },
      {
        id: 'kata-csapolas-folyt',
        topic: 'Az arany arány',
        text: 'Az én arany arányom: két rész bor, egy rész szóda, egy rész csend. Utóbbi nélkül csak locsogás az egész.',
        lines: [
          'Az én arany arányom: két rész bor, egy rész szóda, egy rész csend. Utóbbi nélkül csak locsogás az egész.',
          'A csendet nem lehet csapolni, ezért ingyen van. De csak akkor működik, ha mindenki elfogadja, hogy néha nem kell beszélni.',
          'Robi ezt úgy értelmezi, hogy ilyenkor lehet a legjobban ordítani a meccs miatt. A csend nálunk rugalmas fogalom.',
        ],
        choices: [
          {
            id: 'kata-csapolas-folyt-csend',
            text: 'Nekem pont a csend hiányzott, amikor beléptem.',
            reaction:
              'Akkor jó helyen vagy. Itt a csend is csak addig tart, amíg valaki meg nem kérdezi, hogy miért csend van. Aztán általában Dénes válaszol.',
            nextNodeId: 'kata-csapolas-szodaviz',
          },
          {
            id: 'kata-csapolas-folyt-kostolo',
            text: 'Kérek egy pohárral az arany arányból.',
            reaction:
              'Az arany arányból csak egy pohár van, mert a második már nem arány, hanem döntés. De neked megadom, mert ma jól bírtad a beszélgetést.',
          },
        ],
      },
      {
        id: 'kata-csapolas-szodaviz',
        topic: 'A szóda őszintesége',
        text: 'A szódavíz az egyetlen ital, ami nem ígér többet annál, mint amit ad: buborékot, semmit, és egy kis mosolyt.',
        lines: [
          'A szódavíz az egyetlen ital, ami nem ígér többet annál, mint amit ad: buborékot, semmit, és egy kis mosolyt.',
          'Ha valaki azt mondja, hogy a szóda unalmas, mindig megkérdezem, hogy nézett-e már bele egy pohárba, amikor éppen boldog volt.',
          'A buborékok nem hazudnak. Felszállnak, és ennyi. A legtöbb ember ennél többre vágyik, pedig ez is elég lenne.',
        ],
       choices: [
          {
            id: 'kata-csapolas-szodaviz-igaz',
            text: 'Ez meglepően mély volt egy szódavíztől.',
            reaction:
              'A szóda nem mély, csak tiszta. A mélységet te hoztad, Csaba. Én csak adtam hozzá egy szívószálat.',
          },
          {
            id: 'kata-csapolas-szodaviz-meg',
            text: 'Kérek még egy szódát, és folytasd, kérlek.',
            reaction:
              'Második szóda, második őszinteség. Ha így folytatjuk, este végére kiderül, hogy a presszó a világ legkomolyabb filozófiai intézete.',
            nextNodeId: 'kata-sokat-szodaviz',
          },
        ],
      },
      {
        id: 'kata-sokat-szodaviz',
        topic: 'A szóda és a holnap',
        text: 'A szódavíz nem csodaszer, de legalább nem hazudik a tükörnek. Holnap ez lesz a legjobb barátod.',
        lines: [
          'A szódavíz nem csodaszer, de legalább nem hazudik a tükörnek. Holnap ez lesz a legjobb barátod.',
          'Igyál meg egy pohárral, és közben gondolj arra, hogy a holnap nem ellenség. Csak olyan ember, aki korán kel, és mindent számon kér.',
          'Ha reggel mégis haragudni akarsz valakire, engem hívj. A csapos mindig ott van, ahol a bűntudat először megjelenik.',
        ],
        drunkenText:
          'A szódavíz nem csodaszer, de legalább nem hazudik a tükörnek. Holnap ez lesz az egyetlen barátod, aki nem kérdez semmit.',
        drunkenLines: [
          'A szódavíz nem csodaszer, de legalább nem hazudik a tükörnek. Holnap ez lesz az egyetlen barátod, aki nem kérdez semmit.',
          'Igyál meg egy pohárral, és közben gondolj arra, hogy a holnap nem ellenség. Csak olyan ember, aki korán kel, és mindent számon kér, még azt is, amit nem is tettél.',
          'Ha reggel mégis haragudni akarsz valakire, engem hívj. A csapos mindig ott van, ahol a bűntudat először megjelenik. Nálam legalább van kávé is.',
        ],
        choices: [
          {
            id: 'kata-sokat-szodaviz-megiszom',
            text: 'Megiszom a szódát, és holnap jelentkezem.',
            reaction:
              'Ez a legjobb terv, amit ma hallottam. A holnap majd eldönti, hogy emlékszik-e rá, de a mai este már így is nyert.',
          },
          {
            id: 'kata-sokat-szodaviz-egyutt',
            text: 'Inkább maradok még, és meghallgatom a többit.',
            reaction:
              'Akkor még van egy témám. De csak addig, amíg a szóda tart. Utána már csak a víz marad, és a víz nem szeret ismételni.',
          },
        ],
      },
      {
        id: 'kata-sokat-folyt',
        topic: 'A következő kör',
        text: 'Jó, itt a következő kör. De mellette odateszem a vizet, és nem azért, mintha nem bíznék benned, hanem mert a víznek is jár egy hely a pulton.',
        lines: [
          'Jó, itt a következő kör. De mellette odateszem a vizet, és nem azért, mintha nem bíznék benned, hanem mert a víznek is jár egy hely a pulton.',
          'A víz az a csendes barát, aki nem kér sokat, de másnap emlékszik a nevedre. A sör az a hangos barát, aki mindent elfelejt.',
          'Ha reggel úgy ébredsz, hogy a szoba forog, ne engem hibáztass. A szoba is csak azt csinálja, amit tegnap este megbeszéltetek.',
        ],
        drunkenText:
          'Jó, itt a következő kör. Mellette a víz. A víz az én kémem, vigyáz rád, és jelent, ha túl sokáig nézed a lábadat.',
        drunkenLines: [
          'Jó, itt a következő kör. Mellette a víz. A víz az én kémem, vigyáz rád, és jelent, ha túl sokáig nézed a lábadat.',
          'A sör a hangos barát, aki mindent elfelejt. A víz a csendes barát, aki másnap emlékszik a nevedre. Neked most mindkettőre szükséged lesz.',
          'Ha reggel úgy ébredsz, hogy a szoba forog, ne engem hibáztass. A szoba is csak azt csinálja, amit tegnap este megbeszéltetek. Én csak a csapot kezeltem.',
        ],
        choices: [
          {
            id: 'kata-sokat-folyt-iger',
            text: 'Megígérem, hogy a víz után hazamegyek.',
            reaction:
              'Ezt hallom minden este, de ma először hiszem is el. Ha mégis maradnál, tudod, hol vagyok. A pult mögött, mint mindig.',
          },
          {
            id: 'kata-sokat-folyt-tanc',
            text: 'Előbb még egy tánc? A pult mellett is lehet.',
            reaction:
              'A pult mellett mindent lehet, kivéve a poharak feltörését. Ha vigyázol rájuk, én is vigyázok rád. De a zene most Robi fejében szól.',
            nextNodeId: 'kata-pult-enek',
          },
        ],
      },
    ],
  },
  {
    characterId: 'denes',
    name: 'Dénes',
    role: 'törzsvendég',
    personality: 'okoskodó',
    prompts: [
      {
        id: 'denes-espresso',
        topic: 'A második iroda',
        text: 'Csaba, megint itt ülsz? Azt hittem, ma a kávézóban dolgozol. Bár lehet, hogy a kávézó is azt hitte, ma te dolgozol.',
        lines: [
          'Csaba, megint itt ülsz? Azt hittem, ma a kávézóban dolgozol. Bár lehet, hogy a kávézó is azt hitte, ma te dolgozol.',
          'Nem mintha zavarna. Csak szeretem tudni, ki hol van, mert így legalább van miről beszélni, amikor a pincér nem jön.',
          'A múltkor is itt ültél nyitástól zárásig. Azt mondtad, hogy ez a második irodád. Az első iroda tud erről valamit?',
        ],
        drunkenText:
          'Csaba, te megint itt? Már a szemed is úgy áll, mint aki elfelejtette, hol van, és a teste még nem döntötte el, hogy követi-e.',
        drunkenLines: [
          'Csaba, te megint itt? Már a szemed is úgy áll, mint aki elfelejtette, hol van, és a teste még nem döntötte el, hogy követi-e.',
          'Nem mintha zavarna. Csak szeretem tudni, ki hol van, mert így legalább van miről beszélni, amikor a pult is elkezd mozogni.',
          'A múltkor is itt ültél nyitástól zárásig. Azt mondtad, hogy ez a második irodád. Az első iroda azóta keresőt adott ki rád.',
        ],
        choices: [
          {
            id: 'denes-second-office',
            text: 'A presszó a második irodám.',
            reaction:
              'Értem. Akkor legalább hozz egy tisztességes espressót, és ne a pultot bámuld. A jó irodában mindig van friss kávé és egy ember, aki tudja, hol a pótkulcs.',
            drunkenText: 'A presszó az irodám, a sarok meg a hálószobám.',
            drunkenReaction:
              'Persze, a második irodád. A harmadik meg a sarok, ahol mindjárt elalszol. A negyedikről inkább ne is beszéljünk.',
            nextNodeId: 'denes-espresso-folyt',
          },
          {
            id: 'denes-quick-coffee',
            text: 'Csak egy gyors kávéra jöttem.',
            reaction:
              'Gyors kávé, lassú délután. Ismerem a műfajt. A gyors kávéból általában lassú este lesz, főleg, ha közben valaki rákérdez, hogy kértél-e már szódát.',
            drunkenReaction:
              'A gyors kávé nálad már rég lassú pálinkává vált, barátom. De én nem ítélkezem, én csak a statisztikákat vezetem.',
            nextNodeId: 'denes-espresso-folyt',
          },
          {
            id: 'denes-tease',
            text: 'És téged mi szél fújt ide?',
            reaction:
              'A jó társaság és a rossz kávé. Szerencsére a kettő itt mindig kéznél van. Ha holnap is jövök, valószínűleg ugyanez lesz a válasz.',
            drunkenText: 'Téged meg mi fújt ide? Mert engem a szag.',
            drunkenReaction:
              'A szél? Inkább a szag. Azt hittem, valaki pálinkát csapolt a pultnál. Kiderült, hogy csak Kata beszélt a sörcsaphoz.',
            nextNodeId: 'denes-espresso-folyt',
          },
          {
            id: 'denes-go-home',
            text: 'Szerintem ideje lenne hazamennünk.',
            reaction: 'Helyes. A következő kört már a saját konyhámban állom.',
            drunkenOnly: true,
            drunkenReaction:
              'Hazamenni? Én már azt sem tudom, melyik sarok az enyém. Menjünk, mielőtt a presszó is hazaindul.',
            nextNodeId: 'denes-haza-folyt',
          },
        ],
      },
      {
        id: 'denes-befektetes',
        topic: 'Dénes befektetései',
        text: 'Képzeld, Csaba, találtam egy új befektetést. Egy pincében nevelnek galambokat, amelyek állítólag aranytojást tojnak.',
        lines: [
          'Képzeld, Csaba, találtam egy új befektetést. Egy pincében nevelnek galambokat, amelyek állítólag aranytojást tojnak.',
          'A férfi azt mondta, hogy a hozam három hónap alatt megduplázódik. A galambok ezt nem erősítették meg, mert nem voltak hajlandóak megszólalni.',
          'Aztán kiderült, hogy a pince a saját pincéje, a galambok pedig a szomszédé. De a prezentáció profi volt.',
        ],
        drunkenText:
          'Képzeld, Csaba, találtam egy új befektetést. Egy pincében galambok nevelnek pénzt. Vagy pénzt nevelnek galambokra. Valami ilyesmi.',
        drunkenLines: [
          'Képzeld, Csaba, találtam egy új befektetést. Egy pincében galambok nevelnek pénzt. Vagy pénzt nevelnek galambokra. Valami ilyesmi.',
          'A férfi azt mondta, hogy a hozam három hónap alatt megduplázódik. Én csak azt nem értem, hogy a galambok miért néztek rám olyan szomorúan.',
          'Aztán kiderült, hogy a pince a saját pincéje, a galambok pedig a szomszédé. De a prezentáció profi volt, és ez a lényeg.',
        ],
        choices: [
          {
            id: 'denes-befektetes-kerdes',
            text: 'És mennyit tettél bele?',
            reaction:
              'Csak annyit, amennyit a hűtőpénz takar. A feleségem szerint a hűtőpénz nem befektetésre való, hanem tejre. De a tej nem osztott osztalékot.',
            nextNodeId: 'denes-befektetes-folyt',
          },
          {
            id: 'denes-befektetes-galamb',
            text: 'Szerintem a galambok őszintébbek, mint a tanácsadó.',
            reaction:
              'Ezt én is észrevettem. A galamb legalább nem kér kávét a tárgyalás közben, és nem mondja, hogy a hozam csak papíron létezik. Mert nem tud beszélni.',
            drunkenText: 'A galambok legalább nem hazudnak. Csak búgnak, és az őszinteség egy fajtája.',
            drunkenReaction:
              'A galambok legalább nem hazudnak. Csak búgnak, és az őszinteség egy fajtája. A tanácsadó ezzel szemben még a hangját sem tudta hozni.',
            nextNodeId: 'denes-befektetes-folyt',
          },
          {
            id: 'denes-befektetes-nem',
            text: 'Dénes, ez az egész egy pince és három galamb.',
            reaction:
              'Pontosan. A részletekben rejlik az ördög. De legalább a pince száraz, a galambok élnek, és a prezentáció ingyen volt. Ez már majdnem nyereség.',
          },
        ],
      },
      {
        id: 'denes-tv',
        topic: 'A tévé és Robi',
        text: 'A tévé megint rosszul van beállítva. Robi szerint a szög a lényeg, én szerintem csak a távirányító van elrejtve előlünk.',
        lines: [
          'A tévé megint rosszul van beállítva. Robi szerint a szög a lényeg, én szerintem csak a távirányító van elrejtve előlünk.',
          'A múlt héten negyven percig vitatkoztunk azon, hogy a tévé jobbra vagy balra nézzen. Végül Kata megfordította, és mindenki megnyugodott.',
          'Azóta a meccs képe jó, de a tévé most a falat nézi. Robi szerint ez is egyfajta szög.',
        ],
        drunkenText:
          'A tévé megint rosszul van beállítva. Robi szerint a szög a lényeg, én szerintem már azt sem tudom, melyik tévét nézzük.',
        drunkenLines: [
          'A tévé megint rosszul van beállítva. Robi szerint a szög a lényeg, én szerintem már azt sem tudom, melyik tévét nézzük.',
          'A múlt héten negyven percig vitatkoztunk azon, hogy a tévé jobbra vagy balra nézzen. Végül Kata megfordította, és mindenki megnyugodott. Utána a tévé is megfordult.',
          'Azóta a meccs képe jó, de a tévé most a falat nézi. Robi szerint ez is egyfajta szög, és vitathatatlanul szögletes.',
        ],
        choices: [
          {
            id: 'denes-tv-rob',
            text: 'Robi mindig jobban ért a tévéhez, mint bárki.',
            reaction:
              'Robi mindenhez ért, amíg nem kell hozzá kábel. A kábelnél mindig megjegyzi, hogy ez nem az ő szakterülete, majd hozzátok egy másikat. Tíz perc múlva már kettő van a földön.',
            nextNodeId: 'denes-tv-folyt',
          },
          {
            id: 'denes-tv-kikapcsol',
            text: 'Kapcsoljuk ki, és beszélgessünk.',
            reaction:
              'Ez a legrégibb tévéműsor a világon. Négy ember, egy asztal, és a kérdés, hogy ki kezdte el a többieket kritizálni. Általában én.',
            nextNodeId: 'denes-tv-folyt',
          },
          {
            id: 'denes-tv-rob-fogad',
            text: 'Fogadjunk, hogy Robi tíz perc múlva a sörért megy.',
            reaction:
              'Ezt nem fogadom el, mert biztos vagyok benne. Robi söre olyan, mint a tévé: mindig van, és mindig jobban működik, ha nem ő állítja be.',
          },
        ],
      },
      {
        id: 'denes-haza',
        topic: 'Hazamenni',
        text: 'Az ember este mindig azt hiszi, hogy még van egy köre. Aztán rájön, hogy a kör már régen körbeért, és ő az egyetlen, aki még mindig azt hiszi.',
        lines: [
          'Az ember este mindig azt hiszi, hogy még van egy köre. Aztán rájön, hogy a kör már régen körbeért, és ő az egyetlen, aki még mindig azt hiszi.',
          'Én ezt a felismerést rendszerint a kabátomnál szoktam megélni. Ott állok, a kabát a kezemben, és hirtelen eszembe jut, hogy holnap van valami, amit nem akarok kihagyni.',
          'A legjobb döntés az, ha nem vitatkozunk a hajnali órákkal. A hajnal mindig nyer, és még csak nem is izzad.',
        ],
        drunkenText:
          'Az ember este mindig azt hiszi, hogy még van egy köre. Aztán rájön, hogy a kör már régen körbeért, és ő az egyetlen, aki még mindig a régi körben áll.',
        drunkenLines: [
          'Az ember este mindig azt hiszi, hogy még van egy köre. Aztán rájön, hogy a kör már régen körbeért, és ő az egyetlen, aki még mindig a régi körben áll.',
          'Én ezt a felismerést rendszerint a kabátomnál szoktam megélni. Ott állok, a kabát a kezemben, és hirtelen eszembe jut, hogy a kabát tulajdonképpen nem is az enyém.',
          'A legjobb döntés az, ha nem vitatkozunk a hajnali órákkal. A hajnal mindig nyer, és még csak nem is izzad. A kabát viszont holnapra megkerül.',
        ],
        choices: [
          {
            id: 'denes-haza-egyetert',
            text: 'Igazad van, menjünk. Ki fizet?',
            reaction:
              'Ez a legfontosabb kérdés, és mindig a legrosszabbkor jön. Fizessünk fele-fele, mint régen. Vagy ahogy Kata szereti: mindenki fizessen annyit, amennyit utána képes hasznosan felidézni.',
            nextNodeId: 'denes-haza-folyt',
          },
          {
            id: 'denes-haza-kabát',
            text: 'A kabátodat viszem, te csak a kaput találd meg.',
            reaction:
              'Köszönöm. A kaput általában megtalálom, a kulcsot már nehezebben. De a jó barát az, aki a kabátot is hozza, meg a kulcsot is emlékezetből.',
            nextNodeId: 'denes-haza-folyt',
          },
          {
            id: 'denes-haza-vitassuk',
            text: 'Még nem kell hazamenni, csak fél tizenkettő van.',
            reaction:
              'A fél tizenkettő az én időszámításomban már holnap. De elismerem, hogy a te órád szerint még csak most kezdődik a lényeg. Csak aztán ne a presszó kanapéján ébredj.',
          },
        ],
      },
      {
        id: 'denes-topic-itallap',
        topic: 'Az itallap tudománya',
        text: 'Csaba, az itallap nem véletlen sorrendben van. Minden italnak megvan a maga helye, csak a laikusok nem látják.',
        lines: [
          'Csaba, az itallap nem véletlen sorrendben van. Minden italnak megvan a maga helye, csak a laikusok nem látják.',
          'Az Unikumot például nem azért isszák rövidebbre, mert keserű, hanem mert a gyógynövények így fejtik ki a hatásukat. Ezt a patikában is így csinálják.',
          'A whisky meg egyenesen arról híres, hogy minél lassabban iszod, annál okosabbnak érzed magad. Ez nem tudomány, ez tapasztalat. Az enyém.',
        ],
        drunkenText:
          'Csaba, az itallap sorrendje nem véletlen. Minden italnak megvan a helye, még ha a szemed most három példányban is látja.',
        drunkenLines: [
          'Csaba, az itallap sorrendje nem véletlen. Minden italnak megvan a helye, még ha a szemed most három példányban is látja.',
          'Az Unikumot azért isszák rövidre, mert a gyógynövények így hatnak. Ezt már legalább négyszer elmagyaráztam neked, de én türelmes ember vagyok.',
          'A whisky meg attól okosít, hogy lassan iszod. Legalábbis én lassan iszom, és nézd meg, milyen okos vagyok.',
        ],
        choices: [
          {
            id: 'denes-itallap-whisky',
            text: 'Akkor a whisky a legokosabb ital?',
            reaction:
              'Nem az ital okos, hanem az, aki mértékkel issza. De ha a pultnál kell választani, a whisky legalább nem hazudik azzal, hogy gyümölcslének néz ki.',
          },
          {
            id: 'denes-itallap-gin',
            text: 'A ginhez miért kell uborka?',
            reaction:
              'Citrom és uborka is mehet bele, de a lényeg a boróka. A többi csak díszlet, mint a presszóban a régi plakát. Nekem erről van egy elméletem is, ha érdekel.',
          },
          {
            id: 'denes-itallap-vodka',
            text: 'Szerintem a vodka teljesen íztelen.',
            reaction:
              'Pontosan. Az íztelenség pedig a legnehezebb dolog a világon, mert mindenki azt hiszi, hogy könnyű. Ezért iszik mindenki hozzá valamit, hogy legyen mire hivatkozni.',
          },
          {
            id: 'denes-itallap-okoskodas',
            text: 'Dénes, te tényleg mindent jobban tudsz.',
            reaction:
              'Nem mindent. Csak azt, ami a kocsmában elhangzik. A világ többi részéről ugyanolyan keveset tudok, mint bárki más, csak én ezt ritkán ismerem el.',
          },
        ],
      },
    ],
    nodes: [
      {
        id: 'denes-espresso-folyt',
        topic: 'A presszó mint munkahely',
        text: 'Ha a presszó a második irodád, akkor jogosult vagy a kávéra, a csendre és a pletykára. A csend itt ritka, a pletyka viszont határidőre jön.',
        lines: [
          'Ha a presszó a második irodád, akkor jogosult vagy a kávéra, a csendre és a pletykára. A csend itt ritka, a pletyka viszont határidőre jön.',
          'A múlt héten valaki azt mondta, hogy a második iroda előnye, hogy nem kell bejárni. Hátránya, hogy a főnök a pult mögött áll, és ő dönti el, mikor van zárás.',
          'Én azóta hivatalosan is „külső tanácsadónak” hívom magam. Kata szerint ez annyit jelent, hogy kérek egy kávét, és nem fizetem ki.',
        ],
        choices: [
          {
            id: 'denes-espresso-folyt-kfizet',
            text: 'Akkor most fizetek egy kávét, mint egy igazi vendég.',
            reaction:
              'Ez már-már forradalmi. Kata anyagilag is jól jár, én pedig tanúja lehetek a jellemfejlődésednek. Ez a presszó legjobb befektetése.',
            nextNodeId: 'denes-haza-folyt',
          },
          {
            id: 'denes-espresso-folyt-fonok',
            text: 'És ki a második iroda főnöke?',
            reaction:
              'Hivatalosan senki. Gyakorlatilag Kata, mert ő dönti el, mikor van nyitva, és ő tudja, hol a pótkulcs. A pótkulcs minden munkahely legfontosabb dokumentuma.',
          },
        ],
      },
      {
        id: 'denes-befektetes-folyt',
        topic: 'A galambok üzleti terve',
        text: 'A galambok üzleti terve egyébként egész jó. Reggel búgnak, délben búgnak, este búgnak. A termelékenység fogalmát nem ismerik, de a konzisztenciát igen.',
        lines: [
          'A galambok üzleti terve egyébként egész jó. Reggel búgnak, délben búgnak, este búgnak. A termelékenység fogalmát nem ismerik, de a konzisztenciát igen.',
          'A tanácsadó szerint a kulcs a skálázhatóság. Én szerintem a kulcs az, hogy a galambok ne tudjanak szerződést írni.',
          'Ha mégis befektetnél, előbb kérdezd meg Katát. Ő ismeri a szomszédot, és a szomszéd ismeri a pincét. Ez a legjobb due diligence, amihez ma hozzáférünk.',
        ],
        choices: [
          {
            id: 'denes-befektetes-folyt-kata',
            text: 'Megkérdezem Katát, mit tud a szomszédról.',
            reaction:
              'Jó döntés. Kata mindent tud a szomszédról, a pincéről és arról is, hogy ki szokott éjjel a galambokra nézni. A presszó a legjobb hírszerző hivatal a városban.',
          },
          {
            id: 'denes-befektetes-folyt-nem',
            text: 'Köszönöm, inkább a sörbe fektetek.',
            reaction:
              'Ez is egy stratégia. A sör legalább osztalékot fizet azonnal, bár a befektetés értéke reggelre rendszerint nulla. A galamboknál legalább megmaradnak.',
            nextNodeId: 'denes-tv-folyt',
          },
        ],
      },
      {
        id: 'denes-tv-folyt',
        topic: 'A tévé szöge',
        text: 'A tévé szöge egyébként nem véletlen. Negyvenöt fokban kell állnia, hogy a sarokból is látszódjon, és hogy Robi ne tudja azt mondani, hogy rosszul áll.',
        lines: [
          'A tévé szöge egyébként nem véletlen. Negyvenöt fokban kell állnia, hogy a sarokból is látszódjon, és hogy Robi ne tudja azt mondani, hogy rosszul áll.',
          'A múltkor mégis azt mondta. Erre elővettem egy szögmérőt. Nem azért, mert értek hozzá, hanem mert tudtam, hogy neki nincs.',
          'Végül negyvenöt foknál maradtunk, és mindketten úgy tettünk, mintha mi nyertünk volna. Ez a férfi barátság alapja: közös győzelem, közös tévedés.',
        ],
        choices: [
          {
            id: 'denes-tv-folyt-szogmero',
            text: 'Te tényleg hoztál egy szögmérőt a kocsmába?',
            reaction:
              'Igen. A csapos nem kérdezte meg, miért, csak azt, hogy kér-e hozzá egy sört. A szögmérőhöz sör dukál, ez valahol benne van a szabályokban.',
            nextNodeId: 'denes-haza-folyt',
          },
          {
            id: 'denes-tv-folyt-rob',
            text: 'Robi biztos élvezte, hogy végre komolyan vettétek a szöget.',
            reaction:
              'Robi élvezte, hogy végre valaki komolyan vette. Szerintem ez volt az este csúcspontja. A meccs csak utána kezdődött, és akkor már mindegy volt.',
          },
        ],
      },
      {
        id: 'denes-haza-folyt',
        topic: 'A kabát és a kulcs',
        text: 'A hazamenetel mindig három részből áll: megkeresni a kabátot, megkeresni a kulcsot, és megbékélni azzal, hogy a kulcs otthon van.',
        lines: [
          'A hazamenetel mindig három részből áll: megkeresni a kabátot, megkeresni a kulcsot, és megbékélni azzal, hogy a kulcs otthon van.',
          'A kabát általában a széken van, de néha egy másik széken, amelyik hasonlít az elsőre. Ilyenkor segít, ha az ember emlékszik, milyen színű kabátot hordott.',
          'A kulcsot pedig Kata őrzi a pult alatt, mert mindenki kulcsa ott van, aki már legalább egyszer hazakísérte a saját zsebét.',
        ],
        drunkenText:
          'A hazamenetel mindig három részből áll: megkeresni a kabátot, megkeresni a kulcsot, és megbékélni azzal, hogy a kabát otthon van, a kulcs pedig a pult alatt.',
        drunkenLines: [
          'A hazamenetel mindig három részből áll: megkeresni a kabátot, megkeresni a kulcsot, és megbékélni azzal, hogy a kabát otthon van, a kulcs pedig a pult alatt.',
          'A kabát általában a széken van, de néha egy másik széken, amelyik hasonlít az elsőre. Ilyenkor segít, ha az ember emlékszik, milyen színű kabátot hordott. Én ma hármat hordtam.',
          'A kulcsot pedig Kata őrzi a pult alatt, mert mindenki kulcsa ott van, aki már legalább egyszer hazakísérte a saját zsebét. Neked ma kettő is ott van.',
        ],
        choices: [
          {
            id: 'denes-haza-folyt-kata',
            text: 'Akkor holnap visszajövök a kulcsért.',
            reaction:
              'Így beszél egy igazi törzsvendég. A kulcsot holnap megkapod, de csak akkor, ha nem kérdezed meg, miért van a pult alatt egy fél zsemle is.',
          },
          {
            id: 'denes-haza-folyt-kozosen',
            text: 'Menjünk együtt, útközben még befejezzük a beszélgetést.',
            reaction:
              'Rendben. Az úton majd eldöntjük, ki volt a felelős az estéért. A válasz valószínűleg mindkettőnk lesz, de a vita kedvéért megpróbálhatjuk egymásra fogni.',
          },
        ],
      },
    ],
  },
  {
    characterId: 'jani',
    name: 'Jani',
    role: 'vendég',
    personality: 'vicces',
    prompts: [
      {
        id: 'jani-reading',
        topic: 'A cikk a falon',
        text: 'Csaba, olvastad már azt a cikket a falon? Azt írják, a kávé segít az emlékezésen.',
        lines: [
          'Csaba, olvastad már azt a cikket a falon? Azt írják, a kávé segít az emlékezésen.',
          'A cikk szerint napi három csésze után az ember jobban emlékszik a nevekre. Én ma ötnél tartok, és még mindig nem emlékszem, minek hívják a pincért.',
          'Bár lehet, hogy a pincér nem is létezik. Lehet, hogy csak a kávé miatt hiszem, hogy valaki jár a pult mögött.',
        ],
        drunkenText:
          'Csaba, te még tudsz olvasni? Mert nekem a falon lógó újság betűi már összefolynak, és a cikk címe mintha integetne.',
        drunkenLines: [
          'Csaba, te még tudsz olvasni? Mert nekem a falon lógó újság betűi már összefolynak, és a cikk címe mintha integetne.',
          'A cikk szerint napi három csésze után az ember jobban emlékszik a nevekre. Én ma ötnél tartok, és már a saját nevem is kérdéses.',
          'Bár lehet, hogy a pincér nem is létezik. Lehet, hogy csak a kávé miatt hiszem, hogy valaki jár a pult mögött. Vagy a pult mögöttem jár.',
        ],
        choices: [
          {
            id: 'jani-palinka',
            text: 'Én inkább a pálinkában hiszek, mint a cikkekben.',
            reaction:
              'No igen, a pálinka legalább nem kér utólagos pontosítást. De azért vigyázz vele. A pálinka segít elfelejteni a problémákat, és utána segít elfelejteni a megoldásokat is.',
            drunkenText: 'A pálinka a legjobb cikk, amit valaha olvastam.',
            drunkenReaction:
              'Én is így vagyok vele. Csak aztán ne felejtsd el, hol a szék. Én már háromszor felejtettem el, és a szék most haragszik.',
            nextNodeId: 'jani-reading-folyt',
          },
          {
            id: 'jani-which-article',
            text: 'Melyik cikkre gondolsz pontosan?',
            reaction:
              'A jobb oldali, a sárga keretes. Ott van a kávégép fölött, nem nehéz megtalálni. Ha mégis nehéz, az valószínűleg azt jelenti, hogy több kávét kell innod.',
            drunkenReaction:
              'Hát... arra, amelyik ott van. Vagy ott volt tegnap. A színek már összemosódnak, de a sárga keret azért még felismerhető. Azt hiszem.',
            nextNodeId: 'jani-reading-folyt',
          },
          {
            id: 'jani-just-listen',
            text: 'Ma inkább csak figyelek.',
            reaction:
              'Bölcs dolog. A legjobb beszélgetések néha csendben kezdődnek. Én is így szoktam könyvet írni: először hallgatok, aztán megírom, amit hallottam, aztán átírom, hogy ne legyen felismerhető.',
            drunkenReaction:
              'Akkor figyelj, mert én most elmondom harmadszor is ugyanazt. De most már lassabban, hogy a fal is követni tudja.',
            nextNodeId: 'jani-reading-folyt',
          },
          {
            id: 'jani-lost-letters',
            text: 'A betűk most tényleg összefolynak.',
            reaction: 'Akkor pihenj egy kicsit. A könyv nem szalad el.',
            drunkenOnly: true,
            drunkenReaction:
              'Látod, erről beszélek. Tegyük le a könyvet, és nézzük meg, hol a kijárat. A kijárat általában ott van, ahol bejöttünk, de ma nem vagyok biztos benne.',
            nextNodeId: 'jani-reading-folyt',
          },
        ],
      },
      {
        id: 'jani-regeny',
        topic: 'A regény, ami a presszóban játszódik',
        text: 'Írok egy regényt. A címe: „A pult mögötti csend”. Egy krimi, amelyben a nyomozó minden este ugyanabba a presszóba jár, mert a gyilkos is ott van.',
        lines: [
          'Írok egy regényt. A címe: „A pult mögötti csend”. Egy krimi, amelyben a nyomozó minden este ugyanabba a presszóba jár, mert a gyilkos is ott van.',
          'A nyomozó nem tudja, ki a gyilkos, de minden este rendel egy fröccsöt, és figyeli a többieket. Eddig tizenkét fejezet van meg, és még mindig a fröccsnél tart.',
          'Kata azt mondta, hogy ha a végére sem derül ki, ki a gyilkos, akkor ő lesz az. Szerintem ez jó csavar lenne, de félek, hogy a kiadó nem szereti, ha a csapos a tettes.',
        ],
        drunkenText:
          'Írok egy regényt. A pult mögötti csend a címe. Egy krimi, amelyben minden este ugyanabba a presszóba jár a gyilkos, és mindig ugyanazt a fröccsöt rendeli.',
        drunkenLines: [
          'Írok egy regényt. A pult mögötti csend a címe. Egy krimi, amelyben minden este ugyanabba a presszóba jár a gyilkos, és mindig ugyanazt a fröccsöt rendeli.',
          'A nyomozó nem tudja, ki a gyilkos, de minden este rendel egy fröccsöt, és figyeli a többieket. Eddig tizenkét fejezet van meg, és még mindig a fröccsnél tart. Ez már önmagában gyanús.',
          'Kata azt mondta, hogy ha a végére sem derül ki, ki a gyilkos, akkor ő lesz az. Szerintem ez jó csavar lenne, de félek, hogy a kiadó nem szereti, ha a csapos a tettes. Én viszont igen.',
        ],
        choices: [
          {
            id: 'jani-regeny-gyilkos',
            text: 'Szerintem a gyilkos Dénes. Mindig túl nyugodt.',
            reaction:
              'Ez jó megfigyelés. Dénes a legnyugodtabb ember a városban, és a krimikben mindig a legnyugodtabb a gyilkos. Vagy a nyomozó. Vagy a szomszéd, aki nem szerepel a könyvben.',
            nextNodeId: 'jani-regeny-folyt',
          },
          {
            id: 'jani-regeny-kata',
            text: 'Szerintem Kata lenne a legjobb gyilkos. Senki nem gyanúsítaná.',
            reaction:
              'Pontosan. Kata mindent lát, mindent hall, és mindig a pult mögött van, ahol senki nem nézi. Azt hiszem, most átírom a tizenkettedik fejezetet. Köszönöm, ez nagy segítség.',
            nextNodeId: 'jani-regeny-folyt',
          },
          {
            id: 'jani-regeny-befejezes',
            text: 'És hogy ér véget?',
            reaction:
              'Még nem tudom. A nyomozó a végén vagy rájön az igazságra, vagy rendel még egy fröccsöt. A két dolog nem zárja ki egymást, és az élet is valahogy így működik.',
          },
        ],
      },
      {
        id: 'jani-bor',
        topic: 'Jani, a sommelier',
        text: 'A napokban sommelier-tanfolyamra mentem. A vizsgán azt kellett mondanom, hogy a bor milyen jegyeket hordoz. Azt mondtam: „szomorú, de bátor”.',
        lines: [
          'A napokban sommelier-tanfolyamra mentem. A vizsgán azt kellett mondanom, hogy a bor milyen jegyeket hordoz. Azt mondtam: „szomorú, de bátor”.',
          'A tanár szerint ez nem borleírás volt, hanem önéletrajz. De nem vitatkoztam, mert igaza volt, és mert a vizsga végén mindenki kapott egy pohár bort.',
          'Azóta úgy tekintek a fröccsre, mint egy rövidített regényre: van benne bor, szóda, és egy kis tragédia, amit a szódabuborékok takarnak el.',
        ],
        drunkenText:
          'A napokban sommelier-tanfolyamra mentem. A vizsgán azt kellett mondanom, hogy a bor milyen jegyeket hordoz. Azt mondtam: „szomorú, de bátor”. A tanár szerint ez önéletrajz volt.',
        drunkenLines: [
          'A napokban sommelier-tanfolyamra mentem. A vizsgán azt kellett mondanom, hogy a bor milyen jegyeket hordoz. Azt mondtam: „szomorú, de bátor”. A tanár szerint ez önéletrajz volt.',
          'A vizsga végén mindenki kapott egy pohár bort, és én azonnal felismertem a jegyeket: szomorú, de bátor, és egy kis cseresznye. A cseresznye lehet, hogy a szomszéd szendvicséből jött.',
          'Azóta úgy tekintek a fröccsre, mint egy rövidített regényre: van benne bor, szóda, és egy kis tragédia, amit a szódabuborékok takarnak el. A tragédia általában a számla.',
        ],
        choices: [
          {
            id: 'jani-bor-jegyek',
            text: 'És a sörnek milyen jegyei vannak?',
            reaction:
              'A sör jegyei: „őszinte, de fáradt”. A fröccs: „könnyed, de megbízhatatlan”. A pálinka: „azonnali, de végleges”. Ez utóbbit csak kis kortyokban szabad olvasni.',
            nextNodeId: 'jani-bor-folyt',
          },
          {
            id: 'jani-bor-tanar',
            text: 'A tanárnak legalább volt humora.',
            reaction:
              'Volt, és ez ritka. A legtöbb borász komolyan veszi magát, pedig a bor is csak szőlőlé, amely elég sokáig hallgatott, aztán egyszer csak megszólalt.',
            nextNodeId: 'jani-bor-folyt',
          },
          {
            id: 'jani-bor-szoda',
            text: 'Szerintem a szóda a legőszintébb ital.',
            reaction:
              'A szóda őszinte, de nem beszédes. A bor beszédes, de nem mindig őszinte. Az ember pedig általában a kettő között próbál választani egész este.',
          },
        ],
      },
      {
        id: 'jani-emlek',
        topic: 'Régi emlékek',
        text: 'Tudod, Csaba, régen ide járt egy lány, aki mindig ugyanazt a dalt kérte a zenegéptől. Aztán egyszer nem jött többé, és a dal is eltűnt a gépről.',
        lines: [
          'Tudod, Csaba, régen ide járt egy lány, aki mindig ugyanazt a dalt kérte a zenegéptől. Aztán egyszer nem jött többé, és a dal is eltűnt a gépről.',
          'Azóta sem tudom, hogy a dal miatt hiányzik-e a lány, vagy a lány miatt hiányzik a dal. A kettő valószínűleg ugyanaz az érzés, csak másik oldalról.',
          'Kata szerint ez egy szép történet. Dénes szerint ez egy rossz befektetés, mert egy emlék nem fizet osztalékot. Mindkettőjüknek igaza van, és ez a legszomorúbb része.',
        ],
        drunkenText:
          'Tudod, Csaba, régen ide járt egy lány, aki mindig ugyanazt a dalt kérte a zenegéptől. Aztán egyszer nem jött többé, és a dal is eltűnt a gépről. Vagy én tűntem el.',
        drunkenLines: [
          'Tudod, Csaba, régen ide járt egy lány, aki mindig ugyanazt a dalt kérte a zenegéptől. Aztán egyszer nem jött többé, és a dal is eltűnt a gépről. Vagy én tűntem el.',
          'Azóta sem tudom, hogy a dal miatt hiányzik-e a lány, vagy a lány miatt hiányzik a dal. A kettő valószínűleg ugyanaz az érzés, csak másik oldalról, és az egyik oldal mindig a pult felé néz.',
          'Kata szerint ez egy szép történet. Dénes szerint ez egy rossz befektetés, mert egy emlék nem fizet osztalékot. Mindkettőjüknek igaza van, és ez a legszomorúbb része. A második legszomorúbb, hogy még mindig emlékszem a dallamra.',
        ],
        choices: [
          {
            id: 'jani-emlek-dal',
            text: 'Melyik dal volt az?',
            reaction:
              'Egy régi szám, amelyben valaki arról énekel, hogy minden este ugyanott találkozunk. Most már értem, miért nem kérte többé. A válasz túl egyszerű volt ahhoz, hogy elénekeljék.',
            nextNodeId: 'jani-emlek-folyt',
          },
          {
            id: 'jani-emlek-tortenet',
            text: 'Ezt írd meg a regényedben.',
            reaction:
              'Már benne van. A tizennyolcadik fejezet arról szól, hogy a nyomozó talál egy régi zenegépet, amelyben egyetlen dal maradt. A dal nem játszik, de a nyomozó így is meghallja.',
            nextNodeId: 'jani-emlek-folyt',
          },
          {
            id: 'jani-emlek-egyszeru',
            text: 'Néha a hiány is elég egy jó estéhez.',
            reaction:
              'Ez szép volt. Talán túl szép ahhoz, hogy egy presszóban mondd. De az éjszaka éppen arról szól, hogy a túl szép mondatokat is ki lehet mondani, mert reggelre úgyis átfogalmazzuk őket.',
          },
        ],
      },
      {
        id: 'jani-topic-kocsma-vicc',
        topic: 'A kocsma és a szék',
        text: 'Bejöttem a Gránitba, és megkérdeztem Katát: van-e szabad szék? Azt mondta, van, csak azt nem mondta, melyik kocsmában.',
        lines: [
          'Bejöttem a Gránitba, és megkérdeztem Katát: van-e szabad szék? Azt mondta, van, csak azt nem mondta, melyik kocsmában.',
          'Erre leültem a sarokba. Robi szerint ez azért van, mert a szék és én ugyanabban az irányban dőlünk, csak más sebességgel.',
          'Dénes erre azt mondta, hogy a szék dőlésszöge matematikailag is alátámasztható. Én meg azt mondtam, hogy akkor a szék is okosabb, mint én, és átadtam neki a helyet.',
        ],
        drunkenText:
          'Bejöttem, és megkérdeztem Katát: van-e szabad szék? Azt mondta, van, csak a szoba forgott, és nem tudtam eldönteni, melyik szék hova tartozik.',
        drunkenLines: [
          'Bejöttem, és megkérdeztem Katát: van-e szabad szék? Azt mondta, van, csak a szoba forgott, és nem tudtam eldönteni, melyik szék hova tartozik.',
          'Robi szerint ez azért van, mert a szék és én ugyanabban az irányban dőlünk, csak most már én dőlök jobban.',
          'Dénes erre azt mondta, hogy a szék dőlésszöge matematikailag is alátámasztható. Én meg azt mondtam, hogy akkor a szék is okosabb, mint én, és átadtam neki a helyet. A szék elfogadta.',
        ],
        choices: [
          {
            id: 'jani-vicc-szek',
            text: 'Akkor most melyik széken ülsz?',
            reaction:
              'Azon, amelyik nem dőlt még el. De ez a helyzet óránként változik, úgyhogy maradj a közelben, hátha melletted szabadul fel egy.',
          },
          {
            id: 'jani-vicc-rob',
            text: 'Robi már megint a sarokasztalnál mesél?',
            reaction:
              'Igen. A sarokasztal azért van, mert a fal megtartja a poharat, a történet meg engem. Robi szerint ez a kocsmai egyensúly törvénye.',
          },
          {
            id: 'jani-vicc-kata',
            text: 'Kata szerint te vagy a legjobb vendég.',
            reaction:
              'Kata mindenkinek ezt mondja, de én elhiszem neki. Ez a csaposok legnagyobb hatalma: elhitetik veled, hogy a következő kör még jó ötlet.',
          },
          {
            id: 'jani-vicc-fröccs',
            text: 'Egy fröccs mellett még a rossz vicc is jobb.',
            reaction:
              'Pontosan. A fröccs nem jobbá teszi a viccet, csak hosszabb ideig bírod hallgatni. Ez a kocsmai humor alapképlete.',
          },
        ],
      },
    ],
    nodes: [
      {
        id: 'jani-reading-folyt',
        topic: 'Az emlékezésről',
        text: 'A cikk végén az állt, hogy az emlékezés olyan, mint a kávézacc: a lényeg mindig alul marad, és a tetején csak a hab van.',
        lines: [
          'A cikk végén az állt, hogy az emlékezés olyan, mint a kávézacc: a lényeg mindig alul marad, és a tetején csak a hab van.',
          'Szerintem ez a hasonlat zseniális, és azt is megmagyarázza, miért szeretnek az emberek habbal kérni mindent. A tetején a szépséget látják, az alján a valóságot.',
          'Én azért járok ide, mert itt a hab és a zacc között van egy pult. A pulton pedig mindig akad valaki, aki hajlandó mirőlünk beszélgetni.',
        ],
        choices: [
          {
            id: 'jani-reading-folyt-kave',
            text: 'Kérek egy kávét, és megiszom a zaccal együtt.',
            reaction:
              'Ez bátor. A zacc általában nem kér bocsánatot, és nem is ad. De ha megiszod, utána legalább tudod, milyen az igazság. Keserű, de ébren tart.',
            nextNodeId: 'jani-bor-folyt',
          },
          {
            id: 'jani-reading-folyt-hab',
            text: 'Én inkább a habnál maradok.',
            reaction:
              'Nem hibáztatlak. A hab könnyebb, és a felszínen lebeg. A zacc viszont ott marad a pohár alján, és mindig figyelmeztet, hogy valamit még meg kell beszélnünk.',
          },
        ],
      },
      {
        id: 'jani-regeny-folyt',
        topic: 'A krimi csavarja',
        text: 'Ha Kata a gyilkos, akkor minden este ő töltené tele a poharakat, és senki nem gyanakodna. A gyilkos a legjobb csapos, mert a bor mindent elfed.',
        lines: [
          'Ha Kata a gyilkos, akkor minden este ő töltené tele a poharakat, és senki nem gyanakodna. A gyilkos a legjobb csapos, mert a bor mindent elfed.',
          'A nyomozó a végén rájönne, hogy a kulcs a pult alatt van, és nem a pincében. A pult alatt pedig ott van minden: a kulcsok, a cetlik, a fél zsemle és a válasz.',
          'Azt hiszem, ez a könyv végre működni fog. Eddig azért nem haladtam, mert a gyilkos hiányzott. Most már csak meg kell írni tizenhat fejezetet.',
        ],
        choices: [
          {
            id: 'jani-regeny-folyt-csavar',
            text: 'És ha a nyomozó a gyilkos?',
            reaction:
              'Akkor minden este önmagát figyelné, és nem venne észre semmit. Ez túl valósághű lenne. A krimi azért van, hogy higgyünk benne: valaki más a hibás.',
            nextNodeId: 'jani-emlek-folyt',
          },
          {
            id: 'jani-regeny-folyt-pult',
            text: 'A pult alatti kulcs jó nyom. Az én kulcsom is ott van.',
            reaction:
              'Látod, ez az igazi ihlet. A könyvben is lesz egy kulcs, amelyik mindenkinél ott van, csak mindenki azt hiszi, hogy az övé. A végén kiderül, hogy egyik sem nyitja a zárat.',
          },
        ],
      },
      {
        id: 'jani-bor-folyt',
        topic: 'A bor jegyei',
        text: 'A bor jegyeit komolyan kell venni, de nem túl komolyan. Ha túl komolyan veszed, a bor megérzi, és savanyú lesz.',
        lines: [
          'A bor jegyeit komolyan kell venni, de nem túl komolyan. Ha túl komolyan veszed, a bor megérzi, és savanyú lesz.',
          'A legjobb bor az, amelyet valakivel megosztasz. A második legjobb az, amelyet egyedül iszol meg, de közben úgy teszel, mintha valakivel osztanád meg.',
          'Kata szerint ez utóbbi már nem borkóstolás, hanem önsajnálat. Én szerintem minden önsajnálatban van egy kis borkóstolás, és fordítva.',
        ],
        choices: [
          {
            id: 'jani-bor-folyt-kostolo',
            text: 'Kérjünk egy üveggel, és kóstoljuk meg együtt.',
            reaction:
              'Ez a legjobb javaslat ma este. Egy üveg, két pohár, és egy csomó vélemény. Ha a bor elfogy, majd írunk róla egy cikket, és a cikket felkötjük a falra.',
            nextNodeId: 'jani-emlek-folyt',
          },
          {
            id: 'jani-bor-folyt-kata',
            text: 'Kata biztos tud jobb bort ajánlani.',
            reaction:
              'Kata mindig tud jobbat ajánlani. A kérdés csak az, hogy hajlandó-e elmondani, melyik az. A csaposok titoktartása erősebb, mint a bor savtartalma.',
          },
        ],
      },
      {
        id: 'jani-emlek-folyt',
        topic: 'A régi dal',
        text: 'A régi dal egyébként máig ott van a zenegépben. Csak nem játszik, mert valaki kihúzta a kábelét, és senki nem meri visszadugni.',
        lines: [
          'A régi dal egyébként máig ott van a zenegépben. Csak nem játszik, mert valaki kihúzta a kábelét, és senki nem meri visszadugni.',
          'Robi szerint azért, mert a dal rossz emlékeket hozna. Dénes szerint azért, mert a zenegép régi, és nem éri meg javítani. Kata szerint azért, mert mindenki szereti, ha van egy titok a sarokban.',
          'Én azóta sem dugtam vissza. Nem azért, mert félek a daltól, hanem mert félek, hogy már nem ugyanazt jelentené. A hiány néha jobb, mint a válasz.',
        ],
        drunkenText:
          'A régi dal máig ott van a zenegépben. Csak nem játszik, mert valaki kihúzta a kábelét, és senki nem meri visszadugni. Lehet, hogy én húztam ki, és elfelejtettem.',
        drunkenLines: [
          'A régi dal máig ott van a zenegépben. Csak nem játszik, mert valaki kihúzta a kábelét, és senki nem meri visszadugni. Lehet, hogy én húztam ki, és elfelejtettem.',
          'Robi szerint azért, mert a dal rossz emlékeket hozna. Dénes szerint azért, mert a zenegép régi. Kata szerint azért, mert mindenki szeret egy titkot a sarokban. Nekem már a kábel helye sem rémlik.',
          'Én azóta sem dugtam vissza. Nem azért, mert félek a daltól, hanem mert félek, hogy már nem ugyanazt jelentené. A hiány néha jobb, mint a válasz. A kábel viszont valahol a pult alatt van.',
        ],
        choices: [
          {
            id: 'jani-emlek-folyt-dugd',
            text: 'Akkor most dugjuk vissza a kábelt.',
            reaction:
              'Ez meglepően cselekvő hozzáállás egy presszóban. Rendben, de előbb még egy fröccsöt kérünk, mert a bátorságot nem jó üres gyomorral kezdeni.',
            nextNodeId: 'jani-bor-folyt',
          },
          {
            id: 'jani-emlek-folyt-hagyd',
            text: 'Hagyjuk meg titoknak.',
            reaction:
              'Köszönöm. A titkokat nem azért őrizzük, mert nincs meg a válasz, hanem mert a kérdés szebb, mint a válasz. Ez a legjobb dolog, amit ma mondtál.',
          },
        ],
      },
    ],
  },
  {
    characterId: 'robi',
    name: 'Robi',
    role: 'vendég',
    personality: 'vicces',
    prompts: [
      {
        id: 'robi-corner-table',
        topic: 'A sarokasztal',
        text: 'Csaba, láttad a meccset? A sarokasztalról egész másnak tűnik a játék.',
        lines: [
          'Csaba, láttad a meccset? A sarokasztalról egész másnak tűnik a játék.',
          'A sarokból az ember látja a pályát, a pultot és azt is, ki megy ki a mosdóba a fontos pillanatokban. Ez utóbbi a legizgalmasabb.',
          'A múlt héten azért veszítettünk, mert Dénes a sarokból integetett a játékosoknak. Nem tudom, mit mondott nekik, de a második félidőben már senki nem nézett a kapura.',
        ],
        drunkenText:
          'Csaba, hány sarokasztal van itt? Mert én most hármat látok, és mindegyik felém közelít.',
        drunkenLines: [
          'Csaba, hány sarokasztal van itt? Mert én most hármat látok, és mindegyik felém közelít.',
          'A sarokból az ember látja a pályát, a pultot és azt is, ki megy ki a mosdóba a fontos pillanatokban. Én most magam is a mosdó felé tartok, csak még nem döntöttem el, merre van.',
          'A múlt héten azért veszítettünk, mert Dénes a sarokból integetett a játékosoknak. Nem tudom, mit mondott nekik, de a második félidőben már senki nem nézett a kapura. Talán ők sem látták.',
        ],
        choices: [
          {
            id: 'robi-bar-view',
            text: 'A sarokból csak a pult látszik rendesen.',
            reaction:
              'Na, azért nem véletlenül ülök ott. Innen mindenki elfér, és a sör is közelebb van. A meccs lehet rossz, de a sör távolsága soha nem hazudik.',
            drunkenText: 'A sarokból legalább a pult nem mozog.',
            drunkenReaction:
              'Nálam most minden mozog. A pult, a szék, még a csapos is. De igazad van: a sarokból legalább egy irányba nem kell nézni.',
            nextNodeId: 'robi-corner-folyt',
          },
          {
            id: 'robi-not-match',
            text: 'Ma nem a meccs a lényeg.',
            reaction:
              'Igazad van. A lényeg, hogy egy jó társaság mellett elteljen az este. A meccs csak háttérzaj, mint a vitatkozó szomszéd: néha bekiabál, de nem kell válaszolni.',
            drunkenReaction:
              'A lényeg... a lényeg az, hogy még egy kört kérjünk, mielőtt elfelejtem, mi volt a lényeg. Ez a mondat maga a lényeg.',
            nextNodeId: 'robi-corner-folyt',
          },
          {
            id: 'robi-one-more',
            text: 'Még egy sört, és újranézzük a meccset.',
            reaction:
              'Ez a beszéd! De utána tényleg megnézzük, mert a második félidőt már nem szeretném kihagyni. Bár az elsőt sem láttam, szóval az elvárásaim rugalmasak.',
            drunkenText: 'Még három sört, és újranézzük a meccset.',
            drunkenReaction:
              'Hármat? Végül is, a meccset úgyis megismétlik valamikor. A szünetben pedig megnézzük az összefoglalót, ami valószínűleg szintén elmarad.',
            nextNodeId: 'robi-corner-folyt',
          },
          {
            id: 'robi-three-bars',
            text: 'Szerintem mindkettőnknek elég volt.',
            reaction: 'Talán igazad van. Egy korty szódavíz, és indulhatunk.',
            drunkenOnly: true,
            drunkenReaction:
              'Elég? Még csak most kezdtem el érteni, miről beszélünk. De jó, egy szódavíz, és utána megkeressük a kabátomat. Vagy a kabátomat meg a kulcsomat.',
          },
        ],
      },
      {
        id: 'robi-otlet',
        topic: 'Robi üzleti ötlete',
        text: 'Van egy új üzleti ötletem. Olyan sörét a presszóban, amelyik a meccs eredményéhez igazodik. Ha nyerünk, világos. Ha veszítünk, barna.',
        lines: [
          'Van egy új üzleti ötletem. Olyan sörét a presszóban, amelyik a meccs eredményéhez igazodik. Ha nyerünk, világos. Ha veszítünk, barna.',
          'Ha döntetlen, akkor fehér. A fehér sör ritka, de éppen ezért különleges. A döntetlen is ritka, szóval a kínálat illeszkedne a kereslethez.',
          'Kata azt mondta, hogy az ötlet jó, de a sör már régóta tudja az eredményt, és nem hajlandó színváltásra. A csaposok mindig megölik a jó ötleteket a gyakorlatiassággal.',
        ],
        drunkenText:
          'Van egy új üzleti ötletem. Olyan sör, amelyik a meccs eredményéhez igazodik. Ha nyerünk, világos. Ha veszítünk, barna. Ha nem emlékszem, az én hibám.',
        drunkenLines: [
          'Van egy új üzleti ötletem. Olyan sör, amelyik a meccs eredményéhez igazodik. Ha nyerünk, világos. Ha veszítünk, barna. Ha nem emlékszem, az én hibám.',
          'Ha döntetlen, akkor fehér. A fehér sör ritka, de éppen ezért különleges. A döntetlen is ritka, szóval a kínálat illeszkedne a kereslethez, és a fehér sörhöz legalább nem kell magyarázat.',
          'Kata azt mondta, hogy az ötlet jó, de a sör már régóta tudja az eredményt, és nem hajlandó színváltásra. A csaposok mindig megölik a jó ötleteket a gyakorlatiassággal. Én viszont holnap is jövök.',
        ],
        choices: [
          {
            id: 'robi-otlet-kata',
            text: 'Kata szerint a sör nem színváltós. Neki higgy.',
            reaction:
              'Katának mindig hinni kell. Ő tudja, melyik hordóban mi van, és melyik vendégnek mennyi fér bele. Az én ötleteim legfeljebb a hangulatot javítják, az ő tudása viszont a poharakat tölti.',
            nextNodeId: 'robi-otlet-folyt',
          },
          {
            id: 'robi-otlet-megis',
            text: 'Szerintem ez mégis működhet. Készítsünk egy próbát.',
            reaction:
              'Végre valaki! A próba úgy nézne ki, hogy rendelünk három sört, és eldöntjük, melyik szín illik a meccshez. A meccset utána kitaláljuk. A tudomány így működik.',
            nextNodeId: 'robi-otlet-folyt',
          },
          {
            id: 'robi-otlet-felejtsd',
            text: 'Robi, ez egy kocsma, nem marketingkonferencia.',
            reaction:
              'Igazad van. De a kocsma az egyetlen hely, ahol a marketingkonferenciát sörrel lehet jutalmazni. Ezt vedd úgy, hogy a prezentáció ingyen volt.',
          },
        ],
      },
      {
        id: 'robi-karrier',
        topic: 'Robi sportmúltja',
        text: 'Régebben fociztam, tudtad? Egészen jó voltam. Egyszer majdnem gólt lőttem, de a kapus elkapott, és utána fél évig nem beszélt hozzám.',
        lines: [
          'Régebben fociztam, tudtad? Egészen jó voltam. Egyszer majdnem gólt lőttem, de a kapus elkapott, és utána fél évig nem beszélt hozzám.',
          'A kapus a szomszédom volt, és a lányát hívtam el moziba. Szerintem nem a lövés miatt haragudott meg, hanem mert a mozi után hazakísértem a lányát, és őt nem.',
          'A focit azóta is szeretem, de már csak a tévében. Ott nem kell kapussal beszélgetni, és a lányok is biztonságos távolságban maradnak.',
        ],
        drunkenText:
          'Régebben fociztam, tudtad? Egyszer majdnem gólt lőttem, de a kapus elkapott, és utána fél évig nem beszélt hozzám. Pedig nem is lőttem erősen.',
        drunkenLines: [
          'Régebben fociztam, tudtad? Egyszer majdnem gólt lőttem, de a kapus elkapott, és utána fél évig nem beszélt hozzám. Pedig nem is lőttem erősen.',
          'A kapus a szomszédom volt, és a lányát hívtam el moziba. Szerintem nem a lövés miatt haragudott meg, hanem mert a mozi után hazakísértem a lányát, és őt nem. A labdát viszont elkaphatta volna.',
          'A focit azóta is szeretem, de már csak a tévében. Ott nem kell kapussal beszélgetni, és a lányok is biztonságos távolságban maradnak. A labda sem repül felém, ami szintén előny.',
        ],
        choices: [
          {
            id: 'robi-karrier-meg',
            text: 'Mesélj még a focis évekről.',
            reaction:
              'A focis évekről annyit, hogy a legjobb meccsünket elveszítettük hetvenhárom nullára, és utána mindenki azt mondta, hogy ez majd erőt ad. Nem adott. De a sör utána nagyon jó volt.',
            nextNodeId: 'robi-karrier-folyt',
          },
          {
            id: 'robi-karrier-vissza',
            text: 'Miért nem kezdesz újra focizni?',
            reaction:
              'Mert a szomszéd kapus még mindig itt lakik, és a lánya azóta férjhez ment. A kapus viszont minden reggel rám néz a kerítésen át. Az ilyen kapcsolatot tiszteletben kell tartani.',
            nextNodeId: 'robi-karrier-folyt',
          },
          {
            id: 'robi-karrier-tv',
            text: 'A tévében focizni sokkal biztonságosabb.',
            reaction:
              'Pontosan. A tévében én vagyok a kapus, az edző és a közönség is. Ha veszítünk, átkapcsolom. Ez a sportág legnagyobb előnye.',
          },
        ],
      },
      {
        id: 'robi-kor',
        topic: 'A következő kör',
        text: 'Csaba, nézzük meg őszintén: hány kör van még bennünk? Mert én hajlandó vagyok addig inni, amíg a kérdés értelmetlen nem lesz.',
        lines: [
          'Csaba, nézzük meg őszintén: hány kör van még bennünk? Mert én hajlandó vagyok addig inni, amíg a kérdés értelmetlen nem lesz.',
          'A múlt héten azt mondtam, hogy csak egy kör. Aztán kiderült, hogy a kör szónak nálam több jelentése van, és mindegyikre külön koccintottunk.',
          'Kata szerint ez nem ivás, hanem nyelvészet. Dénes szerint ez nem nyelvészet, hanem költségvetési hiány. Mindkettőnek igaza van, de a sör még mindig hideg.',
        ],
        drunkenText:
          'Csaba, nézzük meg őszintén: hány kör van még bennünk? Mert én már a kérdést sem értem, de a választ annál inkább.',
        drunkenLines: [
          'Csaba, nézzük meg őszintén: hány kör van még bennünk? Mert én már a kérdést sem értem, de a választ annál inkább.',
          'A múlt héten azt mondtam, hogy csak egy kör. Aztán kiderült, hogy a kör szónak nálam több jelentése van, és mindegyikre külön koccintottunk. A végén már a szavakat is megittuk.',
          'Kata szerint ez nem ivás, hanem nyelvészet. Dénes szerint ez nem nyelvészet, hanem költségvetési hiány. Mindkettőnek igaza van, de a sör még mindig hideg. Ez a legfontosabb.',
        ],
        choices: [
          {
            id: 'robi-kor-meg',
            text: 'Még egyet, aztán tényleg hazamegyünk.',
            reaction:
              'Ezt a mondatot már hallottam, de ma este először mondod olyan meggyőzően. Rendben: egy kör, aztán a kabát. A kabát után a kulcs, a kulcs után a kapu.',
            nextNodeId: 'robi-kor-folyt',
          },
          {
            id: 'robi-kor-szoda',
            text: 'Inkább szódát, és holnap újra meccs.',
            reaction:
              'Szóda és holnap? Ez már-már felnőtt viselkedés. Ha így folytatod, kénytelen leszek felvenni a kapcsolatot a szomszéd kapussal, és megkérdezni, mit csinál egy rendes ember este.',
            nextNodeId: 'robi-kor-folyt',
          },
          {
            id: 'robi-kor-verso',
            text: 'Koccintsunk arra, hogy soha nem kérdezzük meg, hány kör van bennünk.',
            reaction:
              'Ez életem legjobb felismerése. Ha nem kérdezzük meg, akkor a válasz sem hiányzik. Koccintsunk. A csapos majd eldönti, mikor van vége, mert ő tudja, hol a plafon.',
          },
        ],
      },
      {
        id: 'robi-topic-kocsmai-vicc',
        topic: 'A kocsmai vicc',
        text: 'Csaba, hallottad? A feleségem azt kérdezte, miért járok mindig ugyanabba a kocsmába. Mondtam neki: mert a törzshelyen már ismerik a vicceimet, és nem kell újat kitalálnom.',
        lines: [
          'Csaba, hallottad? A feleségem azt kérdezte, miért járok mindig ugyanabba a kocsmába. Mondtam neki: mert a törzshelyen már ismerik a vicceimet, és nem kell újat kitalálnom.',
          'Erre ő azt mondta, hogy ez nem jó magyarázat. Erre én azt mondtam, hogy a kocsmában még ennyit sem kell magyarázkodni. Ezért járok oda.',
          'Dénes szerint ez logikai hiba, mert a feleségem otthon van, a kocsmában meg nincs. Én szerintem pont ez a logika lényege: a kocsmában a viccek ingyen vannak, otthon viszont magyarázatot kérnek hozzá.',
        ],
        drunkenText:
          'Csaba, a feleségem kérdezte, miért járok mindig ugyanabba a kocsmába. Mondtam: mert ott már ismerik a vicceimet. Erre ő kérdezte, hogy melyikeket. Na, itt vesztettem el a fonalat.',
        drunkenLines: [
          'Csaba, a feleségem kérdezte, miért járok mindig ugyanabba a kocsmába. Mondtam: mert ott már ismerik a vicceimet. Erre ő kérdezte, hogy melyikeket. Na, itt vesztettem el a fonalat.',
          'Erre azt mondtam, hogy a kocsmában még magyarázkodni sem kell. Erre ő azt mondta, hogy ezt eddig is sejtette, és kérte, hogy legközelebb legalább a kabátomat hozzam haza.',
          'Dénes szerint ez logikai hiba. Én szerintem a logika az, ami otthon marad a kapuban, amikor az ember belép a Gránitba. A kabátot viszont tényleg el szoktam hagyni.',
        ],
        choices: [
          {
            id: 'robi-vicc-feleseg',
            text: 'És melyik viccedet ismerik a legjobban?',
            reaction:
              'Azt, amelyikben a csapos mondja a vendégnek, hogy már megint ugyanazt kéri. Ezt a viccet minden este elmondom, és minden este ugyanaz a csattanó. A törzshely titka, hogy a csattanó nem változik.',
          },
          {
            id: 'robi-vicc-denes',
            text: 'Dénes biztos kijavítaná a csattanót.',
            reaction:
              'Dénes kijavítaná, de akkor már nem vicc lenne, hanem előadás. A kocsmai vicc olyan, mint a fröccs: ha túl pontos, akkor elveszik a buborék.',
          },
          {
            id: 'robi-vicc-kata',
            text: 'Kata szerint te vagy a ház humoristája.',
            reaction:
              'Kata ezt azért mondja, mert ő hallgatja végig a legtöbbször. A jó csapos nem attól jó, hogy érti a viccet, hanem hogy elég sokáig mosolyog hozzá.',
          },
          {
            id: 'robi-vicc-kabát',
            text: 'Legalább a kabátodat ne hagyd itt.',
            reaction:
              'Ezt minden este megfogadom, és minden reggel meglep, hogy nem fogadtam meg. A kabátom már törzsvendég a Gránitban, én meg csak a vendége.',
          },
        ],
      },
    ],
    nodes: [
      {
        id: 'robi-corner-folyt',
        topic: 'A sarok és a meccs',
        text: 'A sarokasztal egyébként a legjobb hely a presszóban. Innen látom a tévét, a pultot, és azt is, ki jön be az ajtón. Az ajtó a legfontosabb.',
        lines: [
          'A sarokasztal egyébként a legjobb hely a presszóban. Innen látom a tévét, a pultot, és azt is, ki jön be az ajtón. Az ajtó a legfontosabb.',
          'Aki bejön, azt meg kell nézni, mert lehet, hogy hozott valamit: pletykát, focitémát vagy egy régi barátot. A presszó ajtaja olyan, mint egy hírcsatorna, csak sörrel.',
          'Dénes szerint a sarok túl messze van a pulttól. Én szerint a pult túl messze van a saroktól. A vita azóta is tart, és minden este eggyel több érvünk van rá.',
        ],
        choices: [
          {
            id: 'robi-corner-folyt-pult',
            text: 'Ha a pult közelebb lenne, a sarok lenne a legjobb hely.',
            reaction:
              'Látod, ez a kompromisszum. Ha a pultot áttoljuk a sarokhoz, akkor Kata is közelebb lenne, és mindenki jól járna. Kata viszont azt mondta, hogy a pult nem mozdul, mert az épület része.',
            nextNodeId: 'robi-kor-folyt',
          },
          {
            id: 'robi-corner-folyt-ajto',
            text: 'Ki jött be ma az ajtón, aki érdekes volt?',
            reaction:
              'Csak Dénes, aki háromszor jött be, mert kétszer kiment, és közben elfelejtette, hogy már bent van. A harmadik belépésnél úgy köszönt, mintha most érkezett volna a vonatról.',
          },
        ],
      },
      {
        id: 'robi-otlet-folyt',
        topic: 'A sörszín-próba',
        text: 'A sörszín-próba tudományos része egyszerű: fogunk három sört, és addig iszunk, amíg a meccs eredménye kiderül. Ha nem derül ki, legalább jól érezzük magunkat.',
        lines: [
          'A sörszín-próba tudományos része egyszerű: fogunk három sört, és addig iszunk, amíg a meccs eredménye kiderül. Ha nem derül ki, legalább jól érezzük magunkat.',
          'A kontrollcsoport Dénes lesz, mert ő nem hajlandó részt venni a kísérletben, és azt mondja, hogy a tudományt is meg kell szavazni. A szavazás egyhangú volt: egy nem.',
          'A végeredmény az lesz, hogy minden sör világos, és a meccs eredményét utólag kitaláljuk. A tudomány néha így segít a társaságnak.',
        ],
        choices: [
          {
            id: 'robi-otlet-folyt-kontroll',
            text: 'Dénes jó kontrollcsoport. Ő legalább kiszámítható.',
            reaction:
              'Dénes a legkiszámíthatóbb ember, akit ismerek. Mindig ugyanazt a kávét kéri, mindig ugyanarról a meccsről beszél, és mindig ugyanazt a mondatot mondja, amikor fizetni kell. Ez a tudomány alapja.',
            nextNodeId: 'robi-karrier-folyt',
          },
          {
            id: 'robi-otlet-folyt-eredmeny',
            text: 'Ha minden sör világos, akkor mi értelme a kísérletnek?',
            reaction:
              'Az értelme az, hogy közben együtt ülünk, és van miről beszélni. A kísérlet sikertelen lehet, de az este nem. Ezt ne írd le, mert holnap már nem fogom ilyen szépen megfogalmazni.',
          },
        ],
      },
      {
        id: 'robi-karrier-folyt',
        topic: 'A kapus és a lány',
        text: 'A kapus a szomszédom, és azóta is minden reggel rám köszön. Ez szerintem nagyobb győzelem, mint egy gól. A gólt úgysem látta senki.',
        lines: [
          'A kapus a szomszédom, és azóta is minden reggel rám köszön. Ez szerintem nagyobb győzelem, mint egy gól. A gólt úgysem látta senki.',
          'A lánya azóta férjhez ment, és egyszer meghívott minket vacsorára. A kapus is ott volt. Végig a fociról beszéltünk, és senki nem hozta szóba a régi lövést. Ez a felnőtt élet.',
          'Azóta minden reggel ráköszönök, és ő is rám. A kerítésen át. Ez a legjobb barátság, amit egy kapussal valaha kötöttem.',
        ],
        choices: [
          {
            id: 'robi-karrier-folyt-vacsora',
            text: 'Végül is a kapus megbocsátott.',
            reaction:
              'Megbocsátott, mert rájött, hogy a lány boldog, és mert a vacsoránál én mostam el a tányérokat. A tányérok elmosása nagyobb bocsánatkérés, mint bármilyen szó.',
            nextNodeId: 'robi-kor-folyt',
          },
          {
            id: 'robi-karrier-folyt-foci',
            text: 'A foci összehozza az embereket.',
            reaction:
              'Összehozza, szétválasztja, és néha a szomszéd kerítéséhez vezeti. De mindig ad valamit, amiről másnap lehet beszélni. Ez pedig a presszó fő funkciója.',
          },
        ],
      },
      {
        id: 'robi-kor-folyt',
        topic: 'A kabát és a kapu',
        text: 'A kapu mindig ugyanott van, de este néha nehéz megtalálni. A kabát pedig olyan, mint a barátság: ha egyszer felveszed, utána már nem szívesen adod vissza.',
        lines: [
          'A kapu mindig ugyanott van, de este néha nehéz megtalálni. A kabát pedig olyan, mint a barátság: ha egyszer felveszed, utána már nem szívesen adod vissza.',
          'A múlt héten a kabátomat a sarokasztalon találtam meg, a cipőmet pedig a pult alatt. A kulcsot Kata őrizte. Azt mondta, hogy a kulcs az üzlet része, mert mindenki visszajön érte.',
          'A kapu előtt mindig megállunk egy percre, és megbeszéljük, ki mit felejtett el. Általában mindenki elfelejt valamit. Ez a Gránit presszó legfontosabb rituáléja.',
        ],
        drunkenText:
          'A kapu mindig ugyanott van, de este néha nehéz megtalálni. A kabát olyan, mint a barátság: ha egyszer felveszed, utána már nem szívesen adod vissza. A kaput viszont igen.',
        drunkenLines: [
          'A kapu mindig ugyanott van, de este néha nehéz megtalálni. A kabát olyan, mint a barátság: ha egyszer felveszed, utána már nem szívesen adod vissza. A kaput viszont igen.',
          'A múlt héten a kabátomat a sarokasztalon találtam meg, a cipőmet pedig a pult alatt. A kulcsot Kata őrizte. Azt mondta, hogy a kulcs az üzlet része, mert mindenki visszajön érte. Én ma három kulcsot is visszahoztam.',
          'A kapu előtt mindig megállunk egy percre, és megbeszéljük, ki mit felejtett el. Általában mindenki elfelejt valamit. Ez a Gránit presszó legfontosabb rituáléja, és ma éppen én vagyok a soros.',
        ],
        choices: [
          {
            id: 'robi-kor-folyt-kabát',
            text: 'Add ide a kabátod, én viszem. Te csak a kaput találd meg.',
            reaction:
              'Köszönöm. A kaput általában megtalálom, de a kabátot nem. Ez a munkamegosztás életem legjobb döntése volt, és még csak nem is kellett hozzá tárgyalás.',
          },
          {
            id: 'robi-kor-folyt-holnap',
            text: 'Holnap újra itt találkozunk, és folytatjuk.',
            reaction:
              'Holnap újra itt. A meccs új lesz, a sör új lesz, de a társaság ugyanaz. Ez a legjobb dolog a Gránit presszóban: az ember tudja, hova jöjjön vissza.',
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
  kata: CHARACTER_DIALOGUES[0],
  denes: CHARACTER_DIALOGUES[1],
  jani: CHARACTER_DIALOGUES[2],
  robi: CHARACTER_DIALOGUES[3],
};

const DIALOGUE_GUEST_IDS: readonly DialogueGuestId[] = [
  'kata',
  'denes',
  'jani',
  'robi',
];

const DIALOGUE_REGULAR_IDS: readonly DialogueRegularId[] = [
  'denes',
  'jani',
  'robi',
];

export function isDialogueGuestId(
  value: string | null | undefined,
): value is DialogueGuestId {
  return (
    value !== null &&
    value !== undefined &&
    DIALOGUE_GUEST_IDS.includes(value as DialogueGuestId)
  );
}

export function isDialogueRegularId(
  value: string | null | undefined,
): value is DialogueRegularId {
  return (
    value !== null &&
    value !== undefined &&
    DIALOGUE_REGULAR_IDS.includes(value as DialogueRegularId)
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

/** Every node of a dialogue: the openers plus the continuation nodes. */
export function getDialogueNodes(
  dialogue: CharacterDialogue,
): readonly DialoguePrompt[] {
  return [...dialogue.prompts, ...(dialogue.nodes ?? [])];
}

export function getDialogueNode(
  dialogue: CharacterDialogue | null | undefined,
  nodeId: string | null | undefined,
): DialoguePrompt | undefined {
  if (!dialogue || nodeId === null || nodeId === undefined) {
    return undefined;
  }

  return getDialogueNodes(dialogue).find((node) => node.id === nodeId);
}

/**
 * Re-opening a character walks through the openers in order. The index wraps
 * around, so a very persistent visitor eventually hears every story again.
 */
export function getCharacterStartPrompt(
  dialogue: CharacterDialogue | null | undefined,
  visitIndex: number,
): DialoguePrompt | undefined {
  if (!dialogue || dialogue.prompts.length === 0) {
    return undefined;
  }

  const safeIndex = Number.isFinite(visitIndex)
    ? Math.abs(Math.trunc(visitIndex))
    : 0;

  return dialogue.prompts[safeIndex % dialogue.prompts.length];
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

/** The multi-line delivery of a node, with a single-line fallback. */
export function resolvePromptLines(
  prompt: DialoguePrompt,
  drunken: boolean,
): readonly string[] {
  if (drunken && prompt.drunkenLines && prompt.drunkenLines.length > 0) {
    return prompt.drunkenLines;
  }

  if (prompt.lines && prompt.lines.length > 0) {
    return prompt.lines;
  }

  return [resolvePromptText(prompt, drunken)];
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

/** Node the chosen answer leads to, or `undefined` for an ending branch. */
export function resolveChoiceNextNodeId(
  choice: DialogueChoice,
  drunken: boolean,
): string | undefined {
  return drunken && choice.drunkenNextNodeId
    ? choice.drunkenNextNodeId
    : choice.nextNodeId;
}
