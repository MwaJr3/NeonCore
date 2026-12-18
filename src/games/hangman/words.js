export const CATEGORY_IDS = ['movies', 'tv-shows', 'countries', 'capital-cities', 'animals', 'sports'];
export const CATEGORY_LABELS = Object.freeze({
  movies: 'Movies',
  'tv-shows': 'TV Shows',
  countries: 'Countries',
  'capital-cities': 'Capital Cities',
  animals: 'Animals',
  sports: 'Sports',
});

const RAW_WORDS = {
  movies: ['INCEPTION','THE MATRIX','JURASSIC PARK','THE GODFATHER','SPIRITED AWAY','TITANIC','INTERSTELLAR','FROZEN','BLACK PANTHER','TOY STORY','THE LION KING','GLADIATOR','CASABLANCA','BACK TO THE FUTURE','COCO'],
  'tv-shows': ['BREAKING BAD','STRANGER THINGS','THE OFFICE','GAME OF THRONES','THE CROWN','FRIENDS','SUCCESSION','THE WIRE','LOST','SEVERANCE','FLEABAG','BETTER CALL SAUL','DOCTOR WHO','THE SIMPSONS','THE BEAR'],
  countries: ['ZAMBIA','KENYA','TANZANIA','BOTSWANA','NAMIBIA','GHANA','SENEGAL','RWANDA','MALAWI','ZIMBABWE','SOUTH AFRICA','NEW ZEALAND','UNITED STATES','UNITED KINGDOM','COSTA RICA','SRI LANKA','JAPAN','BRAZIL','GUINEA-BISSAU','PAPUA NEW GUINEA'],
  'capital-cities': ['LUSAKA','NAIROBI','TOKYO','REYKJAVIK','CANBERRA','WASHINGTON DC','BUENOS AIRES','ADDIS ABABA','NEW DELHI','MEXICO CITY','PRETORIA','OTTAWA','KAMPALA','CAIRO','ABUJA','KIGALI','HARARE','WELLINGTON','ISLAMABAD','RABAT'],
  animals: ['CAPYBARA','BLUE WHALE','SNOW LEOPARD','KOMODO DRAGON','AFRICAN ELEPHANT','RED PANDA','MOUNTAIN GORILLA','GREAT WHITE SHARK','HONEY BADGER','KING COBRA','POLAR BEAR','CLOWNFISH','FENNEC FOX','SEA OTTER','GIRAFFE','PANGOLIN'],
  sports: ['BASKETBALL','TABLE TENNIS','TRACK AND FIELD','CRICKET','RUGBY UNION','ICE HOCKEY','VOLLEYBALL','BADMINTON','FORMULA ONE','ARCHERY','BOXING','SWIMMING','GYMNASTICS','BASEBALL','SURFING','FENCING'],
};
const WORD_PATTERN = /^[A-Z]+(?:[ -][A-Z]+)*$/;

export function validateDictionaries(dictionaries) {
  if (!dictionaries || typeof dictionaries !== 'object' || Array.isArray(dictionaries)) throw new TypeError('Dictionary set must be an object.');
  const keys = Object.keys(dictionaries);
  if (keys.length !== CATEGORY_IDS.length || CATEGORY_IDS.some((category) => !Object.hasOwn(dictionaries, category))) throw new TypeError('Dictionary set must include the six known categories.');
  const normalized = {};
  for (const category of CATEGORY_IDS) {
    const entries = dictionaries[category];
    if (!Array.isArray(entries) || entries.length < 12) throw new RangeError(`${CATEGORY_LABELS[category]} must contain at least twelve words.`);
    const seen = new Set();
    normalized[category] = entries.map((entry) => {
      if (typeof entry !== 'string') throw new TypeError(`${CATEGORY_LABELS[category]} contains a non-text word.`);
      const word = entry.trim().replace(/\s+/g, ' ').toUpperCase();
      if (!word) throw new TypeError(`${CATEGORY_LABELS[category]} contains an empty word.`);
      if (!WORD_PATTERN.test(word)) throw new TypeError(`${CATEGORY_LABELS[category]} contains an invalid word.`);
      if (seen.has(word)) throw new TypeError(`${CATEGORY_LABELS[category]} contains a duplicate word.`);
      seen.add(word);
      return word;
    });
  }
  return normalized;
}

export const WORDS = validateDictionaries(RAW_WORDS);

export function selectWord(category, randomSource = Math.random, wordLists = WORDS) {
  if (!CATEGORY_IDS.includes(category) || !wordLists || !Array.isArray(wordLists[category]) || wordLists[category].length === 0) throw new RangeError('Unknown or empty Hangman category.');
  if (typeof randomSource !== 'function') throw new TypeError('Random source must be a function.');
  const value = randomSource();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Random source must return a finite value in [0, 1).');
  const words = wordLists[category];
  return words[Math.floor(value * words.length)];
}
