// Calories and protein, estimated from official food tables for raw or dry food. No DOM, so it can be tested.
import { DB } from './data-db.js';
import { food, lineUse } from './stock.js';

export const GOAL = { kcal: 1950, more: 2200, protein: 165 };
// kcal, protein, carbs (without fibre) and fat per 100 g or ml of the foods of the plan. Checked in December 2026 against the official
// Swiss (naehrwertdaten.ch) and Canadian (Canadian Nutrient File) food tables; packed products against labels (Open Food Facts).
const N = {
  potato: [76, 2, 15.6, 0.1], carrot: [42, 0.6, 7.6, 0.4], onion: [39, 1.1, 6.3, 0.6], garlic: [107, 6.4, 16.3, 0.5], cucumber: [12, 0.7, 1.8, 0], tomato: [21, 0.9, 3.3, 0.3], salad: [17, 1.3, 1.6, 0.3], broccoli: [39, 3.6, 3.2, 0.6],
  peppers: [32, 0.9, 5.9, 0.1], banana: [90, 1.1, 19.7, 0.2], pear: [54, 0.5, 10.9, 0.3], orange: [45, 0.8, 8, 0.2],
  breast: [107, 24.6, 0, 1], thigh: [121, 19.7, 0, 4.1], beefmince: [156, 21.2, 0, 7.5], turkeymince: [146, 18.9, 0, 7.2], beef: [111, 22.6, 0, 2.3], porkten: [121, 22.2, 0, 3.6], turkey: [100, 20.9, 0, 1.7], ham: [104, 20.2, 0.7, 2.3],
  egg: [140, 12.6, 0.3, 9.8], soymilk: [33, 3.3, 0.3, 1.8], skyr: [63, 11, 4, 0.2], cottage: [92, 12, 3, 4], yoghurt: [66, 3.9, 4.5, 3.6], rye: [225, 7.7, 40, 1.1], wrap: [300, 8.3, 50, 7], pita: [275, 9.1, 53.5, 1.2], ricecake: [390, 7.7, 81.5, 2.8],
  berries: [43, 0.9, 7, 0.5], mango: [68, 0.6, 14.3, 0.6], cherries: [62, 0.8, 13, 0.4], edamame: [143, 11.5, 5.1, 7.4], cantomato: [22, 1.1, 3.8, 0.1], beans: [66, 4.3, 10, 0.3], lentils: [325, 27, 41.8, 1.5], stock: [5, 0.3, 0.2, 0.3], // beans: a can of 400 g with 240 g of beans
  coconut: [70, 0.7, 1.5, 6.8], noodles: [350, 12, 70, 2], pickles: [14, 0.7, 2.1, 0.1], sauerkraut: [19, 1.3, 1.7, 0.3], cocoa: [380, 22.4, 11.6, 20.6], rice: [352, 7.4, 78, 0.9], pasta: [353, 12.6, 70.5, 1.2], oats: [381, 13.5, 59.5, 7.5],
  oil: [823, 0, 0, 91.4], soysauce: [60, 8, 6, 0], protein: [375, 76, 5.9, 4.4], creatine: [0, 0, 0, 0],
};
/** { kcal, protein, carbs, fat } in n units of a food as js/stock.js counts it, or null when it is not in a table. */
export function macros(k, n = 1) {
  const { unit, each } = food(k), g = (unit === 'g' || unit === 'ml' ? n : n * each) / 100, x = DB[k]?.slice(8, 12) || N[k];
  if (unit === 'has') return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  return x ? { kcal: x[0] * g, protein: x[1] * g, carbs: x[2] * g, fat: x[3] * g } : null;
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
