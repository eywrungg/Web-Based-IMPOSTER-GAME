import type { WordPack } from './types';

const GEMINI_API_KEY = import.meta.env?.VITE_GEMINI_API_KEY || '';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const HISTORY_STORAGE_KEY = 'imposter-round-history-v1';
const HISTORY_LIMIT = 80;

interface WordData {
  word: string;
  description: string;
  imposterHint: string;
}

interface RoundHistoryItem extends WordData {
  topic: string;
  packId: string;
  createdAt: string;
}

type ValidationIssue = 'word-empty' | 'topic-echo' | 'hint-leaks-word' | 'duplicate' | 'too-complex';

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function compactText(value: string) {
  return normalizeText(value).replace(/\s+/g, '');
}

function safeJsonParse<T>(value: string | null, fallback: T): T {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function getRoundHistory(): RoundHistoryItem[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const data=safeJsonParse<RoundHistoryItem[]>(window.localStorage.getItem(HISTORY_STORAGE_KEY), []);
    return Array.isArray(data)?data.filter(item=>item&&typeof item.word==='string'&&typeof item.imposterHint==='string'&&typeof item.topic==='string'):[];
  } catch { return []; }
}

export function clearRoundHistory() {
  if (typeof window === 'undefined') {
    return;
  }

  try { window.localStorage.removeItem(HISTORY_STORAGE_KEY); } catch { /* unavailable storage */ }
}

function saveRoundHistory(history: RoundHistoryItem[]) {
  if (typeof window === 'undefined') {
    return;
  }

  try { window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT))); } catch { /* storage must not block play */ }
}

function rememberRound(pack: WordPack, data: WordData) {
  const history = getRoundHistory();
  const nextItem: RoundHistoryItem = {
    ...data,
    topic: pack.name,
    packId: pack.id,
    createdAt: new Date().toISOString(),
  };

  saveRoundHistory([nextItem, ...history]);
}

function isDuplicate(pack: WordPack, data: WordData, history = getRoundHistory()) {
  const topic = normalizeText(pack.name);
  const word = normalizeText(data.word);
  const hint = normalizeText(data.imposterHint);

  return history.some((item) => {
    const sameTopic = normalizeText(item.topic) === topic || item.packId === pack.id;

    if (!sameTopic) {
      return false;
    }

    return normalizeText(item.word) === word || normalizeText(item.imposterHint) === hint;
  });
}

function validateWordData(pack: WordPack, data: WordData, history = getRoundHistory()): ValidationIssue | null {
  if (!data || typeof data.word !== 'string' || typeof data.description !== 'string' || typeof data.imposterHint !== 'string') return 'word-empty';
  const word = normalizeText(data.word);
  const hint = normalizeText(data.imposterHint);
  const compactTopic = compactText(pack.name);
  const compactWord = compactText(data.word);

  if (!word || !data.description.trim() || !hint) {
    return 'word-empty';
  }

  if (word.split(' ').length > 4 || data.word.length > 34 || hint.split(' ').length > 7 || normalizeText(data.description).split(' ').length > 12) {
    return 'too-complex';
  }

  if (
    compactWord === compactTopic ||
    compactTopic.includes(compactWord) ||
    compactWord.includes(compactTopic)
  ) {
    return 'topic-echo';
  }

  if (hint.includes(word) || word.includes(hint)) {
    return 'hint-leaks-word';
  }

  if (isDuplicate(pack, data, history)) {
    return 'duplicate';
  }

  return null;
}

function parseWordData(text: string): WordData {
  const cleanedText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleanedText) as WordData;
}

async function requestWord(prompt: string, temperature = 0.65): Promise<WordData> {
  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(12000),
    headers: {
      'Content-Type': 'application/json',
      'X-goog-api-key': GEMINI_API_KEY,
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }],
      }],
      generationConfig: {
        temperature,
        topK: 64,
        topP: 0.95,
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = await response.json();
  const parts=data.candidates?.[0]?.content?.parts;
  const text=Array.isArray(parts)?parts.filter((part:{thought?:boolean;text?:string})=>!part.thought&&typeof part.text==='string').map((part:{text:string})=>part.text).join(''):'';

  if (!text) {
    throw new Error('No response from AI');
  }

  return parseWordData(text);
}

function historyPromptBlock(pack: WordPack) {
  const recent = getRoundHistory()
    .filter((item) => item.packId === pack.id || normalizeText(item.topic) === normalizeText(pack.name))
    .slice(0, 16);

  if (recent.length === 0) {
    return 'No previous JSON history for this topic yet.';
  }

  return JSON.stringify(
    recent.map((item) => ({
      topic: item.topic,
      word: item.word,
      imposterHint: item.imposterHint,
    })),
    null,
    2,
  );
}

function buildPrompt(pack: WordPack, issue?: ValidationIssue) {
  return `You create content for a pass-and-play social deduction word game.

Players:
- Crewmates see the same exact secret word.
- Imposters see only a hint.
- Everyone gives short clues, debates, votes, then reveals.

Topic/category: "${pack.name}"
Topic description: "${pack.description}"

Recent JSON history to avoid:
${historyPromptBlock(pack)}

Hard rules:
- Return exactly one JSON object. No markdown.
- The secret word must be one specific item, title, person, place, object, song, food, brand, activity, or named example INSIDE the topic.
- Choose EASY difficulty only: a widely recognized everyday word, popular name, or familiar title. Most teenagers and casual players in the Philippines should recognize it immediately.
- Prefer 1–2 simple words; use up to 4 only for a famous name/title. Avoid rare species, jargon, technical terms, obscure celebrities, old niche references and abstract concepts.
- Use simple English (or familiar Filipino names when relevant to the topic). No academic vocabulary.
- The hint must be 1–7 plain words, concrete but broad enough for multiple answers. Examples: Pizza → "Often shared with friends"; Dog → "A common pet"; Basketball → "Played with a team".
- Never include the secret word in its hint, and never use a riddle or a philosophical sentence.
- The secret word must NOT be the topic/category itself.
- If the topic is an acronym or broad label, do not use that acronym as the word. Example: for "OPM", valid words are "Eraserheads", "Kathang Isip", "Harana", or "Ben&Ben"; invalid word is "OPM".
- Do not repeat any word or imposterHint in the recent JSON history.
- The hint must not contain the secret word or obvious word fragments.
- The hint should help an imposter sound plausible, but still be vague enough to fit several answers in the same topic.

${issue ? `The previous candidate failed validation because of: ${issue}. Generate a different answer.` : ''}

JSON shape:
{
  "word": "specific answer inside the topic, never the topic itself",
  "description": "simple 3–8 word factual description",
  "imposterHint": "simple concrete hint of 1–7 words"
}`;
}

async function generateWithGemini(pack: WordPack) {
  let issue: ValidationIssue | undefined;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const data = await requestWord(buildPrompt(pack, issue), 0.65 - attempt * 0.12);
    const nextIssue = validateWordData(pack, data);

    if (!nextIssue) {
      rememberRound(pack, data);
      return data;
    }

    issue = nextIssue;
  }

  throw new Error(`AI generated invalid content: ${issue ?? 'unknown'}`);
}

const fallbackWords: Record<string, WordData[]> = {
  everyday: [
    {"word":"Umbrella","description":"Keeps you dry in rain","imposterHint":"Useful outside"},
    {"word":"Pillow","description":"Soft support for your head","imposterHint":"Used at night"},
    {"word":"Toothbrush","description":"Tool for cleaning teeth","imposterHint":"Used every morning"},
    {"word":"Mirror","description":"Shows your reflection","imposterHint":"Found in many rooms"},
    {"word":"Spoon","description":"Tool for eating food","imposterHint":"Often made of metal"},
    {"word":"Chair","description":"Furniture for sitting","imposterHint":"Found in homes"},
    {"word":"Shoes","description":"Something worn on feet","imposterHint":"Used when going out"},
    {"word":"Clock","description":"Shows the time","imposterHint":"Often hangs on walls"},
    {"word":"Refrigerator","description":"Keeps food cold","imposterHint":"Found in kitchens"},
    {"word":"Scissors","description":"Tool for cutting things","imposterHint":"Can be sharp"},
    {"word":"Backpack","description":"Bag carried on your back","imposterHint":"Used for school or travel"},
    {"word":"Fan","description":"Device that moves air","imposterHint":"Useful on hot days"},
    {"word":"Soap","description":"Used for washing","imposterHint":"Often smells nice"},
    {"word":"Towel","description":"Cloth used for drying","imposterHint":"Found in bathrooms"},
    {"word":"Notebook","description":"Pages for writing notes","imposterHint":"Used by students"},
    {"word":"Bottle","description":"Container for liquids","imposterHint":"Often carried outside"},
  ],
  filipino: [
    {"word":"Adobo","description":"Filipino meat dish","imposterHint":"Often eaten with rice"},
    {"word":"Jeepney","description":"Colorful public transport vehicle","imposterHint":"Seen on the road"},
    {"word":"Halo-halo","description":"Cold Filipino sweet dessert","imposterHint":"Popular on hot days"},
    {"word":"Sinigang","description":"Filipino sour soup","imposterHint":"A family meal"},
    {"word":"Taho","description":"Soft tofu sweet snack","imposterHint":"Sold in the morning"},
    {"word":"Lumpia","description":"Filipino spring rolls","imposterHint":"Common at parties"},
    {"word":"Karaoke","description":"Singing with recorded music","imposterHint":"Fun with friends"},
    {"word":"Pandesal","description":"Popular Filipino bread","imposterHint":"Often eaten at breakfast"},
    {"word":"Tricycle","description":"Three-wheeled public vehicle","imposterHint":"Used for short trips"},
    {"word":"Balut","description":"Cooked developing duck egg","imposterHint":"Popular street food"},
    {"word":"Sari-sari Store","description":"Small neighborhood shop","imposterHint":"Sells everyday things"},
    {"word":"Banana Cue","description":"Fried sweet banana snack","imposterHint":"Sold on the street"},
    {"word":"Lechon","description":"Roasted whole pig","imposterHint":"Served at celebrations"},
    {"word":"Parol","description":"Star-shaped Christmas decoration","imposterHint":"Seen during holidays"},
    {"word":"Sisig","description":"Filipino chopped meat dish","imposterHint":"Often served hot"},
    {"word":"Buko Juice","description":"Drink from young coconut","imposterHint":"Refreshes you on hot days"},
  ],
  animals: [
    {"word":"Dog","description":"Common pet that barks","imposterHint":"Lives with people"},
    {"word":"Cat","description":"Common pet that meows","imposterHint":"Often sleeps"},
    {"word":"Lion","description":"Large wild cat","imposterHint":"Found in the wild"},
    {"word":"Monkey","description":"Animal that climbs trees","imposterHint":"Often seen at zoos"},
    {"word":"Rabbit","description":"Small animal with long ears","imposterHint":"Can be a pet"},
    {"word":"Horse","description":"Large animal people ride","imposterHint":"Often lives on farms"},
    {
      word: 'Elephant',
      description: 'Large animal with a trunk',
      imposterHint: 'A big animal',
    },
    {
      word: 'Dolphin',
      description: 'Ocean animal that jumps',
      imposterHint: 'Lives in water',
    },
    {
      word: 'Eagle',
      description: 'Large bird with sharp claws',
      imposterHint: 'Can fly',
    },
    {
      word: 'Penguin',
      description: 'Bird that cannot fly',
      imposterHint: 'Likes cold places',
    },
  ],
  food: [
    {"word":"Adobo","description":"Filipino meat dish","imposterHint":"Often served with rice"},
    {"word":"Ice Cream","description":"Sweet frozen dessert","imposterHint":"Eaten on hot days"},
    {"word":"Fries","description":"Fried pieces of potato","imposterHint":"Often a side dish"},
    {"word":"Fried Chicken","description":"Chicken cooked in oil","imposterHint":"A popular meal"},
    {"word":"Pancakes","description":"Flat cakes served warm","imposterHint":"Often eaten at breakfast"},
    {"word":"Siomai","description":"Small steamed dumplings","imposterHint":"A popular snack"},
    {
      word: 'Pizza',
      description: 'Flat bread with cheese',
      imposterHint: 'Often shared with friends',
    },
    {
      word: 'Sushi',
      description: 'Japanese rice and fish',
      imposterHint: 'Often eaten with chopsticks',
    },
    {
      word: 'Burger',
      description: 'Meat and bread sandwich',
      imposterHint: 'A popular fast food',
    },
    {
      word: 'Pasta',
      description: 'Noodles served with sauce',
      imposterHint: 'Often eaten for dinner',
    },
  ],
  movies: [
    {"word":"Frozen","description":"Animated movie about sisters","imposterHint":"Has famous songs"},
    {"word":"Shrek","description":"Animated movie about an ogre","imposterHint":"A funny movie"},
    {"word":"Spider-Man","description":"Movie about a masked hero","imposterHint":"Has action scenes"},
    {"word":"Minions","description":"Animated movie with yellow characters","imposterHint":"A family movie"},
    {
      word: 'Inception',
      description: 'Movie about dreams',
      imposterHint: 'A popular action movie',
    },
    {
      word: 'Avatar',
      description: 'Movie with blue characters',
      imposterHint: 'A fictional world',
    },
    {
      word: 'Titanic',
      description: 'Movie about a sinking ship',
      imposterHint: 'A famous love story',
    },
    {
      word: 'Interstellar',
      description: 'Movie about space travel',
      imposterHint: 'A science fiction movie',
    },
  ],
  sports: [
    {"word":"Volleyball","description":"Sport with a ball and net","imposterHint":"Requires teamwork"},
    {"word":"Badminton","description":"Sport with a shuttlecock","imposterHint":"Uses a racket"},
    {"word":"Boxing","description":"Sport with two fighters","imposterHint":"Uses gloves"},
    {"word":"Running","description":"Moving quickly on foot","imposterHint":"Needs stamina"},
    {
      word: 'Basketball',
      description: 'Sport with a ball and hoop',
      imposterHint: 'Played with a team',
    },
    {
      word: 'Tennis',
      description: 'Sport with rackets and a net',
      imposterHint: 'Often played outdoors',
    },
    {
      word: 'Swimming',
      description: 'Moving through water',
      imposterHint: 'Can be a race',
    },
    {
      word: 'Soccer',
      description: 'Sport with goals and a ball',
      imposterHint: 'Played on a field',
    },
  ],
  technology: [
    {"word":"Headphones","description":"Device for listening to audio","imposterHint":"Often worn"},
    {"word":"Keyboard","description":"Device for typing","imposterHint":"Used with computers"},
    {"word":"Camera","description":"Device that takes pictures","imposterHint":"Used on trips"},
    {"word":"Charger","description":"Device that gives power","imposterHint":"Easy to forget"},
    {
      word: 'Smartphone',
      description: 'Phone with a touch screen',
      imposterHint: 'Used every day',
    },
    {
      word: 'Laptop',
      description: 'Portable computer',
      imposterHint: 'Used for work or school',
    },
    {
      word: 'Smartwatch',
      description: 'Watch with a digital screen',
      imposterHint: 'Can track your steps',
    },
    {
      word: 'Drone',
      description: 'Small remote controlled aircraft',
      imposterHint: 'Can take photos',
    },
  ],
  countries: [
    {"word":"Philippines","description":"Island country in Southeast Asia","imposterHint":"Has many islands"},
    {"word":"Thailand","description":"Country in Southeast Asia","imposterHint":"Popular with tourists"},
    {"word":"Canada","description":"Country in North America","imposterHint":"Has large forests"},
    {"word":"South Korea","description":"Country in East Asia","imposterHint":"Known for entertainment"},
    {
      word: 'Japan',
      description: 'Island country in Asia',
      imposterHint: 'Known for its food',
    },
    {
      word: 'France',
      description: 'Country in Western Europe',
      imposterHint: 'Popular tourist destination',
    },
    {
      word: 'Brazil',
      description: 'Country in South America',
      imposterHint: 'Known for sports',
    },
    {
      word: 'Norway',
      description: 'Country in Northern Europe',
      imposterHint: 'Has cold weather',
    },
  ],
};

const customFallbacks: Array<{ keywords: string[]; words: WordData[] }> = [
  {
    keywords: ['opm', 'opmas', 'original pilipino music', 'filipino music'],
    words: [
      {
        word: 'Eraserheads',
      description: 'Famous Filipino band',
      imposterHint: 'Popular with older fans',
      },
      {
        word: 'Kathang Isip',
      description: 'Song by Ben and Ben',
      imposterHint: 'About feelings',
      },
      {
        word: 'Harana',
      description: 'Famous Filipino love song',
      imposterHint: 'A romantic song',
      },
      {
        word: 'Buwan',
      description: 'Song by Juan Karlos',
      imposterHint: 'Popular love song',
      },
    ],
  },
  {
    keywords: ['tiktok', 'trend', 'viral'],
    words: [
      {
        word: 'Dance Challenge',
      description: 'A dance video trend',
      imposterHint: 'People copy each other',
      },
      {
        word: 'Storytime',
      description: 'Video telling a personal story',
      imposterHint: 'Usually involves talking',
      },
      {
        word: 'Duet',
      description: 'Video next to another video',
      imposterHint: 'A way to react',
      },
    ],
  },
  {
    keywords: ['campus', 'school', 'college'],
    words: [
      {
        word: 'Group Project',
      description: 'Assignment done by a group',
      imposterHint: 'Requires teamwork',
      },
      {
        word: 'Cafeteria',
      description: 'Place to eat at school',
      imposterHint: 'Busy during breaks',
      },
      {
        word: 'Final Exam',
      description: 'Test at the end of class',
      imposterHint: 'Students prepare for it',
      },
    ],
  },
  {
    keywords: ['kdrama', 'k drama', 'korean drama'],
    words: [
      {
        word: 'Crash Landing on You',
      description: 'Popular Korean romance show',
      imposterHint: 'A love story',
      },
      {
        word: 'Goblin',
      description: 'Popular Korean fantasy show',
      imposterHint: 'Has magical elements',
      },
      {
        word: 'Reply 1988',
      description: 'Korean show about friends',
      imposterHint: 'About family and friends',
      },
    ],
  },
  {
    keywords: ['filipino snacks', 'pinoy snacks', 'snack'],
    words: [
      {
        word: 'Choc Nut',
      description: 'Filipino chocolate candy',
      imposterHint: 'A sweet treat',
      },
      {
        word: 'Piattos',
      description: 'Popular potato chips',
      imposterHint: 'A crunchy snack',
      },
      {
        word: 'Nova',
      description: 'Popular grain chips',
      imposterHint: 'Comes in a bag',
      },
    ],
  },
  {
    keywords: ['mobile games', 'mobile game', 'games'],
    words: [
      {
        word: 'Mobile Legends',
      description: 'Popular team battle game',
      imposterHint: 'Played with friends',
      },
      {
        word: 'Genshin Impact',
      description: 'Game with an open world',
      imposterHint: 'Explore different places',
      },
      {
        word: 'Call of Duty Mobile',
      description: 'Popular phone shooting game',
      imposterHint: 'Has team matches',
      },
    ],
  },
];


function chooseNonDuplicate(pack: WordPack, options: WordData[]) {
  const history = getRoundHistory();
  const available = options.filter((option) => !validateWordData(pack, option, history));
  const pool = available.length > 0 ? available : [...options].sort((a,b) => {
    const index = (w: WordData) => history.findIndex(h=>normalizeText(h.word)===normalizeText(w.word));
    return index(b)-index(a);
  }).slice(0, Math.max(1, Math.floor(options.length/2)));
  const randomIndex = Math.floor(Math.random() * pool.length);
  const data = pool[randomIndex];
  rememberRound(pack, data);
  return data;
}

function generateFallbackWord(pack: WordPack): WordData {
  const packWords = fallbackWords[pack.id] || fallbackWords.animals;
  return chooseNonDuplicate(pack, packWords);
}

function generateCustomFallback(topic: string): WordData {
  const pack: WordPack = {
    id: `custom-${compactText(topic) || 'topic'}`,
    name: topic,
    description: `Custom social topic: ${topic}`,
    icon: 'spark',
  };
  const normalizedTopic = normalizeText(topic);
  const matched = customFallbacks.find((fallback) =>
    fallback.keywords.some((keyword) => normalizedTopic.includes(normalizeText(keyword))),
  );

  if (matched) return chooseNonDuplicate(pack, matched.words);
  const known = Object.keys(fallbackWords).find(key => normalizedTopic === key || normalizedTopic.includes(key));
  if (known) return chooseNonDuplicate(pack, fallbackWords[known]);
  throw new Error('Custom topic requires an available AI connection.');
}

export async function generateWordFromPack(pack: WordPack): Promise<WordData> {
  return generateFallbackWord(pack);
}

export async function generateCustomWordPack(topic: string): Promise<WordData> {
  const customPack: WordPack = {
    id: `custom-${compactText(topic) || Date.now()}`,
    name: topic.trim(),
    description: `Custom social topic: ${topic.trim()}`,
    icon: 'spark',
  };

  if (!GEMINI_API_KEY) {
    return generateCustomFallback(topic);
  }

  try {
    return await generateWithGemini(customPack);
  } catch (error) {
    console.warn('Custom word generation unavailable:', error instanceof Error?error.name:'Unknown error');
    return generateCustomFallback(topic);
  }
}
