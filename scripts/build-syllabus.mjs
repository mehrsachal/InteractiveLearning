// Writes SYLLABUS.md from the course data. Run with `npm run syllabus`
// whenever you add, move or rename a lesson; `npm run check` fails until you do.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSyllabus } from './lib/syllabus-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
writeFileSync(path.join(root, 'SYLLABUS.md'), await renderSyllabus(root));
console.log('Wrote SYLLABUS.md');
