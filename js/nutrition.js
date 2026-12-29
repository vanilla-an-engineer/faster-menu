// Calories and protein, estimated from standard food tables for raw or dry food. No DOM, so it can be tested.
import { DB } from './data-db.js';
import { food, lineUse } from './stock.js';

export const GOAL = { kcal: 1950, more: 2200, protein: 165 };
// kcal and protein in one unit of each food as js/stock.js counts it (1 g, 1 ml, 1 piece, 1 slice ...)
const per100 = (k, p) => [k / 100, p / 100];
const N = {
  potato: per100(77, 2), carrot: [33, 0.7], onion: [44, 1.2], garlic: [7, 0.3], cucumber: [45, 2], tomato: [20, 1], salad: [25, 2], broccoli: [136, 11], peppers: [42, 1.5], banana: [107, 1.3], pear: [97, 0.6], orange: [85, 1.7],
  breast: per100(114, 22.5), thigh: per100(121, 19.7), beefmince: per100(130, 21), turkeymince: per100(130, 21), beef: per100(125, 22), porkten: per100(115, 21), turkey: per100(105, 20), ham: per100(110, 19),
  egg: [75, 6.5], soymilk: per100(33, 3.3), skyr: per100(63, 11), cottage: per100(90, 12), yoghurt: [92, 5.5], rye: [92, 3], wrap: [180, 5], pita: [160, 5.5], ricecake: [31, 0.6],
  berries: per100(45, 0.9), mango: per100(62, 0.7), cherries: per100(55, 1), edamame: per100(120, 11.5), cantomato: [88, 4.5], beans: [265, 17], lentils: per100(350, 24), stock: per100(3, 0.2), coconut: per100(70, 0.7),
  noodles: per100(350, 12), pickles: per100(12, 0.4), sauerkraut: per100(19, 0.9), cocoa: per100(300, 20), rice: per100(355, 7), pasta: per100(355, 12.5), oats: per100(372, 13), oil: [8.2, 0], soysauce: [0.6, 0.08],
  protein: [115, 23], creatine: [0, 0],
};
// carbs and fat per 100 g or ml of the foods above
const CF = {
  potato: [17, 0.1], carrot: [8, 0.2], onion: [8, 0.1], garlic: [28, 0.5], cucumber: [2, 0.2], tomato: [3, 0.2], salad: [2, 0.2], broccoli: [4, 0.4], peppers: [5, 0.3], banana: [20, 0.3], pear: [13, 0.1], orange: [9, 0.1], breast: [0, 2.5], thigh: [0, 4.5], beefmince: [0, 5], turkeymince: [0, 5], beef: [0, 4], porkten: [0, 3.5], turkey: [1, 2], ham: [1, 3.3],
  egg: [0.5, 9.5], soymilk: [0.3, 1.8], skyr: [4, 0.2], cottage: [3, 3.5], yoghurt: [5, 3.5], rye: [42, 1.3], wrap: [50, 7], pita: [55, 1.2], ricecake: [80, 3], berries: [8, 0.4], mango: [14, 0.4], cherries: [12, 0.3], edamame: [7, 5], cantomato: [4, 0.2], beans: [10, 0.3], lentils: [50, 1.5], stock: [0.3, 0.1], coconut: [1.5, 6.8],
  noodles: [70, 2], pickles: [1.5, 0.1], sauerkraut: [1, 0.1], cocoa: [10, 11], rice: [79, 0.8], pasta: [72, 1.5], oats: [59, 7], oil: [0, 91.6], soysauce: [6, 0], protein: [8, 5], creatine: [0, 0],
};
/** { kcal, protein, carbs, fat } in n units of a food as js/stock.js counts it, or null when it is not in a table. */
export function macros(k, n = 1) {
  const { unit, each } = food(k), g = (unit === 'g' || unit === 'ml' ? n : n * each) / 100, x = DB[k];
  if (unit === 'has') return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  if (x) return { kcal: x[8] * g, protein: x[9] * g, carbs: x[10] * g, fat: x[11] * g };
  return N[k] ? { kcal: N[k][0] * n, protein: N[k][1] * n, carbs: CF[k][0] * g, fat: CF[k][1] * g } : null;
}
// what is inside the boxes, as raw food
const RAW = {
  'Half of the baked chicken breast (200 g raw)': { breast: 200 }, 'Rest of the baked chicken breast (200 g raw)': { breast: 200 }, '70% of the cooked rice (70 g dry)': { rice: 70 }, 'Rest of the cooked rice (30 g dry)': { rice: 30 }, '2 boiled eggs': { egg: 2 },
  '40% of the chilli': { beefmince: 140, onion: 0.4, garlic: 0.4, cantomato: 0.4, beans: 0.4, oil: 4 }, '60% of the chilli': { beefmince: 210, onion: 0.6, garlic: 0.6, cantomato: 0.6, beans: 0.6, oil: 6 },
  '150 g baked chicken thighs': { thigh: 150 }, '125 g roast potatoes': { potato: 125, oil: 10 }, '250 g roast potatoes': { potato: 250 }, '3 roast carrots': { carrot: 3 }, '125 g potato wedges': { potato: 125 }, 'Half a can of tomatoes': { cantomato: 0.5 },
  '1 turkey burger (150 g mince)': { turkeymince: 150 }, '1 turkey burger (200 g mince)': { turkeymince: 200 }, '1 beef burger (200 g mince), thawed': { beefmince: 200 }, '70 g dry rice, cooked on Wednesday': { rice: 70 }, '30 g dry rice, cooked today': { rice: 30 }, '70 g dry rice, cooked on Saturday': { rice: 70 },
  'The soup from Wednesday': { lentils: 60, breast: 200, carrot: 1, onion: 1, stock: 500 }, '150 g paprika chicken': { breast: 150, oil: 6 }, '100 g paprika chicken, thawed': { breast: 100, oil: 4 }, 'Smaller curry box, thawed': { breast: 150, onion: 0.4, coconut: 85, oil: 4 }, 'Bigger curry box, thawed': { breast: 200, onion: 0.6, coconut: 115, oil: 6 },
};
/** One portion of a box from the fridge, as ingredient lines, for eating leftovers. */
export const BOX = {
  c_breast: ['200 g chicken breast'], c_thigh: ['150 g chicken thighs'], c_chilli: ['175 g beef mince', 'Half an onion', 'Half a can of tomatoes', '120 g canned beans', '1 tsp oil'], c_tburger: ['175 g turkey mince'], c_bburger: ['200 g beef mince'],
  c_curry: ['175 g chicken', 'Half an onion', '100 ml light coconut milk', '1 tsp oil'], c_soup: ['The soup from Wednesday'], c_paprika: ['125 g chicken', '1 tsp oil'], c_stirfry: ['150 g beef strips', '1 broccoli', '30 g noodles', '2 tsp oil'], c_pork: ['150 g pork tenderloin', '125 g potatoes', '2 tsp oil'],
};
/** Nutrition of ingredient lines. `sure` is false when a food is not in the table. */
export function nutrition(lines) {
  const o = { kcal: 0, protein: 0, carbs: 0, fat: 0, sure: true };
  for (const line of lines || []) for (const [k, n] of Object.entries(RAW[line] || lineUse(line))) {
    if (food(k).unit === 'has') continue;
    const m = macros(k, n); if (!m) { o.sure = false; continue; }
    for (const x of ['kcal', 'protein', 'carbs', 'fat']) o[x] += m[x];
  }
  return { kcal: Math.round(o.kcal), protein: Math.round(o.protein), carbs: Math.round(o.carbs), fat: Math.round(o.fat), sure: o.sure };
}
