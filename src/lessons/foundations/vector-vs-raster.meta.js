export const metadata = {
  id: 'vector-vs-raster',
  title: 'Vector and raster',
  description: 'Store the same corner of the valley both ways, change the cell size, and watch areas, lengths and file sizes drift.',
  iconName: 'Grid3x3',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Tell the vector and raster data models apart',
    'Predict how cell size affects the accuracy of areas, lengths and positions',
    'Choose a data model for discrete objects and for continuous fields',
  ],
  intro: [
    'A GIS can store geography in two basic ways. The **vector** model records objects with coordinates: a village is a point, a river is a line through a list of points, a reservoir is a polygon whose boundary closes on itself. The **raster** model lays a grid of equal square cells over the land and stores one value in each cell, the way a digital photo stores one colour per pixel.',
    'Vector data is precise and compact for things with clear edges. A lake outline needs a few dozen points, however large the lake. Raster data is simple for computers to process cell by cell, and it is the natural way to store things that vary everywhere, such as elevation, temperature or a satellite image. That is why the last lesson had both kinds of layer.',
    'The price of a raster is its **cell size**, also called its **resolution**. Every cell holds exactly one value, so anything smaller than a cell is lost or exaggerated, and a cell can only say that a village is *somewhere inside it*. Halve the cell size and you get four times as many cells, so files grow quickly.',
    'In the lab, the same 4 km by 4 km corner of the Sarwan Valley around the reservoir is stored both ways. Change the cell size and compare the numbers. Then switch to the elevation field to see what vector data struggles with.',
  ],
  tryThis: [
    'At 25 m cells, how close is the raster estimate of the reservoir area to the vector area? Now try 400 m.',
    'Find a cell size where the river is drawn with gaps or as a staircase. Is the raster length too long or too short?',
    'Look at **cells with a conflict**. Why can a raster cell not be both river and road?',
    'In **Elevation** mode, hover the raster and the contour map at the same spot. Which one can tell you the height between two contour lines?',
  ],
  keyTerms: [
    { term: 'Vector data', def: 'Geographic data stored as points, lines and polygons defined by coordinate pairs.' },
    { term: 'Raster data', def: 'Geographic data stored as a grid of equal cells, each holding one value.' },
    { term: 'Cell size', def: 'The ground width of one raster cell, such as 30 m. Also called spatial resolution. Smaller cells mean finer detail and larger files.' },
    { term: 'Discrete object', def: 'A thing with a clear boundary and identity, such as a building or a lake. Usually stored as vector data.' },
    { term: 'Continuous field', def: 'A quantity that has a value at every location, such as elevation or rainfall. Usually stored as raster data.' },
    { term: 'Rasterisation', def: 'Converting vector features to cells. Each cell takes one value, so small or narrow features may be lost or widened.' },
  ],
  check: {
    question: 'You rasterise a land-use map from 100 m cells to 50 m cells over the same area. Roughly how many cells does the new raster have?',
    options: ['Half as many', 'The same number', 'Twice as many', 'Four times as many'],
    answer: 3,
    explain: 'Halving the cell size doubles the number of cells across and doubles it down, so the total goes up by 2 x 2 = 4.',
  },
  buildsOn: ['layers-and-features'],
};
