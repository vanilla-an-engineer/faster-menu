// Offline support. Raise the version whenever a file changes, here and in js/update.js, so phones pick up the update.
const V = 'faster-menu-18';
// Food pictures sit in their own cache, so a new app version does not download them again. Raise P only when a picture file changes.
const P = 'faster-menu-pics-1';
// The 3D figure of the gym part, also apart. Raise M when a file in model/ changes.
const M = 'faster-menu-model-2', MODEL = ['model/body.bin', 'model/shape.png', 'model/muscle.png'];
const NAMES = 'banana bananashake beans beef beefchilli beefmince berries berryshake breast broccoli burger cantomato carrot cherries cherryshake chickenpotatoes chickenrice chickenwrap chilli chilliwrap cocoa cocoashake coconut cottage cottagetomato creatine cucumber cumin curry currydish edamame egg eggcucumber eggricecake eggwrap garlic ham kebab lentils mango mangoshake noodles oats oatsberries oil omelette onion orange orangeshake pancakes paprika pasta pastadish patties pear pearshake pepper peppers pickles pita porkapple porkten potato protein rice ricebowl ricecake roastpotatoes rye salad salt sauerkraut scrambled skyr skyrberries soup soymilk soysauce stirfry stock thigh tomato tomatoeggs turkey turkeycarrot turkeymince turkeyrye wedges wrap yoghurt'.split(' ');
const PICS = NAMES.flatMap((n) => [`pics/s/${n}.webp`, `pics/l/${n}.webp`]);
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'logo.svg', 'js/app.js', 'js/lang.js', 'js/words.js', 'js/ui.js', 'js/store.js', 'js/logic.js', 'js/pics.js', 'js/stock.js', 'js/meals.js', 'js/nutrition.js', 'js/data-swaps.js', 'js/figures.js', 'js/moves.js', 'js/moment.js', 'js/fits.js', 'js/body.js', 'js/rig.js', 'js/gear.js', 'js/studio.js', 'js/data-food.js', 'js/data-gym.js', 'js/views-food.js', 'js/views-today.js', 'js/sleep.js', 'js/views-sleep.js', 'js/sync.js', 'js/views-sync.js', 'js/views-gym.js', 'js/workout.js', 'js/training.js', 'js/update.js', 'js/views-more.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
async function addModel() { const c = await caches.open(M); if ((await c.keys()).length < MODEL.length) await c.addAll(MODEL.map((f) => new Request(f, { cache: 'reload' }))); }
async function addPics() {
  const c = await caches.open(P), have = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
  await c.addAll(PICS.filter((f) => !have.has(new URL(f, self.registration.scope).pathname)));
}
self.addEventListener('install', (e) => e.waitUntil(Promise.all([caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))), addPics(), addModel()]).then(() => caches.keys()).then((k) => { if (k.some((x) => /^faster-menu-(\d|1[0-5])$/.test(x))) return self.skipWaiting(); }))); // versions up to 15 cannot ask for the switch themselves
self.addEventListener('message', (e) => { if (e.data === 'now') self.skipWaiting(); }); // a new version waits until js/update.js says so
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('faster-menu-') && x !== V && x !== P && x !== M).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(e.request.url.includes('/pics/') ? P : e.request.url.includes('/model/') ? M : V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
