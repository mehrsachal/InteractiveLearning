export const metadata = {
  id: 'rasterization',
  title: 'From vector to raster',
  description: 'Burn a village common, a small pond, a 6 m road and nine wells into grids from 20 m to 250 m, with the cell-centre, all-touched, majority and percent-cover rules, and see what each cell size keeps and loses.',
  iconName: 'Grid3x3',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Describe how polygons, lines and points are converted to cells',
    'Compare the cell-centre, all-touched and majority rules',
    'Explain why small features vanish and thin features grow wider in a raster',
    'Choose a cell size that suits the smallest feature that matters',
  ],
  intro: [
    'A raster is a grid of equal square **cells** (pixels), and each cell holds exactly one value. To turn vector features into a raster, a process called **rasterization** or burning, the software decides cell by cell whether the feature is "in" it. The rule it uses changes the result.',
    'With the **cell-centre** rule, a cell takes the polygon\u2019s value only if the cell\u2019s centre falls inside the polygon. The **all-touched** rule burns every cell the feature touches at all, so polygons grow. The **majority** rule needs more than half the cell to be covered. A fourth option keeps the **percent cover** of each cell, which is more honest about mixed cells but is no longer a simple class map.',
    'Cell size sets the smallest thing a raster can show. A feature much smaller than a cell can disappear completely, or appear as one whole cell much larger than itself. Lines suffer most: a road 6 m wide becomes a strip one cell wide, so on a 100 m grid it suddenly covers 100 m of ground. Boundaries also turn into **staircases**, which is why raster areas and perimeters are only estimates.',
    'A common rule of thumb is that a cell should be no larger than half the size of the smallest feature you need to keep. Halving the cell size, though, makes four times as many cells to store and process.',
  ],
  tryThis: [
    'With the village common and pond, step from 20 m to 250 m cells using the cell-centre rule. At what cell size does the pond vanish?',
    'Switch to all-touched at 100 m. How much larger is the common\u2019s area than the true area? Why does the error shrink as the cells get smaller?',
    'Rasterize the road at 100 m. What width of ground does the raster road now represent?',
    'Rasterize the wells at 250 m. How many wells end up sharing a cell, and what single value would that cell store?',
  ],
  keyTerms: [
    { term: 'Cell (pixel)', def: 'One square of a raster grid. It holds a single value for its whole area.' },
    { term: 'Cell size (resolution)', def: 'The ground width of one cell, such as 30 m. Smaller cells mean finer detail and more cells.' },
    { term: 'Rasterization', def: 'Converting vector features into cell values.' },
    { term: 'Cell-centre rule', def: 'A cell takes a polygon\u2019s value when the centre of the cell lies inside the polygon.' },
    { term: 'All touched', def: 'Every cell the feature touches is given its value, so features grow.' },
    { term: 'Mixed cell', def: 'A cell that covers more than one feature or class on the ground.' },
    { term: 'Staircase effect', def: 'The jagged, stepped outline a smooth boundary takes on in a raster.' },
  ],
  check: {
    question: 'You rasterize a 30 m wide stream onto a 90 m grid. What happens to it?',
    options: [
      'It disappears, because it is narrower than a cell',
      'It becomes a band one or more cells wide, representing at least 90 m of ground',
      'It keeps its true width of 30 m',
      'Its cells store the value 30',
    ],
    answer: 1,
    explain: 'Each cell has one value for its whole area. Every cell the stream is burned into becomes "stream", so the raster version is at least one 90 m cell wide. Whether a narrow polygon vanishes or grows depends on the rule, but it can never keep its true width.',
  },
  buildsOn: ['vector-vs-raster', 'geometry-primitives', 'map-scale'],
};
