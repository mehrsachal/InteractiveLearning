export const metadata = {
  id: 'geometry-primitives',
  title: 'Points, lines and polygons',
  description: 'Digitise wells, tracks and fields on the Sarwan Valley, and watch each shape written out live as WKT and GeoJSON, with its length, area and validity checks.',
  iconName: 'PenTool',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Describe the three vector geometry types and their multi-part forms',
    'Read and write simple geometries as WKT and GeoJSON',
    'Explain ring order, holes and why a polygon\u2019s first and last points match',
    'Spot invalid geometry such as a self-intersecting polygon',
  ],
  intro: [
    'In the vector model every feature is built from coordinates. A **point** is one coordinate pair: a well, a gauge, a village at small scale. A **line** (LineString) is an ordered list of points joined by straight segments: a road, a river, a track. A **polygon** is a closed ring of points that encloses an area: a field, a lake, a district. Each also has a **multi** form for features in several pieces, such as a country with islands.',
    'Polygons can have holes. The outer boundary is the **exterior ring** and each hole is an **interior ring**, like a field around a pond. A ring is closed: in stored form its last point repeats its first. Most formats also fix the direction rings run in. GeoJSON asks for exterior rings anticlockwise and holes clockwise, known as the right-hand rule.',
    'Two text formats are everywhere. **Well-known text** (WKT) writes geometry plainly, as in POLYGON ((x y, x y, \u2026)), and is used in databases and many GIS tools. **GeoJSON** is the web\u2019s format; by its standard, coordinates are always longitude and latitude on WGS 84, so the same field appears as metres in WKT here (UTM zone 43N) and as degrees in GeoJSON.',
    'Not every list of coordinates makes a valid shape. A polygon whose edges cross itself (a bow tie), a hole that pokes outside its shell, or a ring with fewer than three distinct points is **invalid**. Invalid geometry makes area, overlay and buffer tools give wrong answers or fail, so GIS software checks validity and offers tools to repair it.',
  ],
  tryThis: [
    'Select the field and read its WKT. Find the exterior ring and the hole. Why is the first coordinate repeated at the end?',
    'Drag a vertex of the field across the opposite side until the edges cross. What does the validity check say, and what happens to the area?',
    'Draw a new line along the river, then a polygon around the town. Compare their WKT and GeoJSON.',
    'Which way does the GeoJSON exterior ring run? Does the WKT ring run the same way?',
  ],
  keyTerms: [
    { term: 'Point', def: 'A single coordinate pair, with no length or area.' },
    { term: 'LineString', def: 'An ordered sequence of two or more points joined by straight segments.' },
    { term: 'Polygon', def: 'An area bounded by a closed exterior ring, with optional interior rings (holes).' },
    { term: 'Vertex', def: 'One stored coordinate in a line or ring.' },
    { term: 'Multi-part geometry', def: 'MultiPoint, MultiLineString or MultiPolygon: one feature made of several parts.' },
    { term: 'WKT', def: 'Well-known text, a plain-text way of writing geometry, such as POINT (366000 3851800).' },
    { term: 'GeoJSON', def: 'A JSON format for geographic features. Its coordinates are longitude and latitude on WGS 84.' },
    { term: 'Valid geometry', def: 'Geometry that follows the rules of its type: closed rings, no self-crossing, holes inside their shell.' },
  ],
  check: {
    question: 'A lake polygon with an island in it should be stored as:',
    options: [
      'Two separate polygons, lake and island',
      'One polygon with an exterior ring and one interior ring',
      'A MultiPolygon with two exterior rings',
      'A closed LineString',
    ],
    answer: 1,
    explain: 'The island is a hole in the water area. Storing it as an interior ring keeps the lake\u2019s area correct, while two overlapping polygons would count the island as water.',
  },
  buildsOn: ['vector-vs-raster'],
};
