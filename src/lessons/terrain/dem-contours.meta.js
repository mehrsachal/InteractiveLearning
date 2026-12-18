export const metadata = {
  id: 'dem-contours',
  title: 'DEMs, contours and profiles',
  description: 'Draw contour lines from the valley\u2019s elevation model at any interval, then cut a cross-section anywhere and see how contour spacing, slope and vertical exaggeration relate.',
  iconName: 'Mountain',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Describe a digital elevation model as a raster of heights',
    'Read slope and landform from the spacing and shape of contour lines',
    'Draw and interpret a cross-section profile, including total climb and descent',
    'Explain vertical exaggeration and why profiles use it',
  ],
  intro: [
    'A **digital elevation model** (DEM) is a raster in which each cell holds the height of the ground. The Sarwan Valley DEM has 100 m cells and runs from about 1,200 m on the valley floor to over 4,100 m on the highest peak. A DEM is a field, so it can be shown as colour, as shaded relief or as **contour lines**.',
    'A contour joins points of equal height. The **contour interval** is the height difference between neighbouring lines, and every fifth line is usually drawn thicker and labelled as an **index contour**. Contours never cross. Where they crowd together the ground is steep; where they spread apart it is gentle. Where a contour crosses a stream it bends into a V that points **upstream**, so the Vs show which way water flows even without arrows.',
    'Contours are computed from the DEM by interpolating between cell centres to find where each level is crossed, a method called **marching squares**. A smaller interval shows more detail but crowds the map; a larger one is cleaner but can hide a small hill or hollow completely.',
    'A **profile** is a vertical slice along a line. Because hills are much smaller than the distances between them, a profile drawn at true scale looks almost flat. Most profiles stretch the vertical axis, and the stretch factor is the **vertical exaggeration**. Always check it before judging how steep a profile looks.',
  ],
  tryThis: [
    'Set the interval to 50 m, then 500 m. What disappears at 500 m?',
    'Find a place where the contours are packed close together. Hover over cells there and on a gentle slope nearby and compare.',
    'Follow a side stream into the main valley. Which way do the Vs in the contours point?',
    'Pick From Kund to the hospital. How much climbing does the straight route involve, although Kund is higher than the hospital?',
    'Switch the profile to 1\u00d7 (true scale). Why do textbook profiles almost never use it?',
  ],
  keyTerms: [
    { term: 'Digital elevation model (DEM)', def: 'A raster of ground heights.' },
    { term: 'Contour line', def: 'A line joining points of equal elevation.' },
    { term: 'Contour interval', def: 'The difference in elevation between neighbouring contour lines.' },
    { term: 'Index contour', def: 'Every fifth (or so) contour, drawn thicker and labelled with its height.' },
    { term: 'Profile', def: 'A cross-section showing elevation along a line on the map.' },
    { term: 'Vertical exaggeration', def: 'How much the vertical scale of a profile is stretched compared with the horizontal scale.' },
  ],
  check: {
    question: 'On a map with a 20 m contour interval, the contours on slope X are 1 mm apart and on slope Y they are 5 mm apart. Which is true?',
    options: ['X is gentler than Y', 'X is steeper than Y', 'X is higher than Y', 'You cannot tell without a profile'],
    answer: 1,
    explain: 'Each gap between contours is the same 20 m climb. On X that climb happens over a fifth of the horizontal distance, so X is about five times as steep.',
  },
  buildsOn: ['vector-vs-raster', 'local-focal-zonal'],
};
