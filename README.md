# Faster Menu

A small personal web app for shopping lists, a weekly menu, batch cooking and a gym plan. It runs from the iPhone Home Screen, works offline and keeps all data on the phone.

- Try it locally: `node serve.js`, then open http://localhost:4173
- Tests: `node --test`
- After changing a file, raise the version in `sw.js` (`V`) and `js/update.js` (`VERSION`) so phones pick up the update. The app then switches by itself when it is opened, or shows an Update button if you are busy in it.

`js/stock.js` holds the home stock: ticking an item on a list adds food, finishing a cooking task swaps raw food for boxes, and ticking a meal takes food off. The lists are then the plan's needs minus what is at home.

The app speaks English, German and Russian; the flag in the header switches. Everything is written, saved and worked out in English, and `tr()` from `js/lang.js` translates it when it is shown. `js/words.js` holds both translations of every text; `lang.test.js` names what is missing after you add one.

There are four tabs: Today, Food (menu, shop, cook, at home), Gym and Me (weight, sleep, week, settings). The plus between them notes anything from every page (`actions.add`). Each main page has one big card with the one thing to do (`bigCard()` in `js/ui.js`); everything you rarely need sits behind the ⋯ at the top right, by name (`menus`).

The title and controls of a page stay in place and only the list below them scrolls (`pinned()` in `js/app.js`). A page that fits on the screen does not scroll at all (`fit()` there); if it is a little too long, the picture of the big card gets lower first. In a sheet the close button and the big picture stay in place too. The Today page (`js/views-today.js`) picks what comes now by the time of day (`rankOf()`) and shows it as the card. Its last line names what comes after that (`nextLine()`). Under it the whole day is one picture (`dayRings()`): three rings in each other for meals, things to do and body (`groupsOf()`), with a few words on each. A tap on a ring shows its tiles (`tile()`), nothing else is open by itself. The week button at the top shows the week, each day as a ring that fills up with every thing done (`score()`). Tapping something to do on a day to come opens a sheet from which it can be moved (`actions.chore`). Shopping and cooking disappear once finished, also when done ahead, and count for the day you did them (`plan()`). A new daily number is one more entry in its `TRACK` list. Days to come only show the plan: nothing on them can be ticked (`isAhead()` in `js/meals.js`). A day ends at 4 in the morning (`dayOf()` in `js/logic.js`), and `gymOpen()` there decides when a workout is still to do.

Shopping, cooking, workouts and sport can stand on another day once: `state.moved` in `js/shift.js` maps the day of the plan to the real day, and everything else keeps the day of the plan as its key. `js/adjust.js` finds meals that fit, from food at home: for the rest of a day that went differently (`fitDay()`) and for meals whose food comes later than planned (`gaps()`). `js/views-review.js` is the weekly review with one suggestion, from Sunday 18:00 until it was opened, Monday at the latest.

Everyday numbers are chosen on a wheel, so no keyboard is needed (`js/wheel.js`). The number sits in a hidden field that sends `input` while the wheel turns and `change` once it stands still, so `data-l`, `data-c` and forms work as with a typed field.

`js/sleep.js` holds the sleep rules (hours, usual times, the first guess of the form) and `js/views-sleep.js` the form, the evening line "Going to bed" and the page with the last two weeks. A night belongs to the morning it ends on.

A web app cannot read Apple Health, so an iPhone shortcut copies the data and the app reads it from the clipboard (`js/sync.js`, `js/views-sync.js`; the setup steps are in Settings, Fill in from iPhone). Two automations write the time to `faster-menu.txt` whenever the charger is plugged in or out or the alarm rings. `quiet()` in `js/sleep.js` takes these times, the times this app was used and the "Going to bed" tap, and picks the longest quiet stretch of the night. What you typed is never overwritten by a lower number of steps or another weight.

The food database is `js/data-db.js` (foods with their section, unit, pack and nutrition; the foods of the plan stand in `js/stock.js`) and `js/data-dishes.js` (dishes with ingredients and steps, and food from outside with estimated numbers). Fish and mushrooms are left out on purpose. `js/search.js` finds foods and dishes while you type, in all three languages and with small typing mistakes, and `js/picker.js` is the sheet for it that every "add" button opens. Typing in food or exercises the app does not know is an advanced setting, off by default (`state.own`). To add a food: one line in `DB`, a picture in `pics/s` (168 px) and `pics/l` (640 px), its name in `js/words.js` and in `NAMES` in `sw.js`; `db.test.js` checks the rest.

`js/meals.js` decides what you eat on a day (plan, edits, swaps, extra food). `js/nutrition.js` estimates calories and protein from standard food tables, and `js/data-swaps.js` holds the meals you can swap in.

Food photos come from [TheMealDB](https://www.themealdb.com) and [TheCocktailDB](https://www.thecocktaildb.com). The rest are public domain (CC0) photos from [Wikimedia Commons](https://commons.wikimedia.org), and the sport and health products were drawn for this app. `js/pics.js` decides which picture belongs to which food. All small pictures and the large ones of the plan are kept offline from the start, the other large ones once they were opened. After changing a picture raise `P` in `sw.js`.

Gym programs follow [weighttraining.guide](https://weighttraining.guide/training-programs/). The notes and movements were made for this app.

The exercise figure in `model/` is adapted from [MakeHuman](https://static.makehumancommunity.org/) (body and joints, CC0) and BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) (muscle shapes, fitted to the body and raised). `js/moves.js` says where hands, feet and hips are in every exercise, `js/body.js` finds the joints, `js/rig.js` bends the body, `js/gear.js` builds the equipment and `js/studio.js` draws it all with WebGL 2. After changing `js/moves.js` run `node fits.mjs`; after changing a file in `model/` raise `M` in `sw.js`.
