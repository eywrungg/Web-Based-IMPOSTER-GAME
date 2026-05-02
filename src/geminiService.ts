import type { WordPack } from './types';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';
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

type ValidationIssue = 'word-empty' | 'topic-echo' | 'hint-leaks-word' | 'duplicate';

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

  return safeJsonParse<RoundHistoryItem[]>(window.localStorage.getItem(HISTORY_STORAGE_KEY), []);
}

export function clearRoundHistory() {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(HISTORY_STORAGE_KEY);
}

function saveRoundHistory(history: RoundHistoryItem[]) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT)));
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
  const word = normalizeText(data.word);
  const hint = normalizeText(data.imposterHint);
  const compactTopic = compactText(pack.name);
  const compactWord = compactText(data.word);

  if (!word || !data.description.trim() || !hint) {
    return 'word-empty';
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

async function requestWord(prompt: string, temperature = 1.05): Promise<WordData> {
  const response = await fetch(GEMINI_API_URL, {
    method: 'POST',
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
        maxOutputTokens: 420,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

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
- The secret word must NOT be the topic/category itself.
- If the topic is an acronym or broad label, do not use that acronym as the word. Example: for "OPM", valid words are "Eraserheads", "Kathang Isip", "Harana", or "Ben&Ben"; invalid word is "OPM".
- Do not repeat any word or imposterHint in the recent JSON history.
- The hint must not contain the secret word or obvious word fragments.
- The hint should help an imposter sound plausible, but still be vague enough to fit several answers in the same topic.

${issue ? `The previous candidate failed validation because of: ${issue}. Generate a different answer.` : ''}

JSON shape:
{
  "word": "specific answer inside the topic, never the topic itself",
  "description": "brief 4-8 word factual description",
  "imposterHint": "vague but useful hint for bluffing"
}`;
}

async function generateWithGemini(pack: WordPack) {
  let issue: ValidationIssue | undefined;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const data = await requestWord(buildPrompt(pack, issue), 1.05 + attempt * 0.12);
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
  animals: [
    {
      word: 'Elephant',
      description: 'Largest land mammal with trunk',
      imposterHint: 'Memory and social bonds matter here',
    },
    {
      word: 'Dolphin',
      description: 'Intelligent marine mammal species',
      imposterHint: 'Communication style is unusually sophisticated',
    },
    {
      word: 'Eagle',
      description: 'Powerful bird of prey',
      imposterHint: 'Symbolism often matters as much as biology',
    },
    {
      word: 'Penguin',
      description: 'Flightless cold-climate bird',
      imposterHint: 'Adaptation is part of the appeal',
    },
  ],
  food: [
    {
      word: 'Pizza',
      description: 'Flatbread dish with toppings',
      imposterHint: 'Customization can get surprisingly personal',
    },
    {
      word: 'Sushi',
      description: 'Japanese vinegared rice dish',
      imposterHint: 'Freshness changes the whole experience',
    },
    {
      word: 'Burger',
      description: 'Stacked sandwich with patty',
      imposterHint: 'Assembly order affects the result',
    },
    {
      word: 'Pasta',
      description: 'Wheat-based noodle dish',
      imposterHint: 'Timing makes a bigger difference than expected',
    },
  ],
  movies: [
    {
      word: 'Inception',
      description: 'Nolan dream heist thriller',
      imposterHint: 'Layers make simple answers suspicious',
    },
    {
      word: 'Avatar',
      description: 'Cameron sci-fi epic',
      imposterHint: 'Visual immersion is central to the memory',
    },
    {
      word: 'Titanic',
      description: 'Historical disaster romance',
      imposterHint: 'A known ending still carries drama',
    },
    {
      word: 'Interstellar',
      description: 'Space exploration drama',
      imposterHint: 'Science and emotion are both debated',
    },
  ],
  sports: [
    {
      word: 'Basketball',
      description: 'Indoor court team sport',
      imposterHint: 'Vertical space changes the strategy',
    },
    {
      word: 'Tennis',
      description: 'Racket sport with net',
      imposterHint: 'Mental rhythm can decide everything',
    },
    {
      word: 'Swimming',
      description: 'Competitive aquatic racing',
      imposterHint: 'Technique matters more than it first appears',
    },
    {
      word: 'Soccer',
      description: 'Global field team sport',
      imposterHint: 'Spacing and patience create chances',
    },
  ],
  technology: [
    {
      word: 'Smartphone',
      description: 'Portable touchscreen computer',
      imposterHint: 'Battery trade-offs shape daily use',
    },
    {
      word: 'Laptop',
      description: 'Portable personal computer',
      imposterHint: 'Portability and power keep competing',
    },
    {
      word: 'Smartwatch',
      description: 'Wearable digital device',
      imposterHint: 'Small screens force strange decisions',
    },
    {
      word: 'Drone',
      description: 'Remote controlled flying device',
      imposterHint: 'Location rules can change the plan',
    },
  ],
  countries: [
    {
      word: 'Japan',
      description: 'East Asian island nation',
      imposterHint: 'Tradition and modernity sit close together',
    },
    {
      word: 'France',
      description: 'Western European country',
      imposterHint: 'Taste and history are often discussed',
    },
    {
      word: 'Brazil',
      description: 'Largest South American country',
      imposterHint: 'Scale and energy are hard to ignore',
    },
    {
      word: 'Norway',
      description: 'Scandinavian Nordic country',
      imposterHint: 'Nature shapes much of the image',
    },
  ],
};

const customFallbacks: Array<{ keywords: string[]; words: WordData[] }> = [
  {
    keywords: ['opm', 'opmas', 'original pilipino music', 'filipino music'],
    words: [
      {
        word: 'Eraserheads',
        description: 'Iconic Filipino alternative band',
        imposterHint: 'Nostalgia does a lot of heavy lifting here',
      },
      {
        word: 'Kathang Isip',
        description: 'Ben&Ben folk-pop song',
        imposterHint: 'Feelings are easier to discuss than details',
      },
      {
        word: 'Harana',
        description: 'Classic Filipino serenade song',
        imposterHint: 'Romance and tradition overlap strongly',
      },
      {
        word: 'Buwan',
        description: 'Juan Karlos hit song',
        imposterHint: 'A dramatic mood is part of the appeal',
      },
    ],
  },
  {
    keywords: ['tiktok', 'trend', 'viral'],
    words: [
      {
        word: 'Dance Challenge',
        description: 'Short-form viral routine',
        imposterHint: 'Timing matters more than originality',
      },
      {
        word: 'Storytime',
        description: 'Personal narrative video format',
        imposterHint: 'Delivery can make ordinary details addictive',
      },
      {
        word: 'Duet',
        description: 'Side-by-side reaction format',
        imposterHint: 'The response is half the content',
      },
    ],
  },
  {
    keywords: ['campus', 'school', 'college'],
    words: [
      {
        word: 'Group Project',
        description: 'Shared school assignment',
        imposterHint: 'Fair contribution is always questionable',
      },
      {
        word: 'Cafeteria',
        description: 'School dining area',
        imposterHint: 'Routine choices become oddly personal',
      },
      {
        word: 'Final Exam',
        description: 'Major end-term test',
        imposterHint: 'Preparation style reveals personality fast',
      },
    ],
  },
  {
    keywords: ['kdrama', 'k drama', 'korean drama'],
    words: [
      {
        word: 'Crash Landing on You',
        description: 'Romantic Korean drama',
        imposterHint: 'The setting makes the romance complicated',
      },
      {
        word: 'Goblin',
        description: 'Fantasy romance Korean drama',
        imposterHint: 'Immortality changes the emotional stakes',
      },
      {
        word: 'Reply 1988',
        description: 'Nostalgic neighborhood drama',
        imposterHint: 'Small daily moments carry the weight',
      },
    ],
  },
  {
    keywords: ['filipino snacks', 'pinoy snacks', 'snack'],
    words: [
      {
        word: 'Choc Nut',
        description: 'Peanut milk chocolate candy',
        imposterHint: 'Texture is part of the memory',
      },
      {
        word: 'Piattos',
        description: 'Hexagonal potato chips',
        imposterHint: 'The shape is weirdly memorable',
      },
      {
        word: 'Nova',
        description: 'Multigrain Filipino chips',
        imposterHint: 'People debate whether it feels healthier',
      },
    ],
  },
  {
    keywords: ['mobile games', 'mobile game', 'games'],
    words: [
      {
        word: 'Mobile Legends',
        description: 'Mobile multiplayer battle arena',
        imposterHint: 'Team blame arrives very quickly',
      },
      {
        word: 'Genshin Impact',
        description: 'Open-world action RPG',
        imposterHint: 'Collecting becomes part of the lifestyle',
      },
      {
        word: 'Call of Duty Mobile',
        description: 'Mobile first-person shooter',
        imposterHint: 'Reflexes and loadouts both matter',
      },
    ],
  },
];

const genericCustomFallbacks: WordData[] = [
  {
    word: 'Inside Joke',
    description: 'Shared private group reference',
    imposterHint: 'Context decides whether it is funny',
  },
  {
    word: 'Playlist',
    description: 'Curated set of songs',
    imposterHint: 'Personal taste makes ranking difficult',
  },
  {
    word: 'Favorite Spot',
    description: 'Preferred place to hang out',
    imposterHint: 'Comfort matters more than popularity',
  },
  {
    word: 'Viral Moment',
    description: 'Widely shared cultural moment',
    imposterHint: 'People remember the reaction first',
  },
];

function chooseNonDuplicate(pack: WordPack, options: WordData[]) {
  const history = getRoundHistory();
  const available = options.filter((option) => !validateWordData(pack, option, history));
  const pool = available.length > 0 ? available : options;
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

  return chooseNonDuplicate(pack, matched?.words ?? genericCustomFallbacks);
}

export async function generateWordFromPack(pack: WordPack): Promise<WordData> {
  if (!GEMINI_API_KEY) {
    return generateFallbackWord(pack);
  }

  try {
    return await generateWithGemini(pack);
  } catch (error) {
    console.error('Error generating word with Gemini:', error);
    return generateFallbackWord(pack);
  }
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
    console.error('Error generating custom word:', error);
    return generateCustomFallback(topic);
  }
}
