export const metadata = {
  id: 'slope-aspect',
  title: 'Slope and aspect',
  description: 'Work out slope and aspect for one cell from its eight neighbours, see what happens when the cell size is forgotten, then map how steep the valley is and which way every slope faces.',
  iconName: 'Compass',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Compute slope and aspect from a 3 \u00d7 3 window of elevations using Horn\u2019s method',
    'Convert slope between degrees and percent',
    'Explain why the cell size (and z-factor) matters',
    'Read an aspect map and explain why aspect is a circular quantity',
  ],
  intro: [
    '**Slope** is how steep the ground is: the rate at which elevation changes in the direction it changes fastest. **Aspect** is the direction of that steepest descent, the compass direction a slope faces. Both are computed for each cell from its eight neighbours, so they are focal operations on the DEM.',
    'Most GIS software uses **Horn\u2019s method**. It estimates the rise towards the east from the difference between the right-hand and left-hand columns of the 3 \u00d7 3 window, and the rise towards the north from the top and bottom rows, giving the middle row and column double weight. Those two numbers are the Sobel kernels from the kernels lesson, divided by eight times the cell size. Combine them with Pythagoras and take the arctangent, and you have the slope.',
    'Slope can be written in **degrees** or as a **percent** (rise over run \u00d7 100). They are not proportional: 45\u00b0 is 100%, and a vertical cliff would be infinite percent. The calculation also needs the elevation and the cell size in the same units. If a DEM is stored in latitude and longitude, its cells are fractions of a degree wide while its heights are in metres, and every slope comes out absurdly steep unless a **z-factor** corrects it.',
    'Aspect is measured clockwise from north, from 0\u00b0 to 360\u00b0. It is a **circular** quantity: 359\u00b0 and 1\u00b0 both face north, so you cannot simply average aspects or colour them with a straight ramp. Flat cells have no aspect at all and are usually given the value \u22121.',
  ],
  tryThis: [
    'Click a cell on a steep slope and follow the arithmetic. Does the arrow point roughly towards the lowest of the eight neighbours?',
    'Turn on Forget the cell size. What happens to the slope, and why?',
    'On the slope map, how much of the valley is steeper than 35\u00b0? Switch to percent: what is 35\u00b0 as a percent?',
    'On the aspect map, which direction do most slopes face? Why might that be, given the shape of the valley?',
    'Compare the snow and forest columns for north-facing and south-facing slopes.',
  ],
  keyTerms: [
    { term: 'Slope', def: 'The steepness of the ground, in degrees from horizontal or as a percent (rise over run \u00d7 100).' },
    { term: 'Aspect', def: 'The compass direction a slope faces, measured clockwise from north.' },
    { term: 'Horn\u2019s method', def: 'A widely used way to estimate slope and aspect from a 3 \u00d7 3 window, weighting the nearer neighbours double.' },
    { term: 'z-factor', def: 'A multiplier that converts elevation units to the same units as the cell size before slope is computed.' },
    { term: 'Circular data', def: 'Values on a circle, such as directions, where the largest and smallest values are neighbours.' },
  ],
  check: {
    question: 'A slope rises 50 m over 100 m of horizontal distance. What is its slope?',
    options: ['50\u00b0 and 50%', 'About 27\u00b0 and 50%', '45\u00b0 and 100%', 'About 27\u00b0 and 27%'],
    answer: 1,
    explain: 'Percent slope is rise over run \u00d7 100 = 50%. In degrees it is atan(50 / 100) = atan(0.5), about 26.6\u00b0.',
  },
  buildsOn: ['dem-contours', 'kernel-filters'],
};
