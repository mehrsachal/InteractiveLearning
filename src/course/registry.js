// Builds the lesson list from the syllabus plus the lesson files on disk.
//
// Course lessons live in src/lessons/<module>/ as a pair of files:
//   <id>.meta.js  exports `metadata` and `lesson` (the teaching text), and is
//                 loaded up front so menus and the glossary work instantly;
//   <id>.jsx      exports the interactive lab as its default, and is only
//                 downloaded when someone opens the lesson.
// The original labs in src/visualizations/ are described in labNotes.js and
// loaded the same lazy way.
import { lazy } from 'react';
import { modules } from './syllabus';
import { labNotes } from './labNotes';

const metaFiles = import.meta.glob('../lessons/**/*.meta.js', { eager: true });
const lessonLabs = import.meta.glob('../lessons/**/*.jsx');
const oldLabs = import.meta.glob('../visualizations/*.jsx');

const byId = {};

for (const [path, mod] of Object.entries(metaFiles)) {
  const id = mod.metadata?.id;
  if (!id) continue;
  const labPath = path.replace(/\.meta\.js$/, '.jsx');
  byId[id] = {
    id,
    isLab: false,
    title: mod.metadata.title,
    description: mod.metadata.description,
    iconName: mod.metadata.iconName || 'Layers',
    minutes: mod.metadata.minutes || 15,
    lesson: mod.lesson || null,
    Component: lessonLabs[labPath] ? lazy(lessonLabs[labPath]) : null,
  };
}

for (const [id, note] of Object.entries(labNotes)) {
  const loader = oldLabs[`../visualizations/${note.file}`];
  byId[id] = {
    id,
    isLab: true,
    title: note.title,
    description: note.description,
    iconName: note.iconName || 'Layers',
    minutes: note.minutes || 20,
    lesson: note,
    Component: loader ? lazy(loader) : null,
  };
}

export const lessons = [];
export const moduleList = modules.map((m) => {
  const items = m.lessons
    .map((id, k) => {
      const entry = byId[id];
      if (!entry) {
        if (import.meta.env.DEV) console.warn(`Syllabus lists "${id}" but no lesson file exports that id.`);
        return null;
      }
      const item = { ...entry, module: m, number: `${m.number}.${k + 1}`, index: lessons.length };
      lessons.push(item);
      return item;
    })
    .filter(Boolean);
  return { ...m, items };
});

lessons.forEach((l, i) => {
  l.prev = lessons[i - 1] || null;
  l.next = lessons[i + 1] || null;
});

export const lessonById = Object.fromEntries(lessons.map((l) => [l.id, l]));
export const moduleById = Object.fromEntries(moduleList.map((m) => [m.id, m]));

export const glossary = lessons
  .flatMap((l) => (l.lesson?.keyTerms || []).map((t) => ({ ...t, lessonId: l.id, lessonNumber: l.number, lessonTitle: l.title })))
  .sort((a, b) => a.term.localeCompare(b.term));
