export const metadata = {
  id: 'flow-d8',
  title: 'Water flow, streams and watersheds (D8)',
  description: 'Send water downhill one cell at a time. Work out D8 flow directions by hand, see how a single pit breaks the network, then derive the valley\u2019s streams and draw the watershed above any point.',
  iconName: 'Droplets',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Assign a D8 flow direction from a cell\u2019s eight neighbours, allowing for diagonal distance',
    'Compute flow accumulation and explain what it measures',
    'Explain why sinks are filled before flow is traced',
    'Derive a stream network with a threshold and delineate a watershed from a pour point',
  ],
  intro: [
    'Hydrological analysis on a DEM starts with one simple rule. In the **D8** method, water in each cell flows to whichever of its eight neighbours gives the steepest drop. Because the diagonal neighbours are \u221a2 times farther away than the others, each drop is divided by its distance before they are compared. The result is a **flow direction** raster, stored as codes: in the usual (ESRI) scheme 1 is east, 2 south-east, 4 south, and so on round to 128 for north-east.',
    'Following the arrows from cell to cell traces the path water takes downhill. Counting, for every cell, how many other cells drain through it gives **flow accumulation**. Ridge tops score zero; valley floors score thousands. Cells above a chosen **threshold** of accumulation are treated as streams, so the threshold decides how far up the hillsides the stream network reaches.',
    'A **sink** (or pit) is a cell lower than all its neighbours. Water that flows in has nowhere to go, so everything upstream is cut off. Real closed basins exist, but in a DEM most single-cell pits are errors from interpolation or rounding. The standard first step is to **fill** them, raising each to the height at which it would spill over, so that every cell drains to the edge of the map.',
    'A **watershed** (catchment, or drainage basin) is all the land that drains to one **pour point**. With the flow directions known, it is found by walking upstream from the pour point to every cell whose arrows lead there. A pour point clicked by hand often misses the channel by a cell or two and captures only a sliver of hillside, which is why tools **snap** it to the cell of highest accumulation nearby.',
  ],
  tryThis: [
    'In the small grid, click the cell at the top of the channel and check which neighbour has the steepest drop. Then try a cell next to a diagonal.',
    'Switch to Accumulation. Why does the outlet have fewer cells draining to it before the sink is filled?',
    'In the valley, turn off filling. What happens to the stream network and to the watershed?',
    'Lower the stream threshold to 25 cells, then raise it to 1,000. Which threshold looks most like a real river network?',
    'Turn off snapping and click just beside a stream, then on it. Compare the two watershed areas.',
  ],
  keyTerms: [
    { term: 'D8', def: 'A flow direction method in which each cell drains entirely to the one neighbour, of eight, with the steepest drop.' },
    { term: 'Flow direction', def: 'A raster coding the direction water leaves each cell.' },
    { term: 'Flow accumulation', def: 'For each cell, the number of upstream cells (or the area) that drain through it.' },
    { term: 'Sink', def: 'A cell or group of cells with no lower neighbour, where flow stops.' },
    { term: 'Fill', def: 'Raising sinks to their spill height so that every cell drains.' },
    { term: 'Pour point', def: 'The outlet point for which a watershed is delineated.' },
    { term: 'Watershed', def: 'All the land that drains to a pour point. Also called a catchment or drainage basin.' },
  ],
  check: {
    question: 'A cell is at 100 m. Its east neighbour is at 95 m and its south-east neighbour at 93 m, with 10 m cells. Which way does D8 send the water, if the other neighbours are higher?',
    options: ['East, because it is a direct neighbour', 'South-east, because 93 m is lower', 'East, because 5 m over 10 m is steeper than 7 m over 14.1 m', 'Both, split equally'],
    answer: 2,
    explain: 'The drops are compared per unit distance: east is 5 / 10 = 0.50, south-east is 7 / 14.14 = 0.49. East is slightly steeper, so D8 sends all the water east. D8 never splits flow; methods such as D-infinity do.',
  },
  buildsOn: ['slope-aspect', 'dem-contours'],
};
