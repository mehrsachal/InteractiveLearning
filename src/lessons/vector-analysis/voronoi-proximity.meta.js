export const metadata = {
  id: 'voronoi-proximity',
  title: 'Proximity: Thiessen polygons',
  description: 'Split the Sarwan Valley into the areas nearest each health post or school, see how many people each one serves, find the best site for a new one, and meet the Delaunay triangles hiding underneath.',
  iconName: 'Hexagon',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Define Thiessen (Voronoi) polygons and build them from a set of points',
    'Use them to allocate people or places to their nearest facility',
    'Relate Voronoi polygons to the Delaunay triangulation of the same points',
    'Explain the limits of straight-line proximity in real terrain',
  ],
  intro: [
    'Which health post is nearest to each household? Draw a polygon around every facility containing all the places closer to it than to any other, and the valley is split into **Thiessen polygons**, also called **Voronoi** polygons or proximity zones. Each boundary is the perpendicular bisector of the line between two neighbouring facilities, the set of places exactly as far from one as from the other.',
    'Once the polygons exist, proximity becomes an overlay: count the households in each polygon and you know how many people each facility is nearest to, and which households are farthest from any. The same polygons are used to assign rain gauge readings to the area around each gauge, to draw market areas for shops, and as the simplest way of interpolating between sample points, called **nearest neighbour**.',
    'Join every pair of facilities whose polygons share an edge and you get the **Delaunay triangulation** of the points. It has a neat property: the circle through the three corners of any triangle contains no other point, and its centre is a corner of the Voronoi diagram. The two structures are duals of each other, and many GIS tools build one in order to get the other. Triangulated irregular networks (TINs) for terrain are built the same way.',
    'Thiessen polygons measure straight-line distance on a flat map. In a valley like Sarwan\u2019s, people travel along roads and around ridges, so the real catchment of a facility can look quite different. Treat Thiessen polygons as a first answer, and switch to network or cost distance when the terrain matters.',
  ],
  tryThis: [
    'How many people are nearest to each health facility? Which one has the farthest household, and how far is it?',
    'Click to place a new health post where you think it would help most. Then press Find the best site. How much does the best site lower the average distance?',
    'Turn on the triangles and the circumcircles. Check that no facility lies inside any circle, and that each circle\u2019s centre sits on a corner of the polygons.',
    'Switch the base map to Elevation and look at Kund. Is the nearest facility as the crow flies also the nearest by road?',
  ],
  keyTerms: [
    { term: 'Thiessen (Voronoi) polygons', def: 'Polygons that contain every location closer to one input point than to any other.' },
    { term: 'Proximity analysis', def: 'Analysis based on the distance between features, such as finding the nearest facility.' },
    { term: 'Perpendicular bisector', def: 'The line at right angles through the midpoint of a segment; every point on it is equally far from the two ends.' },
    { term: 'Delaunay triangulation', def: 'A triangulation of points in which no point lies inside the circumcircle of any triangle. It is the dual of the Voronoi diagram.' },
    { term: 'Allocation', def: 'Assigning each demand location, such as a household, to a facility, often the nearest one.' },
    { term: 'Location-allocation', def: 'Choosing sites for new facilities so that demand is served as well as possible, for example by minimising average distance.' },
  ],
  check: {
    question: 'A Thiessen polygon is drawn around a school. What is true of every point inside it?',
    options: [
      'It is within 1 km of the school',
      'It is closer, in a straight line, to that school than to any other school',
      'It can reach that school fastest by road',
      'It is in the same administrative area as the school',
    ],
    answer: 1,
    explain: 'Thiessen polygons are defined purely by straight-line distance to the input points. They say nothing about a fixed distance, travel time by road or administrative boundaries.',
  },
  buildsOn: ['buffers', 'overlay'],
};
