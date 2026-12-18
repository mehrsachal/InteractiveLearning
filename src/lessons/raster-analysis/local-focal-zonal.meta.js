export const metadata = {
  id: 'local-focal-zonal',
  title: 'Local, focal and zonal operations',
  description: 'Map algebra in three flavours. Turn the valley\u2019s DEM into a temperature map cell by cell, slide a window across it to measure ruggedness, and summarise slope and greenness inside land cover zones.',
  iconName: 'Grid3x3',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Explain what makes an operation local, focal or zonal',
    'Write a simple map algebra expression and work out one cell of its output by hand',
    'Describe how window size and edge handling change a focal result',
    'Read a zonal statistics table and its raster output',
  ],
  intro: [
    'Most raster analysis is arithmetic on grids, often called **map algebra**. The operations fall into a few families, and the family is decided by one question: which input cells does each output cell look at?',
    'A **local** operation looks only at the same cell in each input. Converting metres to feet, computing NDVI from two bands, or flagging cells that are steep AND forested are all local. Because every cell is independent, local operations are simple to reason about and fast to run on huge rasters.',
    'A **focal** (or neighbourhood) operation looks at a window of cells around each cell: a 3 \u00d7 3 square, a larger square, or a rough circle. The output is a statistic of that window, such as its mean, maximum or range. A focal mean smooths the surface, a focal range measures how rugged the ground is, and a focal majority tidies a classified map. Near the edge of the raster the window runs off the grid, and the tool must either use the cells it has or return **NoData**.',
    'A **zonal** operation looks at every cell that shares a zone in a second raster, wherever those cells are. Mean slope per land cover class or mean NDVI around each village are zonal statistics. The answer can come back as a table (one row per zone) or as a raster in which every cell of a zone carries that zone\u2019s value.',
  ],
  tryThis: [
    'In Local, pick the temperature map and hover over the snow at the top of the valley. Check the arithmetic shown on the right.',
    'Pick Steep forest. Find a forest cell that is not flagged and explain why.',
    'In Focal, compare the 3 \u00d7 3 and 15 \u00d7 15 means. What happens to the river valley and the ridges?',
    'Switch to Range. Where is the ground most rugged? Turn on NoData at the edge and look at the border.',
    'Try Majority on land cover with a 9 \u00d7 9 window. Which classes shrink or vanish?',
    'In Zonal, which land cover class has the steepest mean slope? Which village\u2019s area is greenest?',
  ],
  keyTerms: [
    { term: 'Map algebra', def: 'Raster analysis written as expressions on whole grids, such as ("nir" - "red") / ("nir" + "red").' },
    { term: 'Local operation', def: 'Each output cell depends only on the input cells at the same location.' },
    { term: 'Focal operation', def: 'Each output cell is a statistic of a window (neighbourhood) of input cells around it.' },
    { term: 'Zonal operation', def: 'A statistic of the value cells that fall in each zone of a zone raster.' },
    { term: 'Neighbourhood', def: 'The window used by a focal operation, described by its shape and size.' },
    { term: 'NoData', def: 'A cell value meaning that no valid value exists for that cell.' },
    { term: 'Lapse rate', def: 'How fast air temperature falls with height, about 6.5 \u00b0C per 1,000 m on average.' },
  ],
  check: {
    question: 'You compute the mean elevation of each watershed and write it to every cell of that watershed. What kind of operation is this?',
    options: ['Local', 'Focal', 'Zonal', 'Global'],
    answer: 2,
    explain: 'The output for a cell depends on all cells in the same zone (the watershed), not on its neighbours in a fixed window. That is a zonal operation.',
  },
  buildsOn: ['vector-vs-raster', 'resampling'],
};
