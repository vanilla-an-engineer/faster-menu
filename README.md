# Faster Menu

A small personal web app for shopping lists, a weekly menu, batch cooking and a gym plan. It runs from the iPhone Home Screen, works offline and keeps all data on the phone.

- Try it locally: `node serve.js`, then open http://localhost:4173
- Tests: `node --test`
- After changing a file, raise the version `V` in `sw.js` so phones pick up the update.

`js/stock.js` holds the home stock: ticking an item on a list adds food, finishing a cooking task swaps raw food for boxes, and ticking a meal takes food off. The lists are then the plan's needs minus what is at home.

`js/meals.js` decides what you eat on a day (plan, edits, swaps, extra food). `js/nutrition.js` estimates calories and protein from standard food tables, and `js/data-swaps.js` holds the meals you can swap in.

Food photos come from [TheMealDB](https://www.themealdb.com) and [TheCocktailDB](https://www.thecocktaildb.com). Rice cakes and edamame are public domain photos from Wikimedia Commons. The protein and creatine tubs were drawn for this app. `js/pics.js` decides which picture belongs to which food.

Gym programs follow [weighttraining.guide](https://weighttraining.guide/training-programs/). The drawings and notes were made for this app.
