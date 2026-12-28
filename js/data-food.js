// Menu, shopping and cooking, taken from "My Faster Menu".
// Meal steps marked own:true were written for the app because the menu had no instructions for them.

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MEAL_SLOTS = ['Breakfast', 'Snack', 'Lunch', 'Snack 2', 'Dinner'];

const m = (name, ing, steps, from) => ({ name, ing, steps, from });
const shake = (fruit, amount, extra = []) => m(`${fruit} shake`, ['1 scoop protein powder', '250 ml unsweetened soy milk', amount, ...extra],
  ['Put the soy milk in the blender first, then the fruit and powder.', 'Blend for 30–40 seconds. Add ice or a splash of water if it is too thick.']);

export const MENU = [
  [ // Monday
    m('3-egg omelette, tomato, 2 rye bread', ['3 eggs', '1 tomato', '2 slices rye bread', 'Salt, pepper'],
      ['Beat the eggs with salt and pepper.', 'Cook in a non-stick pan on medium heat for 2–3 minutes, until almost set.', 'Add sliced tomato, fold, and cook 1 more minute. Serve with the bread.']),
    shake('Banana', '1 banana'),
    m('Chicken, rice, cucumber', ['Half of the baked chicken breast (200 g raw)', '70% of the cooked rice (70 g dry)', 'Cucumber', '2 tsp oil'],
      ['Reheat the chicken and rice until steaming hot.', 'Slice the cucumber and add the oil, salt and pepper.'], 'sun'),
    m('2 boiled eggs, cucumber', ['2 boiled eggs', 'Half a cucumber'], ['The eggs are already boiled on Sunday. Peel and eat with the cucumber.'], 'sun'),
    m('Beef and bean chilli, 30 g rice', ['40% of the chilli', 'Rest of the cooked rice (30 g dry)', 'Salad or other veg'],
      ['Reheat the chilli and rice until steaming hot.', 'Serve with a big portion of veg.'], 'sun'),
  ],
  [ // Tuesday
    m('60 g oats, berries, 1 scoop protein', ['60 g oats', '1 scoop protein powder', 'Handful of frozen berries', 'Water or a splash of soy milk'],
      ['Cook the oats in water for 3–5 minutes.', 'Take off the heat, wait a minute, then stir in the protein powder.', 'Top with the berries.']),
    m('80 g turkey, 1 rye bread', ['80 g sliced turkey', '1 slice rye bread'], ['Put the turkey on the bread.']),
    m('Chilli in a wrap, salad', ['60% of the chilli', '1 wrap', 'Salad'], ['Reheat the chilli until steaming hot.', 'Warm the wrap for 20 seconds, fill and roll. Eat with the salad.'], 'sun'),
    shake('Mango', 'Handful of frozen mango'),
    m('Chicken thighs, potatoes, carrots', ['150 g baked chicken thighs', '125 g roast potatoes', '3 roast carrots'], ['Reheat everything until steaming hot, in the oven or a pan.'], 'sun'),
  ],
  [ // Wednesday
    m('3 scrambled eggs, tomato, 2 toast', ['3 eggs', '1 tomato', '2 slices rye bread', 'Salt, pepper'],
      ['Toast the bread.', 'Stir the eggs in a non-stick pan on low heat for 2–3 minutes. Take off while still soft.', 'Serve with sliced tomato.']),
    shake('Berry', 'Handful of frozen berries'),
    m('Chicken tomato pasta', ['Rest of the baked chicken breast (200 g raw)', '70 g pasta', 'Half a can of tomatoes', '2 tsp oil', 'Garlic, salt, pepper'],
      ['Boil the pasta.', 'Warm the oil, garlic and tomatoes in a pan for 5 minutes.', 'Add the sliced chicken and heat until steaming hot. Mix in the pasta.'], 'sun'),
    m('80 g turkey, carrots', ['80 g sliced turkey', '1–2 raw carrots'], ['Cut the carrots into sticks and roll the turkey around them.']),
    m('Turkey burger, wedges, big salad', ['1 turkey burger (150 g mince)', '125 g potato wedges', 'Big salad', '2 tsp oil'], ['Fresh from today’s cooking. Serve with a big salad.'], 'wed'),
  ],
  [ // Thursday
    m('250 g skyr, 40 g oats, berries', ['250 g skyr', '40 g oats', 'Handful of berries'], ['Mix the oats into the skyr and top with the berries.', 'For softer oats, mix it the night before.']),
    m('150 g edamame', ['150 g frozen edamame', 'Pinch of salt'], ['Boil for 4–5 minutes, drain, and salt.']),
    m('Turkey burger rice bowl', ['1 turkey burger (200 g mince)', '70 g dry rice, cooked on Wednesday', 'Salad, tomato', '2 tsp oil, soy sauce'],
      ['Reheat the burger and rice until steaming hot.', 'Slice the burger over the rice and add the veg.'], 'wed'),
    shake('Cocoa banana', '1 banana', ['1–2 tsp unsweetened cocoa']),
    m('Beef and broccoli stir-fry, noodles', ['150 g beef strips', '1 broccoli', '30 g noodles', '2 tsp oil', 'Soy sauce, garlic'],
      ['Cook fresh, 10 minutes.'], 'thu'),
  ],
  [ // Friday
    m('Wrap with 2 eggs and 60 g ham', ['1 wrap', '2 eggs', '60 g ham'], ['Scramble or fry the eggs for 2–3 minutes.', 'Fill the wrap with the eggs and ham, then roll.']),
    shake('Pear', '1 pear'),
    m('Lentil chicken soup, 1 rye bread', ['The soup from Wednesday', '1 slice rye bread'], ['Bring the soup to a boil so it is steaming hot all the way through.'], 'wed'),
    m('2 boiled eggs, 1 rice cake', ['2 eggs', '1 rice cake'], ['Boil the eggs for 10 minutes, then cool in cold water.']),
    m('Chicken kebab, half pita, big salad, yoghurt with garlic', ['150 g paprika chicken', 'Half a pita', 'Big salad', '2 peppers', 'Plain yoghurt', '1 clove garlic'],
      ['Reheat the chicken until steaming hot.', 'Mix the yoghurt with crushed garlic and salt.', 'Fill the half pita, and put the rest on the salad.'], 'wed'),
  ],
  [ // Saturday
    m('Protein pancakes', ['2 eggs', '1 banana', '40 g oats', '1 scoop protein powder'], ['Blend everything into a batter.', 'Fry small pancakes in a non-stick pan on medium heat, 1–2 minutes each side.']),
    m('150 g cottage cheese, tomatoes', ['150 g cottage cheese', 'Tomatoes', 'Pepper'], ['Slice the tomatoes over the cottage cheese.']),
    m('Beef burger, 250 g potatoes, pickles', ['1 beef burger (200 g mince), thawed', '250 g roast potatoes', 'Pickles', '2 tsp oil'],
      ['Cook the potatoes fresh.', 'Reheat the burger until steaming hot. Serve with pickles.'], 'sat'),
    shake('Cherry', 'Handful of frozen cherries'),
    m('Chicken curry, 30 g rice, peppers', ['Smaller curry box, thawed', '30 g dry rice, cooked today', 'Peppers'], ['Reheat the curry until steaming hot.', 'Serve with the fresh rice and sliced peppers.'], 'sat'),
  ],
  [ // Sunday
    m('3 eggs in tomato sauce, 1 bread', ['3 eggs', '1 can tomatoes', '1 slice rye bread', 'Garlic, paprika, salt'],
      ['Simmer the tomatoes with garlic and paprika for 5 minutes.', 'Make 3 small wells and crack in the eggs.', 'Cover and cook 5–7 minutes, until the whites are set. Eat with the bread.']),
    shake('Orange', '1 orange'),
    m('Chicken curry, 70 g rice, salad', ['Bigger curry box, thawed', '70 g dry rice, cooked on Saturday', 'Salad'], ['Reheat the curry and rice until steaming hot. Serve with salad.'], 'sat'),
    m('Small chicken wrap', ['100 g paprika chicken, thawed', '1 wrap', 'Salad'], ['Heat the chicken until steaming hot, fill the wrap and roll.'], 'wed'),
    m('Pork, 125 g potatoes, sauerkraut', ['150 g pork tenderloin, thawed', '125 g potatoes', 'Sauerkraut', '2 tsp oil'], ['Cook fresh in the oven, 40 minutes.'], 'sunfresh'),
  ],
];

// Short title and one-line detail for every meal, so a day reads at a glance.
export const SHORT = [
  [['Omelette', '3 eggs, tomato, 2 rye bread'], ['Banana shake', ''], ['Chicken and rice', 'Cucumber'], ['2 boiled eggs', 'Cucumber'], ['Beef chilli', '30 g rice']],
  [['Protein oats', '60 g oats, berries'], ['Turkey on rye', '80 g turkey, 1 bread'], ['Chilli wrap', 'Salad'], ['Mango shake', ''], ['Chicken thighs', 'Potatoes, carrots']],
  [['Scrambled eggs', '3 eggs, tomato, 2 toast'], ['Berry shake', ''], ['Chicken pasta', 'Tomato sauce'], ['Turkey, carrots', '80 g turkey'], ['Turkey burger', 'Wedges, big salad']],
  [['Skyr and oats', '250 g skyr, 40 g oats, berries'], ['Edamame', '150 g'], ['Burger rice bowl', 'Turkey burger, 70 g rice'], ['Cocoa banana shake', ''], ['Beef stir-fry', 'Broccoli, noodles']],
  [['Egg and ham wrap', '2 eggs, 60 g ham'], ['Pear shake', ''], ['Lentil chicken soup', '1 rye bread'], ['2 boiled eggs', '1 rice cake'], ['Chicken kebab', 'Half pita, big salad, garlic yoghurt']],
  [['Protein pancakes', '2 eggs, banana, 40 g oats'], ['Cottage cheese', '150 g, tomatoes'], ['Beef burger', '250 g potatoes, pickles'], ['Cherry shake', ''], ['Chicken curry', '30 g rice, peppers']],
  [['Eggs in tomato sauce', '3 eggs, 1 bread'], ['Orange shake', ''], ['Chicken curry', '70 g rice, salad'], ['Chicken wrap', '100 g chicken'], ['Pork and potatoes', 'Sauerkraut']],
];

export const PORTIONS = {
  intro: '1,950 kcal, 165 g protein a day. Raw or dry weight. No fish, no mushrooms.',
  rows: [
    ['Shake', '1 scoop protein, 250 ml unsweetened soy milk, fruit'],
    ['Lunch', '200 g lean meat, 70 g rice or pasta or 250 g potatoes, veg, 2 tsp oil'],
    ['Dinner', '150 g lean meat, 30 g rice or noodles or 125 g potatoes, double veg, 2 tsp oil'],
  ],
};

/* ---------- shopping ---------- */
export const SECTIONS = ['Fruit and veg', 'Meat', 'Dairy and eggs', 'Bread', 'Frozen', 'Cans and dry goods', 'Other'];
const i = (id, sec, name, qty, use) => ({ id, sec: SECTIONS[sec], name, qty, use });

export const TRIPS = {
  sun: { name: 'Sunday', covers: 'Monday to Wednesday', items: [
    i('s1', 0, 'Potatoes', '125 g', 'Tue dinner'), i('s2', 0, 'Carrots', '6', 'Tue dinner, Wed snack, soup'),
    i('s3', 0, 'Onions', '3', 'Chilli, curry, soup'), i('s4', 0, 'Garlic', '1 bulb', 'Chilli, pasta, yoghurt'),
    i('s5', 0, 'Cucumbers', '2', 'Monday'), i('s6', 0, 'Tomatoes', '6', 'Breakfasts'), i('s7', 0, 'Salad', '1–2 bags', 'Mon to Wed'), i('s8', 0, 'Banana', '1', 'Mon shake'),
    i('s9', 1, 'Chicken breast', '400 g', 'Mon and Wed lunch'), i('s10', 1, 'Boneless chicken thighs', '150 g', 'Tue dinner'),
    i('s11', 1, 'Lean beef mince', '350 g', 'Chilli'), i('s12', 1, 'Sliced turkey', '160 g', 'Tue and Wed snack'),
    i('s13', 2, 'Eggs', '10', 'Mon and Wed'), i('s14', 2, 'Unsweetened soy milk', '1 litre', 'Shakes'),
    i('s15', 3, 'Rye bread', '1 loaf', 'Freeze half'), i('s16', 3, 'Wraps', '1 pack', 'Freeze half'),
    i('s17', 4, 'Frozen berries', '1 bag', 'Tue, Wed, Thu'), i('s18', 4, 'Frozen mango', '1 bag', 'Tue shake'),
    i('s19', 5, 'Canned tomatoes', '2 cans', 'Chilli, Wed pasta'), i('s20', 5, 'Canned beans', '1 can', 'Chilli'),
  ] },
  wed: { name: 'Wednesday', covers: 'Wednesday dinner to Sunday', items: [
    i('w1', 0, 'Potatoes', '500 g', 'Wed, Sat, Sun'), i('w2', 0, 'Broccoli', '2', 'Thu stir-fry'), i('w3', 0, 'Peppers', '4', 'Kebab, curry'),
    i('w4', 0, 'Onions', '3', 'Curry, soup'), i('w5', 0, 'Tomatoes', '6', 'Salads, Sat snack'), i('w6', 0, 'Salad', '2 bags', 'Wed to Sun'),
    i('w7', 0, 'Bananas', '2', 'Thu shake, Sat pancakes'), i('w8', 0, 'Pear', '1', 'Fri shake'), i('w9', 0, 'Orange', '1', 'Sun shake'),
    i('w10', 1, 'Chicken breast', '800 g', 'Curry, soup, kebab, wrap'), i('w11', 1, 'Turkey mince', '350 g', 'Wed and Thu burgers'),
    i('w12', 1, 'Lean beef mince', '200 g', 'Sat burger'), i('w13', 1, 'Beef strips', '150 g', 'Thu stir-fry'),
    i('w14', 1, 'Pork tenderloin', '150 g', 'Sun dinner'), i('w15', 1, 'Ham', '60 g', 'Fri wrap'),
    i('w16', 2, 'Eggs', '10', 'Fri to Sun'), i('w17', 2, 'Skyr', '250 g', 'Thu breakfast'), i('w18', 2, 'Cottage cheese', '150 g', 'Sat snack'),
    i('w19', 2, 'Small plain yoghurt', '1', 'Fri kebab'), i('w20', 2, 'Unsweetened soy milk', '1 litre', 'Shakes'),
    i('w21', 3, 'Pita', '1 pack', 'Fri kebab'), i('w22', 3, 'Rice cakes', '1 pack', 'Fri snack'),
    i('w23', 4, 'Frozen cherries', '1 bag', 'Sat shake'), i('w24', 4, 'Frozen edamame', '150 g', 'Thu snack'),
    i('w25', 5, 'Red lentils', '60 g', 'Soup'), i('w26', 5, 'Stock', 'For 500 ml', 'Soup'), i('w27', 5, 'Light coconut milk', '200 ml', 'Curry'),
    i('w28', 5, 'Canned tomatoes', '1 can', 'Sun breakfast'), i('w29', 5, 'Noodles', '30 g', 'Thu stir-fry'), i('w30', 5, 'Pickles', '1 jar', 'Sat burger'),
    i('w31', 5, 'Sauerkraut', '1 pack', 'Sun dinner'), i('w32', 5, 'Unsweetened cocoa', '1 pack', 'Thu shake'),
  ] },
};

export const STOCK = [
  ['rice', 'Rice'], ['pasta', 'Pasta'], ['oats', 'Oats'], ['oil', 'Oil'], ['soy', 'Soy sauce'], ['salt', 'Salt'], ['pepper', 'Pepper'],
  ['paprika', 'Paprika'], ['cumin', 'Cumin'], ['chilli', 'Chilli'], ['curry', 'Curry powder'],
  ['protein', 'Protein powder', '9 scoops a week'], ['creatine', 'Creatine', '3–5 g a day'],
].map(([id, name, note]) => ({ id, name, note: note || '' }));

/* ---------- cooking ---------- */
// step: text, optional timer in minutes
const t = (text, min) => (min ? { text, min } : { text });
export const COOK = {
  sun: { name: 'Sunday', day: 6, time: '1 h', tasks: [
    { id: 'a', title: 'Potatoes, carrots', need: ['125 g potatoes', '3 carrots'], steps: [t('Oven 200 °C'), t('Cut, put on a tray'), t('Roast 35–40 min', 35)] },
    { id: 'b', title: 'Chicken', need: ['400 g breast', '150 g thighs', 'Paprika, salt, pepper'], steps: [t('Season'), t('Bake 20–30 min, same oven', 20), t('Check 75 °C inside')] },
    { id: 'c', title: 'Chilli', need: ['350 g beef mince', '1 onion, garlic', '1 can tomatoes', '1 can beans', 'Cumin, chilli, paprika'], steps: [t('Fry onion, garlic, mince'), t('Add tomatoes, beans, spices'), t('Simmer 25 min', 25)] },
    { id: 'd', title: 'Rice, eggs', need: ['100 g rice', '2 eggs'], steps: [t('Boil the rice'), t('Boil the eggs 10 min', 10)] },
    { id: 'p', title: 'Pack', pack: true, steps: [t('Mon lunch: half the breast, 70% rice'), t('Mon dinner: 40% chilli, rest of rice'), t('Tue lunch: 60% chilli'), t('Tue dinner: thighs, potatoes, carrots'), t('Wed lunch: rest of the breast'), t('In the fridge within 1–2 h')] },
  ] },
  wed: { name: 'Wednesday', day: 2, time: '1.5 h', tasks: [
    { id: 'a', title: 'Wedges', need: ['125 g potatoes'], steps: [t('Oven 200 °C, cut wedges'), t('Bake 35–40 min', 35)] },
    { id: 'b', title: 'Burgers', need: ['350 g turkey mince', '200 g beef mince', 'Salt, pepper'], steps: [t('Shape: 150 g turkey (Wed), 200 g turkey (Thu), 200 g beef (Sat)'), t('Fry 5–7 min', 5), t('Turn, fry 5–7 min', 5), t('Check 75 °C inside')] },
    { id: 'c', title: 'Curry', need: ['350 g chicken', '1 onion', 'Curry powder', '200 ml light coconut milk'], steps: [t('Fry onion, chicken, curry powder'), t('Add coconut milk, simmer 15 min', 15)] },
    { id: 'd', title: 'Soup', need: ['60 g red lentils', '200 g chicken', '1 carrot', '1 onion', '500 ml stock'], steps: [t('Cut everything small'), t('Simmer all 20 min', 20)] },
    { id: 'e', title: 'Paprika chicken', need: ['250 g chicken', 'Paprika'], steps: [t('Cut strips, season'), t('Fry 8–10 min', 8), t('Split: 150 g kebab, 100 g wrap')] },
    { id: 'f', title: 'Rice for Thursday', need: ['70 g rice'], steps: [t('Boil the rice')] },
    { id: 'p', title: 'Fridge', pack: true, steps: [t('Burgers for Wed and Thu'), t('Soup'), t('Kebab chicken, 150 g'), t('Thursday rice')] },
    { id: 'q', title: 'Freezer', pack: true, steps: [t('Curry: small box Sat, big box Sun'), t('Beef burger'), t('Wrap chicken, 100 g'), t('Raw pork')] },
  ] },
  thu: { name: 'Beef stir-fry', day: 3, time: '10 min', fresh: true, tasks: [
    { id: 'a', title: 'Stir-fry', need: ['150 g beef strips', '1 broccoli', '30 g noodles', '2 tsp oil', 'Soy sauce, garlic'], steps: [t('Boil the noodles'), t('Fry beef 2–3 min, take out'), t('Fry broccoli, garlic 4–5 min', 4), t('Mix all, add soy sauce')] },
  ] },
  sat: { name: 'Potatoes, rice', day: 5, time: '40 min', fresh: true, tasks: [
    { id: 'a', title: 'Potatoes', need: ['250 g potatoes'], steps: [t('Oven 200 °C, cut'), t('Roast 35–40 min', 35)] },
    { id: 'b', title: 'Rice', need: ['100 g rice'], steps: [t('Boil the rice'), t('30 g tonight, 70 g in the fridge for Sun')] },
  ] },
  sunfresh: { name: 'Pork, potatoes', day: 6, time: '40 min', fresh: true, tasks: [
    { id: 'a', title: 'Oven 200 °C', need: ['150 g pork tenderloin', '125 g potatoes', 'Sauerkraut', '2 tsp oil'], steps: [t('Potatoes in, 35–40 min', 35), t('After 15 min: pork in, 20–25 min', 20), t('Check 75 °C, rest 5 min', 5), t('Serve with sauerkraut')] },
  ] },
};

// The big sessions in the order to start things: [minute, task + step]
export const TIMES = {
  sun: [[0, 'a0'], [2, 'a1'], [6, 'b0'], [10, 'a2'], [12, 'c0'], [22, 'c1'], [23, 'c2'], [24, 'b1'], [26, 'd0'], [28, 'd1'], [48, 'b2'], [50, 'p0'], [51, 'p1'], [52, 'p2'], [53, 'p3'], [54, 'p4'], [55, 'p5']],
  wed: [[0, 'a0'], [5, 'a1'], [6, 'd0'], [16, 'd1'], [18, 'c0'], [26, 'c1'], [28, 'b0'], [34, 'f0'], [42, 'b1'], [47, 'b2'], [53, 'b3'], [54, 'e0'], [58, 'e1'], [68, 'e2'], [70, 'p0'], [71, 'p1'], [72, 'p2'], [73, 'p3'], [76, 'q0'], [77, 'q1'], [78, 'q2'], [79, 'q3']],
};

// "Move to fridge night before": weekday index of the evening -> what to move
export const THAW = {
  4: ['Beef burger', 'Smaller curry box'],
  5: ['Bigger curry box', 'Wrap chicken', 'Raw pork'],
};

export const SAFETY = [['thermo', '75 °C inside', 'chicken, burgers, pork'], ['snow', 'Chill in 1–2 h', 'all cooked food'], ['bowl', 'Rice: next day', 'no later'], ['loop', 'Reheat once', 'steaming hot']];
