// Menu, shopping and cooking, taken from "My Faster Menu".
// Meal steps read "short text | details". The menu itself only had short instructions, the details were written for the app.

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MEAL_SLOTS = ['Breakfast', 'Snack', 'Lunch', 'Snack 2', 'Dinner'];

const m = (name, ing, steps, from) => ({ name, ing, steps, from });
const shake = (fruit, amount, extra = []) => m(`${fruit} shake`, ['1 scoop protein powder', '250 ml unsweetened soy milk', amount, ...extra],
  ['Soy milk first, then the rest | 250 ml. Liquid at the bottom keeps the powder from sticking.', 'Blend 30–40 seconds | Too thick? Add water. Frozen fruit makes it cold, with fresh fruit add ice.']);

export const MENU = [
  [ // Monday
    m('3-egg omelette, tomato, 2 rye bread', ['3 eggs', '1 tomato', '2 slices rye bread', 'Salt, pepper'],
      ['Beat 3 eggs with salt and pepper | A fork is enough, 30 seconds. Slice the tomato.',
        'Cook 2–3 min on medium heat | Non-stick pan. Pull the edges in and let the runny egg flow under. Stop while the top is still a little wet.',
        'Add tomato, fold, 1 more min | Tomato on one half, fold the other over. Eat with the bread.']),
    shake('Banana', '1 banana'),
    m('Chicken, rice, cucumber', ['Half of the baked chicken breast (200 g raw)', '70% of the cooked rice (70 g dry)', 'Cucumber', '2 tsp oil'],
      ['Reheat chicken and rice | Microwave 2–3 min at 800 W, stir halfway, or a pan with 2 tbsp water and a lid for 5 min. It must steam in the middle.',
        'Cucumber on the side | Slice it. Mix with 2 tsp oil, salt and pepper, and pour it over the rice.'], 'sun'),
    m('2 boiled eggs, cucumber', ['2 boiled eggs', 'Half a cucumber'],
      ['Peel the eggs | Boiled on Sunday, in the fridge. Crack all around and peel under cold water.',
        'Slice the cucumber | Half a cucumber, a little salt on both.'], 'sun'),
    m('Beef and bean chilli, 30 g rice', ['40% of the chilli', 'Rest of the cooked rice (30 g dry)', 'Salad or other veg'],
      ['Reheat chilli and rice | Microwave 2–3 min at 800 W, stir halfway, or a pan with 2 tbsp water and a lid for 5 min. It must steam in the middle.',
        'Add a big portion of veg | Half the plate: salad, or the leftover cucumber.'], 'sun'),
  ],
  [ // Tuesday
    m('60 g oats, berries, 1 scoop protein', ['60 g oats', '1 scoop protein powder', 'Handful of frozen berries', 'Water or a splash of soy milk'],
      ['Cook the oats 3–5 min | 60 g oats, 250 ml water, a pinch of salt. Medium heat, stir often.',
        'Stir in the protein powder | Off the heat, wait 1 min, or it turns lumpy. Add a splash of water or soy milk.',
        'Berries on top | A handful, about 80 g. Frozen is fine, they thaw in the hot oats.']),
    m('80 g turkey, 1 rye bread', ['80 g sliced turkey', '1 slice rye bread'],
      ['Turkey on the bread | About 4 slices. Toast the bread first if it was frozen.']),
    m('Chilli in a wrap, salad', ['60% of the chilli', '1 wrap', 'Salad'],
      ['Reheat the chilli | Microwave 2–3 min at 800 W, stir halfway, or a pan with 2 tbsp water and a lid for 5 min. It must steam in the middle.',
        'Warm the wrap 20 seconds | Dry pan or microwave, then it does not tear.',
        'Fill and roll | Chilli in the middle, fold in the sides, roll tight. Too full? Eat the rest with the salad.'], 'sun'),
    shake('Mango', 'Handful of frozen mango'),
    m('Chicken thighs, potatoes, carrots', ['150 g baked chicken thighs', '125 g roast potatoes', '3 roast carrots'],
      ['Reheat everything | Oven 180 °C for 15 min keeps the potatoes crisp. Microwave: 3 min at 800 W. It must steam in the middle.'], 'sun'),
  ],
  [ // Wednesday
    m('3 scrambled eggs, tomato, 2 toast', ['3 eggs', '1 tomato', '2 slices rye bread', 'Salt, pepper'],
      ['Toast 2 slices of bread | Straight from the freezer is fine.',
        'Stir the eggs 2–3 min on low heat | Beat 3 eggs with salt and pepper. Non-stick pan, push them slowly with a spatula. Off the heat while still soft, they go on cooking.',
        'Tomato on the side | Sliced, with a little salt.']),
    shake('Berry', 'Handful of frozen berries'),
    m('Chicken tomato pasta', ['Rest of the baked chicken breast (200 g raw)', '70 g pasta', 'Half a can of tomatoes', '2 tsp oil', 'Garlic, salt, pepper'],
      ['Boil the pasta | 70 g in plenty of salted water, as long as the pack says. Keep a little of the water.',
        'Garlic and tomatoes, 5 min | 2 tsp oil, medium heat, 1 sliced clove for 30 seconds. Then half a can of tomatoes, salt and pepper.',
        'Add sliced chicken, then pasta | Heat the chicken in the sauce about 3 min until it steams. Mix in the pasta and 2 tbsp of its water.'], 'sun'),
    m('80 g turkey, carrots', ['80 g sliced turkey', '1–2 raw carrots'],
      ['Cut 1–2 carrots into sticks | Peel them first.',
        'Roll the turkey around them | One slice per stick or two.']),
    m('Turkey burger, wedges, big salad', ['1 turkey burger (150 g mince)', '125 g potato wedges', 'Big salad', '2 tsp oil'],
      ['Burger and wedges from today | The 150 g burger. Eat them hot, straight after cooking.',
        'Big salad | Half a bag and 1 tomato. Use what is left of the 2 tsp oil, plus salt and pepper.'], 'wed'),
  ],
  [ // Thursday
    m('250 g skyr, 40 g oats, berries', ['250 g skyr', '40 g oats', 'Handful of berries'],
      ['Mix oats into the skyr | 250 g and 40 g. Softer: mix it the evening before and keep it in the fridge.',
        'Berries on top | A handful, about 80 g. Frozen ones need 10 min, or go in the evening before.']),
    m('150 g edamame', ['150 g frozen edamame', 'Pinch of salt'],
      ['Boil 4–5 min | From frozen, in boiling water.',
        'Drain and salt | In the pods? Squeeze out the beans, do not eat the pod.']),
    m('Turkey burger rice bowl', ['1 turkey burger (200 g mince)', '70 g dry rice, cooked on Wednesday', 'Salad, tomato', '2 tsp oil, soy sauce'],
      ['Reheat burger and rice | Microwave 2–3 min at 800 W, stir halfway, or a pan with 2 tbsp water and a lid for 5 min. It must steam in the middle.',
        'Build the bowl | Rice, sliced burger, salad, tomato. 2 tsp oil and 2 tsp soy sauce over it.'], 'wed'),
    shake('Cocoa banana', '1 banana', ['1–2 tsp unsweetened cocoa']),
    m('Beef and broccoli stir-fry, noodles', ['150 g beef strips', '1 broccoli', '30 g noodles', '2 tsp oil', 'Soy sauce, garlic'],
      ['Cook fresh, 10 min | Tap Cook below for the steps.'], 'thu'),
  ],
  [ // Friday
    m('Wrap with 2 eggs and 60 g ham', ['1 wrap', '2 eggs', '60 g ham'],
      ['Fry or scramble 2 eggs, 2–3 min | Non-stick pan, medium heat, a little salt.',
        'Fill the wrap | Warm it 20 seconds first. Ham, then eggs, fold in the sides and roll.']),
    shake('Pear', '1 pear'),
    m('Lentil chicken soup, 1 rye bread', ['The soup from Wednesday', '1 slice rye bread'],
      ['Bring the soup to the boil | Medium heat, stir so the lentils do not burn. Let it bubble 1–2 min. Too thick? Add water.',
        'Eat with the bread | 1 slice.'], 'wed'),
    m('2 boiled eggs, 1 rice cake', ['2 eggs', '1 rice cake'],
      ['Boil the eggs 10 min | Lower them into boiling water with a spoon.',
        'Cool 5 min in cold water | Then they peel easily. Eat with the rice cake and a little salt.']),
    m('Chicken kebab, half pita, big salad, yoghurt with garlic', ['150 g paprika chicken', 'Half a pita', 'Big salad', '2 peppers', 'Plain yoghurt', '1 clove garlic'],
      ['Reheat the chicken | Microwave 2–3 min at 800 W, stir halfway, or a pan with 2 tbsp water and a lid for 5 min. It must steam in the middle.',
        'Garlic yoghurt | Crush 1 small clove into the yoghurt, add salt.',
        'Fill the half pita | Toast it first. Chicken, salad, sliced peppers, yoghurt. The rest of the salad goes on the side.'], 'wed'),
  ],
  [ // Saturday
    m('Protein pancakes', ['2 eggs', '1 banana', '40 g oats', '1 scoop protein powder'],
      ['Blend everything | 2 eggs, 1 banana, 40 g oats, 1 scoop. Let it stand 5 min so it thickens.',
        'Fry small ones, 1–2 min a side | Non-stick pan, medium-low heat, about 2 tbsp each. Turn when bubbles show. Protein powder burns fast.']),
    m('150 g cottage cheese, tomatoes', ['150 g cottage cheese', 'Tomatoes', 'Pepper'],
      ['Tomatoes over the cottage cheese | Slice 2 tomatoes, add pepper.']),
    m('Beef burger, 250 g potatoes, pickles', ['1 beef burger (200 g mince), thawed', '250 g roast potatoes', 'Pickles', '2 tsp oil'],
      ['Roast the potatoes | Start 45 min before you eat. The steps are under Cook: Potatoes, rice.',
        'Reheat the burger | It must be fully thawed. Pan with a lid, medium-low heat, 3–4 min a side, until it steams in the middle.',
        'Pickles on the side | About 50 g.'], 'sat'),
    shake('Cherry', 'Handful of frozen cherries'),
    m('Chicken curry, 30 g rice, peppers', ['Smaller curry box, thawed', '30 g dry rice, cooked today', 'Peppers'],
      ['Cook the rice | The steps are under Cook: Potatoes, rice. Take one third tonight, the rest is for Sunday.',
        'Reheat the curry | The small box, thawed. Pot, medium heat, 5 min, stir until it bubbles.',
        'Slice 2 peppers | Raw on the side, or 3 min in the curry.'], 'sat'),
  ],
  [ // Sunday
    m('3 eggs in tomato sauce, 1 bread', ['3 eggs', '1 can tomatoes', '1 slice rye bread', 'Garlic, paprika, salt'],
      ['Simmer tomatoes 5 min | Pan with a lid. 1 can of tomatoes, 1 sliced clove of garlic, 1 tsp paprika, salt.',
        'Crack in 3 eggs | Make 3 small wells with a spoon, one egg in each.',
        'Lid on, 5–7 min | Low heat, until the whites are set. Eat from the pan with the bread.']),
    shake('Orange', '1 orange'),
    m('Chicken curry, 70 g rice, salad', ['Bigger curry box, thawed', '70 g dry rice, cooked on Saturday', 'Salad'],
      ['Reheat curry and rice | The big box, thawed, and Saturday’s rice. Pot or microwave, stir halfway, until it steams in the middle.',
        'Salad on the side | A quarter of a bag.'], 'sat'),
    m('Small chicken wrap', ['100 g paprika chicken, thawed', '1 wrap', 'Salad'],
      ['Heat the chicken 3–4 min | Fully thawed. Hot pan with 1 tbsp water, or 1–2 min in the microwave, until it steams.',
        'Fill and roll | Warm the wrap 20 seconds. Chicken, salad, fold in the sides, roll.'], 'wed'),
    m('Pork, 125 g potatoes, sauerkraut', ['150 g pork tenderloin, thawed', '125 g potatoes', 'Sauerkraut', '2 tsp oil'],
      ['Cook fresh, 40 min | Tap Cook below for the steps.'], 'sunfresh'),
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
export const SECTIONS = ['Fruit and veg', 'Meat', 'Dairy and eggs', 'Bread', 'Frozen', 'Cans and dry goods', 'Drinks', 'Snacks', 'Sport and health', 'Other'];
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
// step: short text, timer in minutes (0 for none), details that open when it is that step's turn
const t = (text, min, more) => ({ text, ...(min ? { min } : {}), ...(more ? { more } : {}) });
export const COOK = {
  sun: { name: 'Sunday', day: 6, time: '1 h', tasks: [
    { id: 'a', title: 'Potatoes, carrots', need: ['125 g potatoes', '3 carrots', '2 tsp oil'], steps: [
      t('Oven 200 °C', 0, 'Fan oven: 180 °C. Line two trays with baking paper, one for vegetables and one for chicken.'),
      t('Cut, put on a tray', 0, 'Peel the carrots. Cut everything into 2–3 cm pieces of the same size. Mix with 2 tsp oil, salt and pepper. Spread out in one layer.'),
      t('Roast 35–40 min', 35, 'Middle shelf. Turn once after 20 min. Done when golden and a fork goes in easily.'),
    ] },
    { id: 'b', title: 'Chicken', need: ['400 g breast', '150 g thighs', 'Paprika, salt, pepper'], steps: [
      t('Season', 0, 'Pat dry with kitchen paper, do not rinse it. Rub with ½ tsp salt, 1 tsp paprika and pepper. Then wash hands, knife and board with soap.'),
      t('Bake 20–30 min, same oven', 20, 'Leave space between the pieces. Thighs and thin breasts take about 20 min, thick breasts 25–30.'),
      t('Check 75 °C inside', 0, 'Measure the thickest part of every piece. Under 75 °C: back in for 5 min. Rest 5 min before cutting, so it stays juicy.'),
    ] },
    { id: 'c', title: 'Chilli', need: ['350 g beef mince', '1 onion, garlic', '1 can tomatoes', '1 can beans', '2 tsp oil', 'Cumin, chilli, paprika'], steps: [
      t('Fry onion, garlic, mince', 0, 'Chop 1 onion and 1 clove of garlic. Big pot, 2 tsp oil, medium heat: onion 4 min until soft, garlic 1 min. Turn up the heat, add the mince, break it up, 6–8 min until no pink is left.'),
      t('Add tomatoes, beans, spices', 0, 'First 1 tsp cumin, 1 tsp paprika, ½ tsp chilli and ½ tsp salt, stir 30 seconds. Then the tomatoes, half a can of water and the rinsed beans.'),
      t('Simmer 25 min', 25, 'Low heat, small bubbles, lid half on. Stir every 5 min. Done when thick. Taste it, then add salt or chilli.'),
    ] },
    { id: 'd', title: 'Rice, eggs', need: ['100 g rice', '2 eggs'], steps: [
      t('Boil the rice', 12, 'Rinse 100 g rice in a sieve. Pot with 200 ml water and a pinch of salt. When it boils: lid on, lowest heat, 12 min. Then 5 min off the heat, lid still on. Brown rice needs more water and 25–30 min.'),
      t('Boil the eggs 10 min', 10, 'Lower them into boiling water with a spoon. Then 5 min in cold water. Keep them in the shell until you eat them.'),
    ] },
    { id: 'p', title: 'Pack', pack: true, steps: [
      t('Mon lunch: half the breast, 70% rice', 0, 'Slice the chicken. The rice is about 200 g cooked.'),
      t('Mon dinner: 40% chilli, rest of rice', 0, 'Put the empty box on a scale. About 400 g chilli, or 2 parts of 5.'),
      t('Tue lunch: 60% chilli', 0, 'The rest, about 600 g. The wrap and salad come in on the day.'),
      t('Tue dinner: thighs, potatoes, carrots', 0, 'All in one box that can go in the oven or microwave.'),
      t('Wed lunch: rest of the breast', 0, 'Leave it whole, it stays juicier. Slice it on Wednesday.'),
      t('In the fridge within 1–2 h', 0, 'Rice first: spread it on a plate so it cools fast. Close the lids once the food has stopped steaming. Fridge at 5 °C or colder.'),
    ] },
  ] },
  wed: { name: 'Wednesday', day: 2, time: '1.5 h', tasks: [
    { id: 'a', title: 'Wedges', need: ['125 g potatoes'], steps: [
      t('Oven 200 °C, cut wedges', 0, 'Fan oven: 180 °C. Wash the potatoes and keep the skin. Cut each one lengthwise into 6–8 wedges. Mix with 1 tsp of the oil for dinner, salt and paprika.'),
      t('Bake 35–40 min', 35, 'On baking paper with space between them. Turn after 20 min. Done when the edges are brown.'),
    ] },
    { id: 'b', title: 'Burgers', need: ['350 g turkey mince', '200 g beef mince', 'Salt, pepper'], steps: [
      t('Shape: 150 g turkey (Wed), 200 g turkey (Thu), 200 g beef (Sat)', 0, 'Weigh them. Mix salt and pepper in quickly, kneading makes them tough. Shape 2 cm thick with a small dent in the middle. Wash your hands between turkey and beef.'),
      t('Fry 5–7 min', 5, 'Non-stick pan, medium heat, 1 tsp of the oil for dinner. Do not press or move them.'),
      t('Turn, fry 5–7 min', 5, 'Turn once. If they get dark too fast, lower the heat and put a lid on.'),
      t('Check 75 °C inside', 0, 'Push the thermometer in from the side to the middle, in every burger. Rest 3 min.'),
    ] },
    { id: 'c', title: 'Curry', need: ['350 g chicken', '1 onion', 'Curry powder', '2 tsp oil', '200 ml light coconut milk'], steps: [
      t('Fry onion, chicken, curry powder', 0, 'Cut the chicken into 2–3 cm cubes. Pot, 2 tsp oil, medium heat: chopped onion 4 min, chicken 5 min until white outside, then 1 tbsp curry powder and ½ tsp salt for 1 min.'),
      t('Add coconut milk, simmer 15 min', 15, 'Low heat, no lid, so it thickens. Stir now and then. Done when the chicken is 75 °C inside.'),
    ] },
    { id: 'd', title: 'Soup', need: ['60 g red lentils', '200 g chicken', '1 carrot', '1 onion', '500 ml stock'], steps: [
      t('Cut everything small', 0, 'Carrot, onion and chicken in 1 cm pieces. Vegetables first, chicken last, on the same board. Rinse the lentils in a sieve.'),
      t('Simmer all 20 min', 20, 'Everything in one pot with the stock. Bring to the boil, then low heat, lid half on. Done when the lentils fall apart. Too thick? Add water.'),
    ] },
    { id: 'e', title: 'Paprika chicken', need: ['250 g chicken', 'Paprika', '2 tsp oil'], steps: [
      t('Cut strips, season', 0, 'Strips 1–2 cm wide. 2 tsp paprika, ½ tsp salt, pepper.'),
      t('Fry 8–10 min', 8, 'Pan, 2 tsp oil, medium-high heat, one layer. Stir every 2 min. Done when 75 °C inside.'),
      t('Split: 150 g kebab, 100 g wrap', 0, 'Those are raw weights. Cooked: 60% in the kebab box, 40% in the wrap box.'),
    ] },
    { id: 'f', title: 'Rice for Thursday', need: ['70 g rice'], steps: [
      t('Boil the rice', 12, 'Rinse 70 g rice in a sieve. Pot with 140 ml water and a pinch of salt. When it boils: lid on, lowest heat, 12 min. Then 5 min off the heat, lid still on. Brown rice needs more water and 25–30 min.'),
    ] },
    { id: 'p', title: 'Fridge', pack: true, steps: [
      t('Burgers for Wed and Thu', 0, 'The 150 g one is tonight, the 200 g one is Thursday lunch.'),
      t('Soup', 0, 'For Friday lunch. Let it stop steaming, then close the lid.'),
      t('Kebab chicken, 150 g', 0, 'For Friday dinner.'),
      t('Thursday rice', 0, 'Spread it on a plate so it cools fast. In the fridge within 1 h, eat it on Thursday.'),
    ] },
    { id: 'q', title: 'Freezer', pack: true, steps: [
      t('Curry: small box Sat, big box Sun', 0, 'Small box about 40%, big box about 60%. Write the day on the lid. Freeze once cool.'),
      t('Beef burger', 0, 'Wrap it or use a small bag. For Saturday.'),
      t('Wrap chicken, 100 g', 0, 'For Sunday.'),
      t('Raw pork', 0, 'Freeze it today, in its pack or a bag. For Sunday.'),
    ] },
  ] },
  thu: { name: 'Beef stir-fry', day: 3, time: '10 min', fresh: true, tasks: [
    { id: 'a', title: 'Stir-fry', need: ['150 g beef strips', '1 broccoli', '30 g noodles', '2 tsp oil', 'Soy sauce, garlic'], steps: [
      t('Boil the noodles', 0, 'As long as the pack says, usually 3–5 min. Rinse with cold water so they do not stick. Meanwhile cut the broccoli into small florets and slice 1 clove of garlic.'),
      t('Fry beef 2–3 min, take out', 0, 'Pat the beef dry. Very hot pan, 1 tsp oil, one layer. Brown outside, then onto a clean plate.'),
      t('Fry broccoli, garlic 4–5 min', 4, '1 tsp oil and 2 tbsp water, high heat. Garlic only in the last minute, it burns fast.'),
      t('Mix all, add soy sauce', 0, 'Beef and noodles back in, 2 tsp soy sauce, 1 min on high heat. No salt needed.'),
    ] },
  ] },
  sat: { name: 'Potatoes, rice', day: 5, time: '40 min', fresh: true, tasks: [
    { id: 'a', title: 'Potatoes', need: ['250 g potatoes'], steps: [
      t('Oven 200 °C, cut', 0, 'Fan oven: 180 °C. Cut into 2–3 cm pieces, skin on. Mix with 1 tsp of the oil for lunch, salt and pepper.'),
      t('Roast 35–40 min', 35, 'One layer on baking paper. Turn after 20 min. Done when golden and soft inside.'),
    ] },
    { id: 'b', title: 'Rice', need: ['100 g rice'], steps: [
      t('Boil the rice', 12, 'Rinse 100 g rice in a sieve. Pot with 200 ml water and a pinch of salt. When it boils: lid on, lowest heat, 12 min. Then 5 min off the heat, lid still on. Brown rice needs more water and 25–30 min.'),
      t('30 g tonight, 70 g in the fridge for Sun', 0, 'Those are dry weights. Cooked: one third tonight, two thirds for Sunday. In the fridge within 1 h.'),
    ] },
  ] },
  sunfresh: { name: 'Pork, potatoes', day: 6, time: '40 min', fresh: true, tasks: [
    { id: 'a', title: 'Oven 200 °C', need: ['150 g pork tenderloin', '125 g potatoes', 'Sauerkraut', '2 tsp oil'], steps: [
      t('Potatoes in, 35–40 min', 35, 'Wait until the oven is hot (fan 180 °C). 2–3 cm pieces, 1 tsp oil, salt. Spread out on a tray.'),
      t('After 15 min: pork in, 20–25 min', 20, 'It must be fully thawed. Pat dry, rub with 1 tsp oil, salt and pepper. Same tray, next to the potatoes.'),
      t('Check 75 °C, rest 5 min', 5, 'Measure the thickest part. Rest it under foil, then slice.'),
      t('Serve with sauerkraut', 0, 'About 150 g. Cold, or warmed 3 min in a pot.'),
    ] },
  ] },
};

// The big sessions in the order to start things: [minute, task + step]
export const TIMES = {
  sun: [[0, 'a0'], [2, 'a1'], [6, 'b0'], [10, 'a2'], [12, 'c0'], [25, 'c1'], [26, 'c2'], [27, 'b1'], [29, 'd0'], [31, 'd1'], [51, 'b2'], [53, 'p0'], [54, 'p1'], [55, 'p2'], [56, 'p3'], [57, 'p4'], [58, 'p5']],
  wed: [[0, 'a0'], [5, 'a1'], [6, 'd0'], [16, 'd1'], [18, 'c0'], [30, 'c1'], [31, 'b0'], [38, 'f0'], [42, 'b1'], [47, 'b2'], [53, 'b3'], [54, 'e0'], [58, 'e1'], [68, 'e2'], [70, 'p0'], [71, 'p1'], [72, 'p2'], [73, 'p3'], [76, 'q0'], [77, 'q1'], [78, 'q2'], [79, 'q3']],
};

/** For which meal of the next day each of these is: [slot, food that has to be at home]. */
export const THAW_FOR = { 4: [[2, 'c_bburger'], [4, 'c_curry']], 5: [[2, 'c_curry'], [3, 'c_paprika'], [4, 'porkten']] };
// "Move to fridge night before": weekday index of the evening -> what to move
export const THAW = {
  4: ['Beef burger', 'Smaller curry box'],
  5: ['Bigger curry box', 'Wrap chicken', 'Raw pork'],
};

export const SAFETY = [['thermo', '75 °C inside', 'chicken, burgers, pork'], ['snow', 'Chill in 1–2 h', 'all cooked food'], ['bowl', 'Rice: next day', 'no later'], ['loop', 'Reheat once', 'steaming hot']];
