// Which picture belongs to which food. Files: pics/s (small) and pics/l (big), same names.
// Photos come from TheMealDB and TheCocktailDB, some foods and dishes from Wikimedia Commons (public domain),
// the sport and health products were drawn for this app.
import { DB, PHOTOS } from './data-db.js';
import { DISHES as MORE } from './data-dishes.js';
import { W } from './words.js';

// Whole dishes and close-ups fill the frame. Everything else is a cut-out on a plain tile.
const PHOTO = new Set([...PHOTOS, 'bananashake', 'beefchilli', 'berryshake', 'burger', 'cherryshake', 'chickenpotatoes', 'chickenrice', 'chickenwrap', 'chilliwrap', 'cocoashake', 'currydish', 'edamame', 'kebab', 'mangoshake', 'omelette', 'orangeshake', 'pancakes', 'pastadish', 'patties', 'porkapple', 'ricebowl', 'ricecake', 'roastpotatoes', 'soup', 'stirfry', 'tomatoeggs', 'wedges']);
export const isPhoto = (k) => PHOTO.has(k);
// Glasses and stacks stand upright: in a low, wide frame they are shown whole instead of cut off.
const TALL = new Set('bananashake mangoshake berryshake cocoashake cherryshake orangeshake k9 k10 k11 k12 k13 burger o2 pancakes b11 b12 b14 b20 b22 k14 l48 n23 o54 cappuccino latte'.split(' '));
export const isTall = (k) => TALL.has(k);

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
// The same in German and Russian, for food you type yourself. The words are matched between spaces, see `spaced`.
// Some of them must win over the English words above, for example "2 Paprika" is a vegetable in German.
const DISHES_FIRST = [
  [/beeren?\S*(shake|smoothie)|(ягод|клубни|малин|черни)\S* (коктейл|шейк|смузи)/, 'berryshake'], [/kirsch\S*(shake|smoothie)|вишн\S* (коктейл|шейк|смузи)/, 'cherryshake'], [/orangen\S*(shake|smoothie)|апельсин\S* (коктейл|шейк|смузи)/, 'orangeshake'], [/birnen\S*(shake|smoothie)|груш\S* (коктейл|шейк|смузи)/, 'pearshake'],
  [/(kakao|schoko)\S*(shake|smoothie)|(какао|шоколад)\S* (коктейл|шейк|смузи)/, 'cocoashake'], [/манго\S* (коктейл|шейк|смузи)/, 'mangoshake'], [/коктейл|шейк|смузи/, 'bananashake'],
];
const DISHES_MORE = [
  [/омлет/, 'omelette'], [/rührei|болтунь|яичниц|скрэмбл/, 'scrambled'], [/шакшук|eier in tomaten|яйца в томат/, 'tomatoeggs'], [/pfannkuchen|панкейк|блин|олад/, 'pancakes'], [/döner|шаурм|кебаб|шашлык|гирос/, 'kebab'], [/suppe| суп/, 'soup'], [/бургер|котлет/, 'burger'],
  [/карри(?! порош)/, 'currydish'], [/чили кон карне|чили с /, 'beefchilli'], [/kartoffelspalten|wedges|картоф\S* дольк/, 'wedges'], [/(hähnchen|hühn|кури)\S* .*(wrap|ролл|рап )/, 'chickenwrap'], [/(nudeln|паста|спагетти|макарон\S*) (mit|с) /, 'pastadish'], [/(hähnchen|hühn|huhn|куриц|кури)\S* .*( reis | рис)/, 'chickenrice'],
];
const FOODS_FIRST = [[/paprikaschote|болгарск\S* пер|сладк\S* пер|\d (rote |gelbe |grüne |bunte )?paprikas? (?!chicken|pulver)|\d (\S+ )?пер[еёц]/, 'peppers']];
const FOODS_MORE = [
  [/kreatin|креатин/, 'creatine'], [/eiweißpulver|proteinpulver|протеин/, 'protein'], [/reiswaffel|рисов\S* (хлеб|галет)/, 'ricecake'], [/kokos|кокос/, 'coconut'], [/soja(milch|drink)|соев\S* (молок|напит)/, 'soymilk'], [/sojaso|соев\S* соус/, 'soysauce'], [/hüttenkäse|körniger frischkäse|творог/, 'cottage'], [/скир/, 'skyr'], [/jogh?urt|йогурт/, 'yoghurt'],
  [/ (ei|eier|eiern) | яй?[ци]| яич/, 'egg'], [/putenhack|truthahnhack|фарш\S* .*инд|инд\S* фарш/, 'turkeymince'], [/ pute| truthahn|индей|индюш/, 'turkey'], [/brühe| fond |бульон/, 'stock'], [/schenkel|keule|б[её]др/, 'thigh'], [/hähnchen|hühnchen| huhn |hühner|куриц|курин|грудк/, 'breast'], [/hack |hackfleisch|фарш/, 'beefmince'], [/ rind|говяд|говяж|стейк/, 'beef'], [/schwein|свин/, 'porkten'], [/schinken|ветчин/, 'ham'],
  [/fladenbrot| пит[аыу] |лаваш/, 'pita'], [/тортиль|леп[её]ш/, 'wrap'], [/brot |brote |хлеб|тост/, 'rye'], [/dosentomat|dosen? (\S+ )?tomat|tomaten .*dose|(gehackte|passierte) tomat|(томат|помидор)\S* .*(банк|консерв|собственн)|(консервир\S*|банк\S*) (томат|помидор)/, 'cantomato'], [/tomate|помидор|томат/, 'tomato'], [/kartoffel|картоф|картош/, 'potato'], [/karotte|möhre|морков/, 'carrot'], [/zwiebel| лук/, 'onion'], [/knoblauch|чеснок|чеснок/, 'garlic'],
  [/(essig|gewürz)gurke|saure gurken?|(марин|сол[её]н)\S* огур|корнишон/, 'pickles'], [/gurke|огур/, 'cucumber'], [/salat|салат/, 'salad'], [/brokkoli|брокколи/, 'broccoli'], [/pfeffer| пер[еёц]/, 'pepper'], [/banane|банан/, 'banana'], [/ birne|груш/, 'pear'], [/orange|apfelsine|апельсин/, 'orange'], [/манго/, 'mango'], [/kirsch|вишн|черешн/, 'cherries'], [/beere|ягод|малин|клубник|черник|голубик/, 'berries'], [/эдамам/, 'edamame'], [/linse|чечевиц/, 'lentils'], [/bohne|фасол/, 'beans'],
  [/(mie|asia|reis|glas) ?nudel|ramen|лапш/, 'noodles'], [/кваш\S* капуст/, 'sauerkraut'], [/kakao|какао/, 'cocoa'], [/nudel|spaghetti| паст|спагетти|макарон/, 'pasta'], [/hafer|овсян|геркулес/, 'oats'], [/reis | рис/, 'rice'], [/öl |^(?!.*сливоч).* масл/, 'oil'], [/паприк/, 'paprika'], [/kreuzkümmel|кумин| зир[аы] /, 'cumin'], [/карри|curry/, 'curry'], [/чили/, 'chilli'], [/ salz | сол[ьи] /, 'salt'],
];
/* ---------- names of the food database, in all three languages ---------- */
const AMOUNT = /^(?:(?:half|an?|halbe[rs]?|половина|пол)\s+)*(?:[\d½¼¾][\d½¼¾.,–\-x× ]*)?(?:(?:kg|g|ml|cl|dl|l|litres?|liters?|liter|tsp|tbsp|tl|el|scoops?|slices?|scheiben?|cans?|tins?|dosen?|bags?|packs?|packung(?:en)?|packets?|jars?|glas|bottles?|flaschen?|pots?|becher|tubs?|tablets?|tabletten?|stück|кг|гр?|мл|л|шт\.?|банк[аиу]|банок|пач(?:ка|ки|ек|ку)|упаков(?:ка|ки|ок|ку)|ломтик(?:а|ов)?)\s+)?(?:of\s+)?/;
const core = (text) => String(text).toLowerCase().replace(/ё/g, 'е').replace(/\([^)]*\)/g, ' ').replace(/,\s*[\d½¼¾].*$/, '').trim().replace(AMOUNT, '').replace(/\s+/g, ' ').trim();
let names = null;
function known(text) {
  if (!names) {
    names = { food: new Map(), dish: new Map() };
    const put = (m, name, v) => { for (const x of [name, ...(W[name] || [])]) { const c = core(x); if (!m.has(c)) m.set(c, v); } const c = core(name); for (const one of [c.replace(/ies$/, 'y'), c.replace(/(ch|sh|to)es$/, '$1'), c.replace(/s$/, '')]) if (!m.has(one)) m.set(one, v); };
    for (const [k, x] of Object.entries(DB)) put(names.food, x[0], k);
    for (const x of MORE) put(names.dish, x.name, x.pic);
  }
  const c = core(text); return { food: names.food.get(c) || '', dish: names.dish.get(c) || '' };
}
const picOf = (k) => DB[k]?.[12] || k;
const spaced = (s) => ` ${s.replace(/[^\p{L}\d]+/gu, ' ').trim()} `;
const first = (rules, s) => rules.find(([re]) => re.test(s))?.[1] || '';
/** Picture for any food or dish written in words, or '' when there is none. */
export const picFor = (text) => { const x = known(text); if (x.food || x.dish) return x.food ? picOf(x.food) : x.dish; const s = String(text).toLowerCase(), t = spaced(s); return first(DISHES_FIRST, t) || first(DISHES, s) || first(DISHES_MORE, t) || foodKey(s); };
/** The plain food a line is about, never a dish. */
export const foodKey = (text) => { const x = known(text).food; if (x) return x; const s = String(text).toLowerCase(), t = spaced(s); return first(FOODS_FIRST, t) || first(FOODS, s) || first(FOODS_MORE, t); };
/** "Salt, pepper" is two foods, "150 g pork tenderloin, thawed" is one. */
export const splitFoods = (list) => list.flatMap((x) => { const p = String(x).split(/,\s*/); return p.length > 1 && p.every(picFor) ? p.map((y) => y[0].toUpperCase() + y.slice(1)) : [x]; });

/** Pictures of the plan and its swaps: the big ones are kept offline from the start. */
export const CORE = [...new Set([...MEAL_PICS.flat(), ...Object.values(TASK_PICS), ...DISHES.map((x) => x[1]), ...FOODS.map((x) => x[1])])].sort();
/** Every picture file, for the offline copy and the tests. */
export const NAMES = [...new Set([...CORE, ...Object.keys(DB).map(picOf), ...MORE.map((x) => x.pic)])].sort();
