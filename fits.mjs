// Writes js/fits.js, the picture area of every exercise. Run after changing js/moves.js: node fits.mjs
import { writeFileSync } from 'node:fs';
import { MOVES } from './js/moves.js';
import { bounds } from './js/scene.js';
writeFileSync(new URL('js/fits.js', import.meta.url), '// Made by fits.mjs, do not edit.\nexport const FITS = {\n' + Object.keys(MOVES).map((k) => `  '${k}': [${bounds(k).join(', ')}],\n`).join('') + '};\n');
