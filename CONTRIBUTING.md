# Adding to the course

The course is a set of modules, each a list of lessons in teaching order. A lesson is two files: its teaching text and its interactive lab. The order lives in one place, `src/course/syllabus.js`, and `npm run check` makes sure everything else agrees with it.

## Add a lesson

```bash
npm run new-lesson -- terrain curvature "Profile and plan curvature"
```

This creates two files and adds `curvature` to the end of the `terrain` module:

- `src/lessons/terrain/curvature.meta.js`: the title, description, icon, minutes and teaching text
- `src/lessons/terrain/curvature.jsx`: the lab, a React component

Run `npm run dev`, open the lesson, and fill both files in. If the lesson belongs earlier in its module, move its id in `src/course/syllabus.js`. Then run `npm run syllabus` so SYLLABUS.md lists it.

## The teaching text

`<id>.meta.js` exports two objects.

```js
export const metadata = {
  id: 'curvature',            // must match the file name
  title: 'Profile and plan curvature',
  description: 'One or two sentences on what the learner does.',
  iconName: 'Mountain',       // a name exported from src/course/icons.js
  minutes: 20,
};

export const lesson = {
  objectives: ['...'],        // what the learner can do afterwards
  intro: ['...'],             // short paragraphs; **bold**, *italic* and `code` work
  tryThis: ['...'],           // things to try in the lab, in order
  keyTerms: [{ term: '...', def: '...' }],   // these feed the glossary
  check: { question: '...', options: ['...', '...'], answer: 0, explain: '...' },
  buildsOn: ['slope-aspect'], // ids of earlier lessons this one relies on
};
```

A few habits keep the course consistent:

- Teach one idea per lesson, and say in the intro which earlier lesson it builds on.
- Use the Sarwan Valley (`src/course/valley`) where the idea suits it, so learners recognise the place.
- Make the check question about the idea, not about a detail of the lab.
- Check every number and formula against a textbook or the original paper before it goes in.

## The lab

The lab is the default export of `<id>.jsx`. Build it from the shared pieces so every lesson looks and behaves the same:

- Layout: `Lab` (main area plus an `aside` column), `Figure`, `Panel`
- Controls: `Slider`, `Toggle`, `Segmented`, `Select`, `Button`
- Read-outs: `Stat`, `StatGrid`, `RampLegend`, `CategoryLegend`, `MiniTable`, `Formula`
- Notes: `Callout` with tone `info`, `tip`, `warn` or `bad`

These are in `src/course/kit/ui.jsx`. The rest of `src/course/kit/` has geometry, raster, terrain, interpolation, geodesy and projection helpers, and `src/course/valley/ValleyMap.jsx` draws the valley with any colouring you give it.

Keep labs fast and deterministic: seed any randomness (`src/course/kit/rng.js`) so every learner sees the same valley.

## Before you open a pull request

```bash
npm run verify
```

This runs the course check, lint, the lab and page tests and the build. The same steps run on every pull request, and again before anything is published, so a lesson that fails here never reaches the live site.

What each check looks for:

- **`npm run check`**: every syllabus id has a lesson file and every lesson file is in the syllabus; ids match file names; required text is present; icons exist; the check answer points at a real option; `buildsOn` names earlier lessons only; SYLLABUS.md is up to date.
- **`npm run lint`**: code style and React rules for `src/course`, `src/lessons` and `scripts`.
- **`npm run test:labs`**: renders each lab in a test browser, then works its sliders, menus, tick boxes and buttons, and fails on any error. To test only some labs, pass part of their path: `npm run test:labs -- terrain`.
- **`npm run test:pages`**: renders every page of the site, the home page, each module page, the glossary and every lesson page, and fails if one crashes or comes out empty.
- **`npm run build`**: the production build.

## Publishing

Merging into `main` publishes the site. The deploy workflow runs the same checks first and only publishes if they pass, so the live site never shows a broken build.
