export const metadata = {
  id: 'true-size',
  title: 'The true size of countries',
  description: 'Drag Greenland to the equator and watch it shrink. A hands-on look at how Mercator inflates area, and why an equal-area map keeps sizes honest.',
  iconName: 'Scaling',
  minutes: 12,
};

export const lesson = {
  objectives: [
    'Show how Mercator\u2019s area distortion grows with latitude',
    'Estimate the area inflation at a latitude from the scale factor 1 / cos φ',
    'Explain why area comparisons need an equal-area projection',
  ],
  intro: [
    'Mercator is conformal: every small circle stays a circle. To keep shapes right while stretching the parallels apart, it has to stretch north–south by the same amount it stretches east–west, by **1 / cos φ** at latitude φ. Areas therefore grow by the square of that: about 1.3 times at 30°, 2 times at 45°, 4 times at 60° and 33 times at 80°.',
    'That is why Greenland, at about 2.2 million km², looks as large as Africa, which is about 30 million km². The way to see it is to move a country without changing its size. On the globe a move is a rotation, so here each copy is rotated across the sphere and then projected again. Its shape bends and its apparent size changes, but its true area never does.',
    'Web maps use a version of Mercator (Web Mercator) because it keeps shapes and directions right when you zoom into a street. That is a good choice for navigation and a poor one for comparing sizes. Whenever a map compares how much of something there is, use an equal-area projection.',
  ],
  tryThis: [
    'Pick Greenland and drag it to the equator over Africa. By how much does it shrink?',
    'Drag Pakistan north to 60° N. How many times larger does it look?',
    'Switch to Equal Earth and drag the same countries. What happens to their apparent size?',
    'Check the rule of thumb: at 60° N, 1 / cos² 60° = 4. Does the lab agree?',
  ],
  keyTerms: [
    { term: 'Area inflation', def: 'How many times larger a feature appears than it would at the equator on the same map. On Mercator it is 1 / cos² φ.' },
    { term: 'Web Mercator', def: 'The spherical version of Mercator used by most web maps (EPSG:3857). It is conformal but badly distorts area away from the equator.' },
    { term: 'Equal-area projection', def: 'One on which every feature keeps its true relative area, at the cost of shape.' },
  ],
  check: {
    question: 'On a Mercator map, about how much larger does a country at 60° N look than an identical one on the equator?',
    options: ['1.5 times', '2 times', '4 times', '8 times'],
    answer: 2,
    explain: 'The scale factor at 60° is 1 / cos 60° = 2 in both directions, so area grows by 2 × 2 = 4.',
  },
  buildsOn: ['projection-distortion'],
};
