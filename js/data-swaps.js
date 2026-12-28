// Meals to swap in. They follow the plan's portions: lunch 200 g lean meat, dinner 150 g, no fish, no mushrooms.
const s = (id, kind, short, pic, ing, steps) => ({ id, kind, name: short, short, pic, ing, steps });
const shake = (id, fruit, pic, ing) => s(id, 'shake', `${fruit} shake`, pic, ['1 scoop protein powder', '250 ml unsweetened soy milk', ...ing], ['Put the soy milk in the blender first, then the rest.', 'Blend for 30–40 seconds.']);

export const SWAPS = [
  s('b1', 'breakfast', 'Ham omelette', 'omelette', ['3 eggs', '60 g ham', '1 tomato', '1 slice rye bread'], ['Beat the eggs and cook on medium heat for 2–3 minutes.', 'Add the ham and tomato, fold, cook 1 more minute.']),
  s('b2', 'breakfast', 'Skyr, banana, oats', 'skyr', ['250 g skyr', '40 g oats', '1 banana'], ['Mix the oats into the skyr and top with sliced banana.']),
  s('b3', 'breakfast', 'Banana protein oats', 'oats', ['50 g oats', '1 scoop protein powder', '1 banana'], ['Cook the oats in water for 3–5 minutes.', 'Take off the heat, wait a minute, stir in the powder. Top with banana.']),
  s('b4', 'breakfast', 'Cottage cheese on rye', 'cottagetomato', ['200 g cottage cheese', '2 slices rye bread', '1 tomato'], ['Toast the bread. Top with cottage cheese and sliced tomato.']),
  s('b5', 'breakfast', 'Protein pancakes', 'pancakes', ['2 eggs', '1 banana', '40 g oats', '1 scoop protein powder'], ['Blend everything into a batter.', 'Fry small pancakes, 1–2 minutes each side.']),
  s('b6', 'breakfast', 'Scrambled eggs on rye', 'scrambled', ['3 eggs', '1 tomato', '2 slices rye bread'], ['Toast the bread.', 'Stir the eggs on low heat for 2–3 minutes. Serve with the tomato.']),
  shake('k1', 'Banana', 'bananashake', ['1 banana']), shake('k2', 'Berry', 'berryshake', ['Handful of frozen berries']), shake('k3', 'Mango', 'mangoshake', ['Handful of frozen mango']), shake('k4', 'Cherry', 'cherryshake', ['Handful of frozen cherries']),
  shake('k5', 'Orange', 'orangeshake', ['1 orange']), shake('k6', 'Pear', 'pearshake', ['1 pear']), shake('k7', 'Cocoa banana', 'cocoashake', ['1 banana', '1–2 tsp unsweetened cocoa']),
  s('n1', 'snack', 'Skyr and berries', 'skyrberries', ['200 g skyr', 'Handful of berries'], ['Top the skyr with the berries.']),
  s('n2', 'snack', 'Cottage cheese, tomatoes', 'cottagetomato', ['150 g cottage cheese', '2 tomatoes'], ['Slice the tomatoes over the cottage cheese.']),
  s('n3', 'snack', 'Boiled eggs, cucumber', 'eggcucumber', ['2 eggs', 'Half a cucumber'], ['Boil the eggs for 10 minutes, then cool in cold water.']),
  s('n4', 'snack', 'Turkey on rye', 'turkeyrye', ['80 g sliced turkey', '1 slice rye bread'], ['Put the turkey on the bread.']),
  s('n5', 'snack', 'Edamame', 'edamame', ['150 g frozen edamame', 'Salt'], ['Boil for 4–5 minutes, drain, and salt.']),
  s('n6', 'snack', 'Ham and rice cakes', 'ricecake', ['80 g ham', '2 rice cakes'], ['Put the ham on the rice cakes.']),
  s('l1', 'lunch', 'Chicken pasta', 'pastadish', ['200 g chicken breast', '70 g pasta', '1 can tomatoes', '1 clove garlic', '2 tsp oil'], ['Boil the pasta.', 'Fry the chicken in strips for 6–8 minutes, until 75 °C inside.', 'Add garlic and tomatoes, simmer 5 minutes, mix in the pasta.']),
  s('l2', 'lunch', 'Beef and pepper rice', 'stirfry', ['200 g beef strips', '70 g rice', '2 peppers', '2 tsp oil', 'Soy sauce'], ['Boil the rice.', 'Fry the beef 2–3 minutes and take it out.', 'Fry the peppers 4–5 minutes, mix all, add soy sauce.']),
  s('l3', 'lunch', 'Turkey burger, potatoes', 'patties', ['200 g turkey mince', '250 g potatoes', 'Big salad', '2 tsp oil'], ['Oven 200 °C. Cut the potatoes and roast for 35–40 minutes.', 'Shape a burger and fry 5–7 minutes each side, until 75 °C inside.']),
  s('l4', 'lunch', 'Chicken thighs, potatoes', 'chickenpotatoes', ['200 g chicken thighs', '250 g potatoes', '2 carrots', '1 tsp oil'], ['Oven 200 °C. Cut the potatoes and carrots, roast for 35–40 minutes.', 'Add the thighs for the last 25–30 minutes, until 75 °C inside.']),
  s('l5', 'lunch', 'Chicken wraps', 'chickenwrap', ['200 g chicken breast', '2 wraps', 'Salad', '1 tomato', '1 tsp oil'], ['Fry the chicken in strips for 6–8 minutes, until 75 °C inside.', 'Fill the wraps with chicken, salad and tomato, then roll.']),
  s('d1', 'dinner', 'Chicken kebab', 'kebab', ['150 g chicken breast', 'Half a pita', 'Big salad', 'Plain yoghurt', '1 clove garlic', 'Paprika', '1 tsp oil'], ['Fry the chicken with paprika for 8–10 minutes, until 75 °C inside.', 'Mix the yoghurt with crushed garlic and salt. Fill the pita.']),
  s('d2', 'dinner', 'Beef and pepper noodles', 'stirfry', ['150 g beef strips', '30 g noodles', '2 peppers', '1 onion', '2 tsp oil', 'Soy sauce'], ['Boil the noodles.', 'Fry the beef 2–3 minutes and take it out.', 'Fry the vegetables 4–5 minutes, mix all, add soy sauce.']),
  s('d3', 'dinner', 'Pork and potatoes', 'porkapple', ['150 g pork tenderloin', '125 g potatoes', '1 broccoli', '2 tsp oil'], ['Oven 200 °C. Potatoes in for 35–40 minutes.', 'After 15 minutes add the pork for 20–25 minutes, until 75 °C inside.', 'Boil the broccoli for 5 minutes.']),
  s('d4', 'dinner', 'Turkey burger, wedges', 'patties', ['150 g turkey mince', '125 g potatoes', 'Big salad', '2 tsp oil'], ['Oven 200 °C. Cut wedges and bake for 35–40 minutes.', 'Fry the burger 5–7 minutes each side, until 75 °C inside.']),
  s('d5', 'dinner', 'Lentil chicken soup', 'soup', ['60 g red lentils', '150 g chicken breast', '1 carrot', '1 onion', '500 ml stock'], ['Cut everything small.', 'Simmer for 20 minutes, until the chicken is 75 °C inside.']),
  s('d6', 'dinner', 'Eggs in tomato sauce', 'tomatoeggs', ['3 eggs', '1 can tomatoes', '1 slice rye bread', '1 clove garlic', 'Paprika', '1 tsp oil'], ['Simmer the tomatoes with garlic and paprika for 5 minutes.', 'Crack in the eggs, cover, cook 5–7 minutes until the whites are set.']),
];
export const swapById = (id) => SWAPS.find((x) => x.id === id);
