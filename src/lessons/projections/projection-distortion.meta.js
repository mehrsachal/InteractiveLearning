export const metadata = {
  id: 'projection-distortion',
  title: 'What every projection distorts',
  description: 'Lay identical circles over the globe and watch six projections stretch them into ellipses: conformal, equal-area, equidistant and compromise maps side by side.',
  iconName: 'Shapes',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Name the four properties a projection can preserve: shape, area, distance and direction',
    'Read a Tissot indicatrix to see how a projection distorts scale, area and angles',
    'Explain why no flat map can preserve both shape and area',
    'Choose a projection property to suit a mapping task',
  ],
  intro: [
    'The previous lesson showed that scale is true only along standard lines. But scale is not the only thing that can go wrong. A projection can also change **areas**, **angles** (and so the shapes of small features), **distances** and **directions**. Each projection is a choice about which of these to keep and which to give up.',
    'In 1859 the French mathematician Nicolas Tissot found a neat way to see the trade-off. Draw a tiny circle on the globe and project it. On the map it becomes an ellipse, the **Tissot indicatrix**. If the ellipse is still a circle, angles are kept at that point. If its area matches the circles elsewhere, areas are kept. Its long and short axes, a and b, are the largest and smallest scale factors at that point.',
    'A **conformal** projection (Mercator) keeps every indicatrix a circle, but their sizes grow towards the poles, so areas swell. An **equal-area** projection (Equal Earth) keeps every indicatrix the same area, but flattens them into ellipses, so shapes shear. No projection can do both, because a sphere cannot be flattened without some stretching. **Equidistant** projections keep distances true from one point or along one set of lines, and **compromise** projections such as Natural Earth keep none exactly but keep all errors modest.',
    'The choice follows the task. Use conformal projections for navigation, large-scale topographic maps and anything where local angles matter. Use equal-area projections whenever you compare sizes or map densities, such as people per km² or forest cover. Use equidistant projections to show distances from one place, and compromise projections for general world maps.',
  ],
  tryThis: [
    'On Mercator, hover over the equator and then over 60° N. By how much has area grown? Has the circle stayed round?',
    'Switch to Equal Earth and hover over the same two points. What stays the same and what changes?',
    'On the azimuthal equidistant map, centred on the Sarwan Valley, hover at different places. Which scale, along the meridian or along the parallel, stays at 1?',
    'Turn on the 1,000 km circle and drag it towards the edge of the orthographic map. Why does it squash?',
  ],
  keyTerms: [
    { term: 'Tissot indicatrix', def: 'The ellipse that a small circle on the globe becomes on a map. Its axes show the largest and smallest scale at that point.' },
    { term: 'Conformal', def: 'Keeps local angles and shapes. The indicatrix is always a circle, though its size varies.' },
    { term: 'Equal-area', def: 'Keeps relative areas. Every indicatrix has the same area, though its shape varies. Also called equivalent.' },
    { term: 'Equidistant', def: 'Keeps true distances from one or two points, or along all meridians.' },
    { term: 'Azimuthal', def: 'Keeps true directions from the centre of the map.' },
    { term: 'Compromise projection', def: 'Keeps no property exactly but balances all of them, usually for world maps.' },
    { term: 'Angular distortion', def: 'The largest change, in degrees, that a projection makes to an angle at a point. Zero on a conformal map.' },
  ],
  check: {
    question: 'You need a world map of forest cover in km² per country. Which projection property matters most?',
    options: ['Conformal', 'Equal-area', 'Equidistant', 'Azimuthal'],
    answer: 1,
    explain: 'Readers will compare amounts of area across the map, so each country must be drawn with its true relative size. Mercator would make northern forests look several times too big.',
  },
  buildsOn: ['developable-surfaces'],
};
