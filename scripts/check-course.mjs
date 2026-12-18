// Checks that the syllabus, the lesson files and the teaching notes agree.
// Run with `npm run check`. Exits with code 1 if anything is wrong, so CI
// stops a broken course from being published.
import { readFileSync, existsSync, globSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { renderSyllabus } from './lib/syllabus-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const load = (p) => import(pathToFileURL(path.join(root, p)).href);
const { modules, moduleColors } = await load('src/course/syllabus.js');
const { labNotes, legacyRoutes } = await load('src/course/labNotes.js');

// Icon names bundled in src/course/icons.js (read as text: it imports React components).
const iconSrc = readFileSync(path.join(root, 'src/course/icons.js'), 'utf8');
const iconBlock = iconSrc.match(/export const icons = \{([\s\S]*?)\};/);
const icons = new Set(iconBlock ? iconBlock[1].split(/[\s,]+/).filter(Boolean) : []);
if (!icons.size) err('Could not read the icon list in src/course/icons.js');

// ---------- Lesson files ----------
const lessons = new Map(); // id -> { kind, file, data }
for (const file of globSync('src/lessons/**/*.meta.js', { cwd: root }).sort()) {
  const mod = await load(file);
  const meta = mod.metadata;
  const where = file;
  if (!meta || !meta.id) {
    err(`${where}: no exported metadata.id`);
    continue;
  }
  const expected = path.basename(file, '.meta.js');
  if (meta.id !== expected) err(`${where}: metadata.id "${meta.id}" should match the file name "${expected}"`);
  if (lessons.has(meta.id)) err(`${where}: id "${meta.id}" is already used by ${lessons.get(meta.id).file}`);
  const lab = file.replace(/\.meta\.js$/, '.jsx');
  if (!existsSync(path.join(root, lab))) err(`${where}: missing the lab component ${lab}`);
  for (const f of ['title', 'description', 'iconName']) if (typeof meta[f] !== 'string' || !meta[f].trim()) err(`${where}: metadata.${f} is missing`);
  if (!Number.isFinite(meta.minutes)) err(`${where}: metadata.minutes should be a number`);
  lessons.set(meta.id, { kind: 'lesson', file: where, meta, lesson: mod.lesson });
}
for (const [id, note] of Object.entries(labNotes)) {
  const file = `src/visualizations/${note.file}`;
  if (lessons.has(id)) err(`labNotes "${id}" clashes with ${lessons.get(id).file}`);
  if (!existsSync(path.join(root, file))) err(`labNotes "${id}": ${file} does not exist`);
  for (const f of ['title', 'description']) if (typeof note[f] !== 'string' || !note[f].trim()) err(`labNotes "${id}": ${f} is missing`);
  lessons.set(id, { kind: 'lab', file: `labNotes.js (${note.file})`, meta: note, lesson: note });
}

const notedFiles = new Set(Object.values(labNotes).map((n) => n.file));
const unused = globSync('src/visualizations/*.jsx', { cwd: root }).map((f) => path.basename(f)).filter((f) => !notedFiles.has(f));

// ---------- Teaching text ----------
for (const [id, { file, meta, lesson }] of lessons) {
  if (meta.iconName && !icons.has(meta.iconName)) err(`${file}: icon "${meta.iconName}" is not in src/course/icons.js`);
  if (!lesson) {
    err(`${file}: no exported lesson (objectives, intro, tryThis, keyTerms, check)`);
    continue;
  }
  for (const f of ['objectives', 'intro', 'tryThis']) {
    if (!Array.isArray(lesson[f]) || !lesson[f].length) err(`${file}: lesson.${f} should be a non-empty list`);
  }
  if (!Array.isArray(lesson.keyTerms) || !lesson.keyTerms.length) err(`${file}: lesson.keyTerms should be a non-empty list`);
  else for (const t of lesson.keyTerms) if (!t.term || !t.def) err(`${file}: a key term needs both term and def`);
  const c = lesson.check;
  if (!c) warn(`${file}: no check question`);
  else {
    if (!c.question && lessons.get(id).kind === 'lesson') err(`${file}: check.question is missing`);
    if (!Array.isArray(c.options) || c.options.length < 2) err(`${file}: check.options needs at least two answers`);
    else if (!Number.isInteger(c.answer) || c.answer < 0 || c.answer >= c.options.length) err(`${file}: check.answer must index one of the ${c.options.length} options`);
    if (!c.explain) err(`${file}: check.explain is missing`);
  }
}

// ---------- Syllabus ----------
const order = new Map(); // id -> position in the course
const moduleIds = new Set();
for (const m of modules) {
  if (moduleIds.has(m.id)) err(`Module id "${m.id}" is used twice`);
  moduleIds.add(m.id);
  if (!moduleColors[m.color]) err(`Module "${m.id}": colour "${m.color}" is not defined in moduleColors`);
  if (!m.lessons?.length) err(`Module "${m.id}" has no lessons`);
  for (const id of m.lessons || []) {
    if (order.has(id)) err(`Lesson "${id}" is listed twice in the syllabus`);
    if (!lessons.has(id)) err(`Module "${m.id}" lists "${id}", but no lesson file or labNotes entry has that id`);
    order.set(id, order.size);
  }
}
const numbers = modules.map((m) => m.number);
numbers.forEach((n, k) => {
  if (n !== k + 1) err(`Module "${modules[k].id}" is number ${n}, expected ${k + 1}`);
});
for (const [id, { file }] of lessons) if (!order.has(id)) err(`${file}: "${id}" is not listed in any module of src/course/syllabus.js`);

// Continuity: a lesson may only build on lessons that come earlier.
for (const [id, { file, lesson }] of lessons) {
  for (const dep of lesson?.buildsOn || []) {
    if (!lessons.has(dep)) err(`${file}: buildsOn "${dep}" is not a lesson`);
    else if (order.has(id) && order.has(dep) && order.get(dep) >= order.get(id)) err(`${file}: builds on "${dep}", which comes later in the course`);
  }
}
for (const [from, to] of Object.entries(legacyRoutes || {})) if (!lessons.has(to)) err(`legacyRoutes "${from}" points to "${to}", which is not a lesson`);

// ---------- SYLLABUS.md ----------
if (!errors.length) {
  const doc = path.join(root, 'SYLLABUS.md');
  const fresh = await renderSyllabus(root);
  if (!existsSync(doc) || readFileSync(doc, 'utf8') !== fresh) err('SYLLABUS.md is out of date: run `npm run syllabus` and commit the result');
}

// ---------- Report ----------
const count = { lesson: 0, lab: 0 };
for (const { kind } of lessons.values()) count[kind]++;
console.log(`${modules.length} modules, ${order.size} lessons in the syllabus (${count.lesson} course lessons, ${count.lab} original labs).`);
if (unused.length) console.log(`Not in the course (kept in src/visualizations): ${unused.sort().join(', ')}`);
for (const w of warnings) console.log(`warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.log(`error: ${e}`);
  console.log(`\n${errors.length} problem${errors.length > 1 ? 's' : ''} found.`);
  process.exit(1);
}
console.log('Syllabus, lessons and teaching notes all agree.');
