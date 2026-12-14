import type { WordPack } from './types';
import { generateLocalWord, type LocalOptions } from './localAI.ts';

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
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/&/g, 'and')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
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
  return history.some((item) => {
    const sameTopic = normalizeText(item.topic) === topic || item.packId === pack.id;

    if (!sameTopic) {
      return false;
    }

    return normalizeText(item.word) === word;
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
    compactWord === compactTopic
  ) {
    return 'topic-echo';
  }

  if ((' '+hint+' ').includes(' '+word+' ') || (' '+word+' ').includes(' '+hint+' ')) {
    return 'hint-leaks-word';
  }

  if (isDuplicate(pack, data, history)) {
    return 'duplicate';
  }

  return null;
}

async function requestAIWord(pack: WordPack,signal?:AbortSignal): Promise<WordData> {
  const recent=getRoundHistory().filter(item=>normalizeText(item.topic)===normalizeText(pack.name)).slice(0,20).map(item=>item.word);
  const response=await fetch('/api/generate-word',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic:pack.name,recent}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(18000)]):AbortSignal.timeout(18000)});
  if(!response.ok) throw new Error('TOPIC_LOOKUP_UNAVAILABLE');
  const data: WordData=await response.json();
  if(validateWordData(pack,data,[]))throw new Error('INVALID_TOPIC_WORD');
  rememberRound(pack,data);
  return data;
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
  { keywords:["body","human body","body parts","human anatomy","anatomy","organs","organ","parts of the body","katawan","body organs"], words:[{"word":"Heart","description":"Organ that pumps blood","imposterHint":"Works all day"},{"word":"Brain","description":"Organ that controls the body","imposterHint":"Helps you think"},{"word":"Lungs","description":"Organs used for breathing","imposterHint":"Work when you inhale"},{"word":"Eyes","description":"Organs used for seeing","imposterHint":"Help you notice things"},{"word":"Nose","description":"Organ used for smelling","imposterHint":"Found on the face"},{"word":"Ear","description":"Organ used for hearing","imposterHint":"Detects sounds"},{"word":"Tongue","description":"Muscle used for tasting","imposterHint":"Found inside the mouth"},{"word":"Skin","description":"Outer covering of the body","imposterHint":"Protects you from outside"},{"word":"Teeth","description":"Hard structures used for chewing","imposterHint":"Used during meals"},{"word":"Hand","description":"Part used for holding things","imposterHint":"Helps you grab objects"},{"word":"Foot","description":"Part used for walking","imposterHint":"Touches the ground"},{"word":"Knee","description":"Joint that bends the leg","imposterHint":"Helps with movement"},{"word":"Elbow","description":"Joint that bends the arm","imposterHint":"Moves when you reach"},{"word":"Stomach","description":"Organ that digests food","imposterHint":"Works after meals"},{"word":"Kidney","description":"Organ that filters blood","imposterHint":"Helps remove waste"},{"word":"Liver","description":"Organ that processes nutrients","imposterHint":"Works inside the body"},{"word":"Bone","description":"Hard structure supporting the body","imposterHint":"Gives you shape"},{"word":"Muscle","description":"Tissue that helps you move","imposterHint":"Gets stronger with exercise"},{"word":"Finger","description":"Part used to touch things","imposterHint":"Useful for small tasks"},{"word":"Shoulder","description":"Joint connecting arm and torso","imposterHint":"Helps you lift things"},{"word":"Hair","description":"Strands growing on the skin","imposterHint":"Often needs grooming"},{"word":"Spine","description":"Bones supporting the back","imposterHint":"Helps you stand upright"},{"word":"Blood","description":"Liquid carrying oxygen around the body","imposterHint":"Moves through vessels"},{"word":"Thumb","description":"Short digit on the hand","imposterHint":"Helps you grip things"}] },
  { keywords:["classroom","class room","school supplies","classroom objects","classroom items","classroom things","school objects","school items","things in school","silid aralan"], words:[{"word":"Whiteboard","description":"A board for writing lessons","imposterHint":"Used during lessons"},{"word":"Pencil","description":"A tool for writing","imposterHint":"Found in a school bag"},{"word":"Desk","description":"A table for schoolwork","imposterHint":"Used by students"},{"word":"Eraser","description":"Removes pencil marks","imposterHint":"Helps fix mistakes"},{"word":"Ruler","description":"Measures straight lines","imposterHint":"Used for schoolwork"},{"word":"Notebook","description":"Pages for writing notes","imposterHint":"Often carried to school"},{"word":"Marker","description":"A pen with colored ink","imposterHint":"Used for writing on surfaces"},{"word":"Projector","description":"Displays images on a wall","imposterHint":"Used during presentations"},{"word":"Calculator","description":"A device for doing math","imposterHint":"Useful in some subjects"},{"word":"Textbook","description":"Book used for learning","imposterHint":"Contains lessons"},{"word":"Chalk","description":"A stick used for writing","imposterHint":"Used by teachers"},{"word":"School Bag","description":"Bag for carrying books","imposterHint":"Taken to school daily"},{"word":"Chair","description":"Seat for one person","imposterHint":"Found in most rooms"},{"word":"Pencil Case","description":"Small bag for writing tools","imposterHint":"Stores small objects"},{"word":"Scissors","description":"Tool used to cut paper","imposterHint":"Used in school projects"},{"word":"Glue","description":"Used to stick things together","imposterHint":"Useful for crafts"},{"word":"Bulletin Board","description":"Displays notices and schoolwork","imposterHint":"Often on a wall"},{"word":"Clock","description":"Shows the time","imposterHint":"Helps with schedules"},{"word":"Paper","description":"Thin sheet for writing","imposterHint":"Used in many activities"},{"word":"Highlighter","description":"Pen for marking important text","imposterHint":"Useful for studying"}] },
  { keywords:["beach","seaside","dagat","beach items"], words:[{"word":"Sandcastle","description":"A shape built from sand","imposterHint":"Made outdoors"},{"word":"Surfboard","description":"Board for riding waves","imposterHint":"Used in water"},{"word":"Seashell","description":"Hard covering from sea animals","imposterHint":"Often found on the shore"},{"word":"Sunscreen","description":"Protects skin from sunlight","imposterHint":"Useful on sunny days"},{"word":"Beach Ball","description":"Inflatable ball for games","imposterHint":"Fun with friends"},{"word":"Towel","description":"Cloth for drying off","imposterHint":"Often brought on trips"},{"word":"Flip Flops","description":"Open shoes for warm weather","imposterHint":"Worn outdoors"},{"word":"Umbrella","description":"Provides shade or rain cover","imposterHint":"Useful on hot days"}] },
  { keywords:["kitchen","cooking utensils","kitchen items","kitchen utensils","kusina"], words:[{"word":"Frying Pan","description":"Flat pan for cooking food","imposterHint":"Often used with heat"},{"word":"Spoon","description":"Tool for scooping food","imposterHint":"Used at meals"},{"word":"Knife","description":"Tool for cutting food","imposterHint":"Often has a handle"},{"word":"Cutting Board","description":"Flat surface for food preparation","imposterHint":"Used before cooking"},{"word":"Rice Cooker","description":"Machine for cooking rice","imposterHint":"Common in Filipino homes"},{"word":"Plate","description":"Flat dish for serving food","imposterHint":"Used at mealtime"},{"word":"Kettle","description":"Container for heating water","imposterHint":"Can get hot"},{"word":"Blender","description":"Machine for mixing ingredients","imposterHint":"Uses electricity"}] },
  { keywords:["bathroom","toilet items","comfort room","banyo"], words:[{"word":"Toothbrush","description":"Tool for cleaning teeth","imposterHint":"Used in the morning"},{"word":"Soap","description":"Used for washing","imposterHint":"Often smells nice"},{"word":"Towel","description":"Cloth for drying your body","imposterHint":"Used after washing"},{"word":"Mirror","description":"Shows your reflection","imposterHint":"Often mounted on a wall"},{"word":"Shampoo","description":"Liquid for washing hair","imposterHint":"Comes in a bottle"},{"word":"Toilet Paper","description":"Soft paper for cleaning","imposterHint":"Sold in rolls"}] },
  { keywords:["bedroom","bedroom items","sleeping room","kwarto"], words:[{"word":"Pillow","description":"Soft support for your head","imposterHint":"Used at night"},{"word":"Blanket","description":"Cloth that keeps you warm","imposterHint":"Used when resting"},{"word":"Bed","description":"Furniture for sleeping","imposterHint":"Found in a room"},{"word":"Alarm Clock","description":"Clock that makes a sound","imposterHint":"Helps with morning routines"},{"word":"Closet","description":"Space for storing clothes","imposterHint":"Often has doors"},{"word":"Lamp","description":"Device that gives light","imposterHint":"Useful at night"}] },
  { keywords:["transportation","vehicles","vehicle","transport","sasakyan"], words:[{"word":"Bus","description":"Large vehicle carrying passengers","imposterHint":"Often follows a route"},{"word":"Bicycle","description":"Two wheels moved by pedals","imposterHint":"Used outdoors"},{"word":"Motorcycle","description":"Motor vehicle with two wheels","imposterHint":"Requires balance"},{"word":"Train","description":"Vehicle that travels on tracks","imposterHint":"Carries many people"},{"word":"Jeepney","description":"Filipino public transport vehicle","imposterHint":"Common on city roads"},{"word":"Airplane","description":"Vehicle that flies","imposterHint":"Used for long trips"},{"word":"Boat","description":"Vehicle that travels on water","imposterHint":"Used near water"},{"word":"Tricycle","description":"Three wheeled vehicle","imposterHint":"Used for short trips"}] },
  { keywords:["fruit","fruits","prutas"], words:[{"word":"Mango","description":"Sweet yellow tropical fruit","imposterHint":"Often eaten ripe"},{"word":"Banana","description":"Long fruit with a peel","imposterHint":"Easy to carry"},{"word":"Apple","description":"Round fruit with crisp flesh","imposterHint":"Often eaten as a snack"},{"word":"Pineapple","description":"Tropical fruit with rough skin","imposterHint":"Used in drinks"},{"word":"Watermelon","description":"Large juicy fruit","imposterHint":"Popular on hot days"},{"word":"Grapes","description":"Small fruits growing in bunches","imposterHint":"Often eaten fresh"},{"word":"Orange","description":"Round citrus fruit","imposterHint":"Often made into juice"},{"word":"Papaya","description":"Soft tropical fruit with seeds","imposterHint":"Can be eaten ripe"}] },
  { keywords:["vegetables","vegetable","gulay"], words:[{"word":"Carrot","description":"Orange root vegetable","imposterHint":"Often used in soup"},{"word":"Potato","description":"Vegetable grown underground","imposterHint":"Can be fried"},{"word":"Cabbage","description":"Leafy round vegetable","imposterHint":"Often cooked with meat"},{"word":"Eggplant","description":"Purple vegetable with soft flesh","imposterHint":"Often grilled"},{"word":"Tomato","description":"Juicy red produce","imposterHint":"Used in sauces"},{"word":"Onion","description":"Layered bulb used in cooking","imposterHint":"Can make eyes water"}] },
  { keywords:["jobs","professions","occupation","occupations","careers"], words:[{"word":"Teacher","description":"Person who helps students learn","imposterHint":"Works with people"},{"word":"Doctor","description":"Person who treats patients","imposterHint":"Helps others"},{"word":"Chef","description":"Person who prepares meals","imposterHint":"Works with ingredients"},{"word":"Driver","description":"Person who operates a vehicle","imposterHint":"Spends time traveling"},{"word":"Firefighter","description":"Person who puts out fires","imposterHint":"Responds to emergencies"},{"word":"Engineer","description":"Person who designs solutions","imposterHint":"Uses technical skills"},{"word":"Nurse","description":"Person who cares for patients","imposterHint":"Works in healthcare"},{"word":"Farmer","description":"Person who grows crops","imposterHint":"Often works outdoors"}] },
  { keywords:["clothes","clothing","fashion","outfits","damit"], words:[{"word":"T Shirt","description":"Casual top with short sleeves","imposterHint":"Worn in warm weather"},{"word":"Jeans","description":"Pants made from denim","imposterHint":"Common everyday wear"},{"word":"Jacket","description":"Outer clothing with sleeves","imposterHint":"Useful in cool weather"},{"word":"Cap","description":"Headwear with a brim","imposterHint":"Often worn outdoors"},{"word":"Socks","description":"Clothing worn on feet","imposterHint":"Usually comes in pairs"},{"word":"Slippers","description":"Comfortable footwear","imposterHint":"Often worn at home"}] },
  { keywords:["restaurant","fast food restaurant","cafe","coffee shop","dining"], words:[{"word":"Menu","description":"List of food and drinks","imposterHint":"Helps people choose"},{"word":"Waiter","description":"Person who serves customers","imposterHint":"Works with guests"},{"word":"Table","description":"Furniture for eating together","imposterHint":"Often has seats nearby"},{"word":"Cashier","description":"Person who handles payments","imposterHint":"Works near a counter"},{"word":"Tray","description":"Flat object for carrying items","imposterHint":"Used when serving"},{"word":"Receipt","description":"Paper showing a payment","imposterHint":"Given after a purchase"}] },
  { keywords:["hospital","clinic","medical","medical equipment"], words:[{"word":"Stethoscope","description":"Tool for listening to heartbeat","imposterHint":"Used by health workers"},{"word":"Thermometer","description":"Measures body temperature","imposterHint":"Used when checking health"},{"word":"Bandage","description":"Material for covering wounds","imposterHint":"Helps protect an injury"},{"word":"Wheelchair","description":"Wheeled seat for moving people","imposterHint":"Used for mobility"},{"word":"Syringe","description":"Tool for giving medicine","imposterHint":"Used in healthcare"},{"word":"Medicine","description":"Substance used to treat illness","imposterHint":"Can come in many forms"}] },
  { keywords:["supermarket","grocery","grocery store","shopping mall","mall"], words:[{"word":"Shopping Cart","description":"Wheeled basket for shopping","imposterHint":"Used to carry items"},{"word":"Cashier","description":"Person who handles payments","imposterHint":"Works near the exit"},{"word":"Barcode","description":"Pattern read by a scanner","imposterHint":"Found on products"},{"word":"Shelf","description":"Surface for displaying goods","imposterHint":"Holds many items"},{"word":"Shopping Bag","description":"Bag for purchased goods","imposterHint":"Used after payment"},{"word":"Price Tag","description":"Label showing an item cost","imposterHint":"Helps compare choices"}] },
  { keywords:["weather","panahon"], words:[{"word":"Rain","description":"Water falling from clouds","imposterHint":"Often changes outdoor plans"},{"word":"Sunshine","description":"Light from the sun","imposterHint":"Common on clear days"},{"word":"Wind","description":"Air moving around","imposterHint":"Can move things"},{"word":"Cloud","description":"Visible mass of water droplets","imposterHint":"Seen in the sky"},{"word":"Thunder","description":"Loud sound during storms","imposterHint":"Often heard outdoors"},{"word":"Rainbow","description":"Colorful arc in the sky","imposterHint":"Appears in certain conditions"}] },
  { keywords:["colors","colours","color","colour"], words:[{"word":"Red","description":"Color of many ripe fruits","imposterHint":"Often used in signs"},{"word":"Blue","description":"Color often seen in the sky","imposterHint":"Common in nature"},{"word":"Green","description":"Color of many leaves","imposterHint":"Often found outdoors"},{"word":"Yellow","description":"Color of many sunflowers","imposterHint":"A bright color"},{"word":"Purple","description":"Color between red and blue","imposterHint":"Seen in some flowers"},{"word":"Pink","description":"Light reddish color","imposterHint":"Popular for decorations"}] },
  { keywords:["music","musical instruments","instruments","instrument"], words:[{"word":"Guitar","description":"String instrument played by hand","imposterHint":"Used in many songs"},{"word":"Piano","description":"Instrument with black and white keys","imposterHint":"Used for melodies"},{"word":"Drum","description":"Instrument played by hitting","imposterHint":"Keeps a beat"},{"word":"Violin","description":"Small string instrument with bow","imposterHint":"Often used in performances"},{"word":"Flute","description":"Instrument played by blowing","imposterHint":"Makes musical notes"},{"word":"Microphone","description":"Device that captures sound","imposterHint":"Used during performances"}] },
  { keywords:["birthday","birthday party","party","celebration"], words:[{"word":"Cake","description":"Sweet dessert often shared","imposterHint":"Common at celebrations"},{"word":"Balloon","description":"Inflatable decoration","imposterHint":"Often colorful"},{"word":"Gift","description":"Something given to another person","imposterHint":"Usually a surprise"},{"word":"Candle","description":"Wax object that gives light","imposterHint":"Used in special moments"},{"word":"Invitation","description":"Message asking someone to attend","imposterHint":"Sent before an event"},{"word":"Confetti","description":"Small pieces used for decoration","imposterHint":"Thrown during celebrations"}] },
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
    keywords: ['campus', 'school', 'college', 'school life', 'campus life', 'student life'],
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
    keywords: ['kdrama', 'k drama', 'korean drama', 'k dramas', 'korean dramas'],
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
  const valid=options.filter(option=>!validateWordData(pack,option,[]));
  if(!valid.length)throw new Error('No matching playable words');
  const pool = available.length > 0 ? available : [...valid].sort((a,b) => {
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
  const matched = customFallbacks.find(fallback => fallback.keywords.some(keyword=>normalizeText(keyword)===normalizedTopic));

  if (matched) return chooseNonDuplicate(pack, matched.words);
  const known = Object.keys(fallbackWords).find(key => normalizedTopic === key);
  if (known) return chooseNonDuplicate(pack, fallbackWords[known]);
  throw new Error('No matching local topic.');
}

export async function generateWordFromPack(pack: WordPack): Promise<WordData> {
  return generateFallbackWord(pack);
}

export async function generateCustomWordPack(topic: string, options:LocalOptions={}): Promise<WordData> {
  const customPack: WordPack = {
    id: `custom-${compactText(topic) || Date.now()}`,
    name: topic.trim(),
    description: `Custom social topic: ${topic.trim()}`,
    icon: 'spark',
  };

  options.signal?.throwIfAborted();
  if(options.preferLocal){
    try{
      const recent=getRoundHistory().filter(item=>normalizeText(item.topic)===normalizeText(topic)).slice(0,8).map(item=>item.word);
      const data=await generateLocalWord(topic,recent,options);
      if(!validateWordData(customPack,data)){rememberRound(customPack,data);return data;}
    }catch{options.signal?.throwIfAborted();}
    options.onProgress?.('Trying another free word source');
  }
  try { return generateCustomFallback(topic); } catch { /* use general online lookup */ }
  if (typeof window !== 'undefined') return requestAIWord(customPack,options.signal);
  throw new Error('Custom topic requires an available AI connection.');
}
