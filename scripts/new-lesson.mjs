// Creates a new course lesson from a template and adds it to the syllabus.
// Usage: npm run new-lesson -- <module-id> <lesson-id> "Lesson title"
// Example: npm run new-lesson -- terrain curvature "Profile and plan curvature"
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [moduleId, id, title] = process.argv.slice(2);
const fail = (m) => {
  console.error(m);
  process.exit(1);
};
if (!moduleId || !id || !title) fail('Usage: npm run new-lesson -- <module-id> <lesson-id> "Lesson title"');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail(`Lesson ids use lower-case words joined by hyphens, such as "slope-aspect". Got "${id}".`);

const syllabusPath = path.join(root, 'src/course/syllabus.js');
const syllabus = readFileSync(syllabusPath, 'utf8');
const at = syllabus.indexOf(`id: '${moduleId}'`);
if (at < 0) fail(`No module with id "${moduleId}" in src/course/syllabus.js.`);
if (new RegExp(`'${id}'`).test(syllabus)) fail(`"${id}" is already in the syllabus.`);
const open = syllabus.indexOf('lessons: [', at);
const close = syllabus.indexOf(']', open);
if (open < 0 || close < 0) fail(`Could not find the lessons list of module "${moduleId}".`);

const dir = path.join(root, 'src/lessons', moduleId);
const metaFile = path.join(dir, `${id}.meta.js`);
const labFile = path.join(dir, `${id}.jsx`);
if (existsSync(metaFile) || existsSync(labFile)) fail(`${path.relative(root, metaFile)} or its lab already exists.`);
mkdirSync(dir, { recursive: true });

const component = id
  .split('-')
  .map((w) => w[0].toUpperCase() + w.slice(1))
  .join('');
const q = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

writeFileSync(
  metaFile,
  `export const metadata = {
  id: '${id}',
  title: '${q(title)}',
  description: 'One or two sentences on what the learner does in this lesson.',
  iconName: 'Layers',
  minutes: 15,
};

export const lesson = {
  objectives: ['What the learner can do after this lesson'],
  intro: ['The idea, in a short paragraph. Use **bold** for new terms.'],
  tryThis: ['A first thing to try in the lab'],
  keyTerms: [{ term: 'Term', def: 'A one-line definition.' }],
  check: {
    question: 'A question that tests the main idea?',
    options: ['Answer A', 'Answer B', 'Answer C'],
    answer: 0,
    explain: 'Why the right answer is right.',
  },
  buildsOn: [],
};
`,
);

writeFileSync(
  labFile,
  `import { useState } from 'react';
import { Lab, Figure, Panel, Slider, Stat, StatGrid, Callout } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { fmt } from '../../course/kit/geom';

export default function ${component}() {
  const [value, setValue] = useState(50);
  return (
    <Lab
      aside={
        <>
          <Panel title="Controls">
            <Slider label="A parameter" value={value} min={0} max={100} onChange={setValue} />
          </Panel>
          <StatGrid>
            <Stat label="A result" value={fmt(value, 0)} />
          </StatGrid>
        </>
      }
    >
      <Figure caption="What the map shows.">
        <ValleyMap base="relief" />
      </Figure>
      <Callout tone="info" title="What to notice">
        Explain the result the learner just produced.
      </Callout>
    </Lab>
  );
}
`,
);

const before = syllabus.slice(0, close).replace(/\s*$/, '');
const multiline = syllabus.slice(open, close).includes('\n');
const insert = multiline ? `\n      '${id}',\n    ` : `, '${id}'`;
const updated = `${before}${before.endsWith('[') ? `'${id}'` : multiline && !before.endsWith(',') ? `,${insert}` : insert}${syllabus.slice(close)}`;
writeFileSync(syllabusPath, updated);

console.log(`Created ${path.relative(root, metaFile)} and ${path.relative(root, labFile)}, and added "${id}" to the end of module "${moduleId}".`);
console.log('Move it within the module in src/course/syllabus.js if it belongs earlier, then run npm run dev.');
