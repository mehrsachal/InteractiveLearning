// The course syllabus: the single source of truth for lesson order.
//
// Each module lists lesson ids in teaching order. A lesson id must match the
// `metadata.id` exported by a file in src/visualizations/ (older labs) or
// src/lessons/ (course lessons). `npm run check` fails if an id is missing,
// duplicated, or a lesson file exists that no module lists.

export const course = {
  title: 'Foundations of GIS',
  subtitle: 'An interactive course in geographic information science',
  tagline:
    'Learn GIS the way it actually works: by moving things, breaking things and watching the numbers change. Every lesson builds on the one before it, and most of them take place in the same imaginary valley.',
};

export const modules = [
  {
    id: 'foundations',
    number: 1,
    title: 'What a GIS sees',
    color: 'teal',
    summary:
      'Before any analysis, a GIS has to turn the world into data. This module introduces the Sarwan Valley, the study area used throughout the course, and the three ideas everything else rests on: layers, the two data models, and scale.',
    outcomes: [
      'Describe the world as layers of features with attributes',
      'Explain when vector or raster suits a phenomenon better',
      'Read and use a representative fraction and a scale bar',
    ],
    lessons: ['layers-and-features', 'vector-vs-raster', 'map-scale'],
  },
  {
    id: 'positioning',
    number: 2,
    title: 'Where on Earth',
    color: 'sky',
    summary:
      'Every GIS layer is tied to a place on a lumpy, spinning planet. Here you learn how latitude and longitude work, why the shortest route curves, what an ellipsoid and a datum are, and how satellites tell you where you stand.',
    outcomes: [
      'Read and convert geographic coordinates (decimal degrees and DMS)',
      'Explain why great circles are the shortest paths',
      'Tell the geoid, the ellipsoid and a datum apart',
      'Describe how GNSS turns ranges into a position, and how RTK sharpens it',
    ],
    lessons: ['latitude-longitude', 'great-circles', 'ellipsoids-datums', 'gnss-trilateration', 'rtk-gps'],
  },
  {
    id: 'projections',
    number: 3,
    title: 'Flattening the Earth',
    color: 'indigo',
    summary:
      'A curved surface cannot be flattened without stretching it. This module shows where the stretching goes, how to choose a projection that keeps what you care about, and how projected coordinate systems such as UTM are built.',
    outcomes: [
      'Name the developable surfaces and what tangent and secant mean',
      'Read distortion from Tissot\u2019s indicatrix',
      'Choose a conformal, equal-area or equidistant projection for a job',
      'Work out a UTM zone and explain its scale factor and false easting',
      'Recognise a CRS mismatch and fix it by reprojecting',
    ],
    lessons: ['developable-surfaces', 'projection-distortion', 'true-size', 'utm-zones', 'coordinate-systems'],
  },
  {
    id: 'vector',
    number: 4,
    title: 'The vector data model',
    color: 'violet',
    summary:
      'Vector data stores the world as points, lines and polygons made of coordinate pairs, each linked to a row of attributes. You will build geometries, join tables, find topology errors and simplify lines.',
    outcomes: [
      'Build points, lines and polygons and read them as WKT and GeoJSON',
      'Use attribute types and join tables by a key field',
      'Find and fix common topology errors',
      'Explain how Douglas\u2013Peucker simplification works',
    ],
    lessons: ['geometry-primitives', 'attribute-tables', 'topology', 'line-simplification'],
  },
  {
    id: 'raster',
    number: 5,
    title: 'The raster data model',
    color: 'amber',
    summary:
      'Raster data divides space into a grid of cells, each holding one value. Cell size, bit depth and resampling decide what a raster can show and how much it costs to store.',
    outcomes: [
      'Explain how vector features become cells, and what is lost',
      'Relate bit depth and data type to the values a raster can hold',
      'Pick the right resampling method for categorical and continuous data',
    ],
    lessons: ['rasterization', 'bit-depth', 'resampling'],
  },
  {
    id: 'vector-analysis',
    number: 6,
    title: 'Asking questions of vector data',
    color: 'rose',
    summary:
      'With data in place you can start asking where. This module covers selection by attribute and by location, the spatial relationships behind them, buffers, overlay and proximity polygons.',
    outcomes: [
      'Write attribute and spatial queries',
      'Name the spatial predicates and test them',
      'Explain how point-in-polygon tests work',
      'Run buffers and overlays and predict their output',
      'Build Thiessen (Voronoi) polygons for nearest-facility problems',
    ],
    lessons: ['spatial-queries', 'spatial-predicates', 'point-in-polygon', 'buffers', 'overlay', 'voronoi-proximity'],
  },
  {
    id: 'raster-analysis',
    number: 7,
    title: 'Raster analysis',
    color: 'emerald',
    summary:
      'Raster analysis is arithmetic on grids. You will compare local, focal and zonal operations, slide kernels across an image, and combine layers into a suitability map before moving on to distance, density and least-cost paths.',
    outcomes: [
      'Tell local, focal and zonal operations apart',
      'Compute a focal mean, median and edge filter by hand',
      'Build a weighted overlay suitability model',
      'Use distance, density and cost surfaces to find routes',
    ],
    lessons: [
      'local-focal-zonal',
      'kernel-filters',
      'map-algebra-companion',
      'weighted-overlay',
      'mapping-distance-density',
      'pathfinder-lab',
    ],
  },
  {
    id: 'terrain',
    number: 8,
    title: 'Terrain analysis',
    color: 'lime',
    summary:
      'A digital elevation model is the most analysed raster in GIS. From the valley\u2019s DEM you will draw contours and profiles, compute slope and aspect, shade relief, test what can be seen, and trace where water flows.',
    outcomes: [
      'Read a DEM with contours and cross-section profiles',
      'Compute slope and aspect from a 3\u00d73 window',
      'Explain hillshading and its light-source settings',
      'Run line-of-sight and viewshed analysis',
      'Derive flow direction, flow accumulation and watersheds with D8',
    ],
    lessons: ['dem-contours', 'slope-aspect', 'hillshade-analysis', 'viewshed', 'flow-d8'],
  },
  {
    id: 'interpolation',
    number: 9,
    title: 'Filling the gaps: interpolation',
    color: 'cyan',
    summary:
      'You can only measure at a few places. Interpolation estimates everywhere else, using Tobler\u2019s first law: near things are more alike than distant things. This module moves from IDW to the semivariogram and kriging.',
    outcomes: [
      'Explain how IDW weights neighbours and test it with cross-validation',
      'Compare IDW, spline, natural neighbour and kriging surfaces',
      'Read nugget, sill and range from a semivariogram',
    ],
    lessons: ['idw-cross-validation', 'surface-interpolation-companion', 'semivariogram', 'spatial-interpolation'],
  },
  {
    id: 'spatial-statistics',
    number: 10,
    title: 'Spatial statistics',
    color: 'fuchsia',
    summary:
      'Is a pattern real, or would chance produce it? Spatial statistics answers that with point pattern tests, spatial autocorrelation and hot spot analysis, and warns you about the modifiable areal unit problem.',
    outcomes: [
      'Classify a point pattern with the nearest neighbour index',
      'Compute and interpret Moran\u2019s I',
      'Explain how zoning and scale change aggregated results (MAUP)',
      'Find hot and cold spots with Getis\u2013Ord Gi*',
    ],
    lessons: ['point-patterns', 'morans-i', 'maup', 'hot-spots'],
  },
  {
    id: 'remote-sensing',
    number: 11,
    title: 'Remote sensing',
    color: 'orange',
    summary:
      'Satellites record reflected energy in several bands. This module follows that energy from the Sun to a classified land-cover map: spectral signatures, band composites, resolution, indices, classification and accuracy.',
    outcomes: [
      'Read spectral signatures and atmospheric windows',
      'Build true- and false-colour composites',
      'Compare spatial, spectral, radiometric and temporal resolution',
      'Calculate NDVI and NDWI and threshold them',
      'Classify an image and assess it with a confusion matrix',
    ],
    lessons: [
      'em-spectrum',
      'band-composites',
      'sensor-resolution',
      'spectral-indices',
      'image-classification',
      'accuracy-assessment',
    ],
  },
  {
    id: 'field-capture',
    number: 12,
    title: 'Capturing data in the field and from the air',
    color: 'stone',
    summary:
      'Much GIS data starts with a surveyor or a camera. These labs cover aerial photo geometry and the full total station workflow, from setting up over a point to processing the observations.',
    outcomes: [
      'Explain relief and tilt displacement in aerial photos',
      'Set up and level a total station',
      'Compute coordinates from angles and distances',
      'Follow a survey from setup to processed data',
    ],
    lessons: [
      'relief-displacement',
      'tilt-displacement',
      'total-station-1',
      'total-station-2',
      'total-station-3',
      'total-station-4',
    ],
  },
  {
    id: 'cartography',
    number: 13,
    title: 'Communicating with maps',
    color: 'blue',
    summary:
      'Analysis only matters if people understand it. The last module covers how maps encode data: visual variables, data classification, colour schemes, normalisation and the right symbol for the right kind of data.',
    outcomes: [
      'Match visual variables to nominal, ordinal and numerical data',
      'Compare equal interval, quantile, natural breaks and standard deviation classes',
      'Choose sequential, diverging or qualitative colour schemes',
      'Normalise counts into rates and pick choropleth or proportional symbols',
    ],
    lessons: ['visual-variables', 'data-classification', 'color-schemes', 'counts-vs-rates', 'isoline-isopleth'],
  },
];

// Module colour accents. Tailwind classes are written out in full so the
// compiler keeps them.
export const moduleColors = {
  teal: { text: 'text-teal-700', bg: 'bg-teal-600', soft: 'bg-teal-50', ring: 'ring-teal-200', border: 'border-teal-300', hex: '#0d9488' },
  sky: { text: 'text-sky-700', bg: 'bg-sky-600', soft: 'bg-sky-50', ring: 'ring-sky-200', border: 'border-sky-300', hex: '#0284c7' },
  indigo: { text: 'text-indigo-700', bg: 'bg-indigo-600', soft: 'bg-indigo-50', ring: 'ring-indigo-200', border: 'border-indigo-300', hex: '#4f46e5' },
  violet: { text: 'text-violet-700', bg: 'bg-violet-600', soft: 'bg-violet-50', ring: 'ring-violet-200', border: 'border-violet-300', hex: '#7c3aed' },
  amber: { text: 'text-amber-700', bg: 'bg-amber-600', soft: 'bg-amber-50', ring: 'ring-amber-200', border: 'border-amber-300', hex: '#d97706' },
  rose: { text: 'text-rose-700', bg: 'bg-rose-600', soft: 'bg-rose-50', ring: 'ring-rose-200', border: 'border-rose-300', hex: '#e11d48' },
  emerald: { text: 'text-emerald-700', bg: 'bg-emerald-600', soft: 'bg-emerald-50', ring: 'ring-emerald-200', border: 'border-emerald-300', hex: '#059669' },
  lime: { text: 'text-lime-700', bg: 'bg-lime-600', soft: 'bg-lime-50', ring: 'ring-lime-200', border: 'border-lime-300', hex: '#65a30d' },
  cyan: { text: 'text-cyan-700', bg: 'bg-cyan-600', soft: 'bg-cyan-50', ring: 'ring-cyan-200', border: 'border-cyan-300', hex: '#0891b2' },
  fuchsia: { text: 'text-fuchsia-700', bg: 'bg-fuchsia-600', soft: 'bg-fuchsia-50', ring: 'ring-fuchsia-200', border: 'border-fuchsia-300', hex: '#c026d3' },
  orange: { text: 'text-orange-700', bg: 'bg-orange-600', soft: 'bg-orange-50', ring: 'ring-orange-200', border: 'border-orange-300', hex: '#ea580c' },
  stone: { text: 'text-stone-700', bg: 'bg-stone-600', soft: 'bg-stone-100', ring: 'ring-stone-200', border: 'border-stone-300', hex: '#57534e' },
  blue: { text: 'text-blue-700', bg: 'bg-blue-600', soft: 'bg-blue-50', ring: 'ring-blue-200', border: 'border-blue-300', hex: '#2563eb' },
};
