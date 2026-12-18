export const metadata = {
  id: 'coordinate-systems',
  title: 'Coordinate reference systems',
  description: 'The same village written in three coordinate systems, what EPSG codes mean, and what happens when software reads a layer in the wrong one: points in the Barents Sea, at Null Island and in the wrong UTM zone.',
  iconName: 'Crosshair',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Tell a geographic coordinate system from a projected one',
    'Read an EPSG code and say what it defines',
    'Recognise the misplaced points that a wrong or missing CRS produces',
    'Choose a suitable coordinate system for measuring distances and areas',
  ],
  intro: [
    'A pair of numbers is not a location until you know what they mean. A **coordinate reference system** (CRS) supplies that meaning: the datum (which model of the Earth), the units, the axis order, and, for a projected system, the projection and its parameters. Every layer in a GIS should carry its CRS with it.',
    'There are two families. A **geographic** CRS gives latitude and longitude in degrees on a datum, such as WGS 84. A **projected** CRS gives x and y in metres (or feet) on a flat grid, such as UTM zone 43N. Geographic coordinates are good for storing and sharing; projected coordinates are what you measure distances and areas in.',
    'Because there are thousands of systems, they are referred to by code. The **EPSG** registry, started by the European Petroleum Survey Group, gives each one a number: **EPSG:4326** is WGS 84 latitude and longitude, **EPSG:32643** is WGS 84 / UTM zone 43N, which the Sarwan Valley data use, and **EPSG:3857** is the Web Mercator used by online map tiles. Many older Pakistani survey sheets use the Kalianpur datum instead of WGS 84, so their coordinates differ from GPS by a few hundred metres even in the same projection.',
    'When the CRS is wrong or missing, GIS software still draws the numbers, just in the wrong place. Each mistake leaves a recognisable fingerprint: points stacked at 0°, 0° (Null Island), points in the Arctic or Antarctic (swapped axes), or points a few hundred kilometres sideways (wrong UTM zone). Learn the fingerprints and you can diagnose a broken layer at a glance.',
  ],
  tryThis: [
    'Read the village layer with each of the wrong settings. Where does it land, and how far from the valley?',
    'Pick Sarwan and Kund on the valley map. Compare the distance measured in Web Mercator with the true distance. Where does the extra 22 % come from?',
    'Compare the UTM grid distance with the true distance. Why is the grid distance very slightly short here?',
    'Why is a distance in degrees not a distance at all?',
  ],
  keyTerms: [
    { term: 'Coordinate reference system (CRS)', def: 'Everything needed to turn coordinates into a place on Earth: datum, units, axis order and, if projected, the projection.' },
    { term: 'Geographic CRS', def: 'A CRS in latitude and longitude on a datum, such as EPSG:4326 (WGS 84).' },
    { term: 'Projected CRS', def: 'A CRS in linear units on a flat grid, such as EPSG:32643 (WGS 84 / UTM zone 43N).' },
    { term: 'EPSG code', def: 'A number from the EPSG registry that identifies a CRS or a transformation.' },
    { term: 'Datum', def: 'The model of the Earth\u2019s shape and position that coordinates are measured on, such as WGS 84 or Kalianpur 1962.' },
    { term: 'Axis order', def: 'Which coordinate comes first. Files usually store x (longitude or easting) first; people usually say latitude first.' },
    { term: 'Null Island', def: 'The joke name for 0° N, 0° E, where points with missing or misread coordinates pile up.' },
    { term: 'Reprojection', def: 'Converting coordinates from one CRS to another. Needed before layers in different systems can be measured together.' },
  ],
  check: {
    question: 'All the points in a layer that should be in Pakistan appear near 0° N, 0° E. What is the most likely cause?',
    options: [
      'The layer is in UTM metres but was read as latitude and longitude',
      'The layer is in latitude and longitude but was read as metres',
      'Latitude and longitude were swapped',
      'The wrong UTM zone was used',
    ],
    answer: 1,
    explain: 'Values like 73.5 and 34.8 read as metres are tiny distances from the projection\u2019s origin, which for Web Mercator is 0°, 0°. Swapped axes would put them in the Arctic, and UTM metres read as degrees would be rejected as out of range.',
  },
  buildsOn: ['utm-zones', 'ellipsoids-datums'],
};
