// Which picture belongs to which food. Files: pics/s (small) and pics/l (big), same names.
// Photos come from TheMealDB and TheCocktailDB, rice cakes and edamame from Wikimedia Commons (public domain),
// the protein and creatine tubs were drawn for this app.

// Whole dishes and close-ups fill the frame. Everything else is a cut-out on a plain tile.
const PHOTO = new Set(['bananashake', 'beefchilli', 'berryshake', 'burger', 'cherryshake', 'chickenpotatoes', 'chickenrice', 'chickenwrap', 'chilliwrap', 'cocoashake', 'currydish', 'edamame', 'kebab', 'mangoshake', 'omelette', 'orangeshake', 'pancakes', 'pastadish', 'patties', 'porkapple', 'ricebowl', 'ricecake', 'roastpotatoes', 'soup', 'stirfry', 'tomatoeggs', 'wedges']);
export const isPhoto = (k) => PHOTO.has(k);

/** One picture for each meal in the menu: [day][meal]. */
export const MEAL_PICS = [
  ['omelette', 'bananashake', 'chickenrice', 'eggcucumber', 'beefchilli'],
  ['oatsberries', 'turkeyrye', 'chilliwrap', 'mangoshake', 'chickenpotatoes'],
  ['scrambled', 'berryshake', 'pastadish', 'turkeycarrot', 'patties'],
  ['skyrberries', 'edamame', 'ricebowl', 'cocoashake', 'stirfry'],
  ['eggwrap', 'pearshake', 'soup', 'eggricecake', 'kebab'],
  ['pancakes', 'cottagetomato', 'burger', 'cherryshake', 'currydish'],
  ['tomatoeggs', 'orangeshake', 'currydish', 'chickenwrap', 'porkapple'],
];

/** The result of each cooking task: session.task */
export const TASK_PICS = {
  'sun.a': 'roastpotatoes', 'sun.b': 'breast', 'sun.c': 'beefchilli', 'sun.d': 'rice',
  'wed.a': 'wedges', 'wed.b': 'patties', 'wed.c': 'currydish', 'wed.d': 'soup', 'wed.e': 'kebab', 'wed.f': 'rice',
  'thu.a': 'stirfry', 'sat.a': 'roastpotatoes', 'sat.b': 'rice', 'sunfresh.a': 'porkapple',
};

// First match wins, so the more exact words stand first.
const DISHES = [
  [/(shake|smoothie).*(cocoa|choc)|(cocoa|choc).*(shake|smoothie)/, 'cocoashake'], [/mango.*(shake|smoothie)/, 'mangoshake'], [/berr(y|ies).*(shake|smoothie)/, 'berryshake'],
  [/cherr(y|ies).*(shake|smoothie)/, 'cherryshake'], [/orange.*(shake|smoothie)/, 'orangeshake'], [/pear.*(shake|smoothie)/, 'pearshake'], [/shake|smoothie/, 'bananashake'],
  [/omelet/, 'omelette'], [/scrambled/, 'scrambled'], [/shakshuka|eggs? in tomato/, 'tomatoeggs'], [/pancake/, 'pancakes'], [/stir.?fr/, 'stirfry'], [/kebab|shawarma|gyros|paprika chicken|wrap chicken/, 'kebab'],
  [/\bsoup\b/, 'soup'], [/chill?i.*wrap/, 'chilliwrap'], [/chicken.*wrap/, 'chickenwrap'], [/curry(?! powder)/, 'currydish'], [/rice bowl/, 'ricebowl'], [/turkey burger/, 'patties'], [/burger/, 'burger'],
  [/(beef|bean).*chill?i|chill?i con carne|the chill?i/, 'beefchilli'], [/wedges/, 'wedges'], [/chicken.*pasta|pasta.*(sauce|chicken)|spaghetti/, 'pastadish'], [/chicken.*rice/, 'chickenrice'],
];
const FOODS = [
  [/creatine/, 'creatine'], [/protein|whey/, 'protein'], [/rice cakes?/, 'ricecake'], [/coconut/, 'coconut'], [/soy milk|soya milk/, 'soymilk'], [/soy sauce|soya sauce/, 'soysauce'], [/cottage/, 'cottage'],
  [/\bskyr\b|\bquark\b/, 'skyr'], [/yogh?urt/, 'yoghurt'], [/turkey mince|minced turkey/, 'turkeymince'], [/\bturkey\b/, 'turkey'], [/\bstock\b|\bbroth\b/, 'stock'], [/thighs?\b/, 'thigh'], [/chicken|\bbreast\b/, 'breast'],
  [/\bmince\b|minced beef/, 'beefmince'], [/\bbeef\b|\bsteak\b/, 'beef'], [/\bpork\b/, 'porkten'], [/\bham\b/, 'ham'], [/\beggs?\b/, 'egg'], [/\b(rye|bread|toast)\b/, 'rye'], [/\bpitas?\b/, 'pita'], [/\b(wraps?|tortillas?)\b/, 'wrap'],
  [/\bcans?\b.*tomato|canned tomato|chopped tomato/, 'cantomato'], [/\btomato(es)?\b/, 'tomato'], [/potato(es)?\b/, 'potato'], [/carrots?\b/, 'carrot'], [/onions?\b/, 'onion'], [/garlic/, 'garlic'], [/cucumbers?\b/, 'cucumber'],
  [/\b(salad|lettuce)\b/, 'salad'], [/broccoli/, 'broccoli'], [/\bpeppers\b/, 'peppers'], [/\bpepper\b/, 'pepper'], [/bananas?\b/, 'banana'], [/\bpears?\b/, 'pear'], [/\boranges?\b/, 'orange'], [/mango/, 'mango'], [/cherr(y|ies)\b/, 'cherries'],
  [/berr(y|ies)\b/, 'berries'], [/edamame/, 'edamame'], [/lentils?\b/, 'lentils'], [/\bbeans?\b/, 'beans'], [/noodles?\b/, 'noodles'], [/pickles?\b|gherkins?\b/, 'pickles'], [/sauerkraut/, 'sauerkraut'], [/cocoa/, 'cocoa'], [/\bpasta\b|\bpenne\b/, 'pasta'],
  [/\boats?\b|porridge/, 'oats'], [/\brice\b/, 'rice'], [/\boil\b/, 'oil'], [/paprika/, 'paprika'], [/cumin/, 'cumin'], [/curry powder/, 'curry'], [/chill?i/, 'chilli'], [/\bsalt\b/, 'salt'],
];
const first = (rules, s) => rules.find(([re]) => re.test(s))?.[1] || '';
/** Picture for any food or dish written in words, or '' when there is none. */
export const picFor = (text) => { const s = String(text).toLowerCase(); return first(DISHES, s) || first(FOODS, s); };
/** The plain food a line is about, never a dish. */
export const foodKey = (text) => first(FOODS, String(text).toLowerCase());
/** "Salt, pepper" is two foods, "150 g pork tenderloin, thawed" is one. */
export const splitFoods = (list) => list.flatMap((x) => { const p = String(x).split(/,\s*/); return p.length > 1 && p.every(picFor) ? p.map((y) => y[0].toUpperCase() + y.slice(1)) : [x]; });

/** Every picture file, for the offline copy and the tests. */
export const NAMES = [...new Set([...MEAL_PICS.flat(), ...Object.values(TASK_PICS), ...DISHES.map((x) => x[1]), ...FOODS.map((x) => x[1])])].sort();
