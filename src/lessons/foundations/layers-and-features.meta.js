export const metadata = {
  id: 'layers-and-features',
  title: 'Layers and features',
  description: 'Meet the Sarwan Valley and see how a GIS stores it: as a stack of themed layers, each made of features that pair a shape with a row of attributes.',
  iconName: 'Layers',
  minutes: 15,
};

export const lesson = {
  objectives: [
    'Describe a map as a stack of thematic layers',
    'Explain that a feature is a geometry joined to a row of attributes',
    'See why the drawing order of layers changes what you can read',
  ],
  intro: [
    'Welcome to the **Sarwan Valley**. It is a made-up valley, 12 km on each side, in the foothills of a mountain range. A river runs from north to south through a town of about 18 000 people, past villages, fields and forest, and into a small reservoir. Most lessons in this course happen here, so by the end you will know it as well as your own neighbourhood.',
    'A paper map mixes everything onto one sheet. A GIS keeps things apart. Each theme, such as rivers, roads, settlements or land cover, lives in its own **layer**, and the map you see is those layers drawn one on top of another. Keeping them apart is what makes analysis possible: you can ask how far each village is from a road only if villages and roads are separate things the computer can measure between.',
    'Inside a layer are **features**. A feature is one thing in the world, such as one village, stored as two linked parts: its **geometry** (where and what shape: a point, a line or a polygon) and its **attributes** (what it is: a name, a population, a type). The attributes sit in a table with one row per feature. Click a village on the map and you are really pointing at a row in that table.',
    'Some layers are not made of features at all. Elevation and land cover cover every spot in the valley, so they are stored as a grid of cells. The next lesson is about that difference. For now, notice that grid layers are opaque: put one on top and everything beneath it disappears.',
  ],
  tryThis: [
    'Switch to **Stack** view. Count the layers and say which ones are points, which are lines and which are grids.',
    'Click Sarwan on the map, then click the same town in the attribute table. Both point at the same feature.',
    'Move **Land cover** to the top of the list. What happened to the villages? Move it back down.',
    'Sort the places table by population. Which hamlet is smallest, and how far is it from the river?',
  ],
  keyTerms: [
    { term: 'Layer', def: 'A set of data about one theme (roads, rivers, land cover) that can be switched on, off and reordered on its own.' },
    { term: 'Feature', def: 'One real-world object in a vector layer, stored as a geometry plus a row of attributes.' },
    { term: 'Geometry', def: 'The location and shape of a feature: a point, a line or a polygon defined by coordinates.' },
    { term: 'Attribute', def: 'A descriptive value attached to a feature, such as its name or population. Attributes are kept in a table, one row per feature.' },
    { term: 'Drawing order', def: 'The order in which layers are painted. Layers lower in the list are drawn first, so opaque layers above them hide them.' },
  ],
  check: {
    question: 'You click the point for the village of Banda and a box shows "Population: 2250". Where does that number come from?',
    options: [
      'It is calculated from the size of the point symbol',
      'It is read from Banda\u2019s row in the layer\u2019s attribute table',
      'It is stored in the land cover grid under the point',
      'It is part of the point\u2019s coordinates',
    ],
    answer: 1,
    explain: 'A feature links its geometry to one row of attributes. The point says where Banda is; the table row says what Banda is, including its population.',
  },
  buildsOn: [],
};
