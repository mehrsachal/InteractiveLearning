export const metadata = {
  id: 'spatial-predicates',
  title: 'Spatial predicates and the DE-9IM',
  description: 'Drag a lease, a pipeline or a well against a grazing common and watch touches, overlaps, contains, crosses and the rest switch on and off, with the nine-cell matrix that defines them all.',
  iconName: 'Combine',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Name the standard spatial predicates and describe each in plain words',
    'Split a geometry into interior, boundary and exterior',
    'Read a DE-9IM matrix and match it against a predicate pattern',
    'Explain the difference between contains and covers, and between touches and overlaps',
  ],
  intro: [
    'Every location query rests on a **spatial predicate**: a yes or no test of how two geometries relate. The common ones have everyday names. **Intersects** means they share at least one point. **Disjoint** is its opposite. **Touches** means they meet only along their edges. **Overlaps** means two areas share some area but each also has area of its own. **Contains** and **within** mean one sits inside the other. **Crosses** describes a line that passes through an area or another line. **Equals** means they cover exactly the same points.',
    'Behind the names is one precise model, the **Dimensionally Extended 9-Intersection Model (DE-9IM)**. Each geometry has an **interior**, a **boundary** and an **exterior**. For a polygon the boundary is its outline. For a line it is the two end points, and everything between them is interior. A point has no boundary at all. Intersecting each part of A with each part of B gives nine combinations, and for each one the matrix records the **dimension** of what they share: 2 for an area, 1 for a line, 0 for points, F (false) for nothing.',
    'A predicate is then just a **pattern** over the nine cells. Touches, for example, needs the two interiors not to meet (F in the top-left cell) while some boundary does meet something. Contains needs the interiors to meet and nothing of B to lie in A\u2019s exterior. The same patterns are used by PostGIS, GEOS, JTS, Shapely and most desktop GIS, so once you can read the matrix you know exactly what any of them will answer.',
    'Watch for the edge cases, because that is where questions go wrong. A pipeline laid exactly along a field boundary touches the field and is **covered** by it, but it is not **contained**, because none of it reaches the interior. A lease that shares an edge with the common touches it but does not overlap it. And if the two layers were digitised separately, with no shared coordinates, the edge they should share is probably a sliver apart, and touches quietly comes back false.',
  ],
  tryThis: [
    'Pick the polygon case Share an edge. Which predicates are true? Now drag one corner of the lease one step into the common. What changes, and which matrix cell caused it?',
    'Compare Inside with Inside, on the edge. Is Contains true for both? Which cell of the matrix differs?',
    'Switch to the line. Find a position where the pipeline touches the common but does not cross it.',
    'Put the well on a corner of the common. Does the common contain it? Does the common cover it? Why do the answers differ?',
  ],
  keyTerms: [
    { term: 'Spatial predicate', def: 'A true or false test of the spatial relationship between two geometries, such as touches or contains.' },
    { term: 'Interior, boundary, exterior', def: 'The three parts of any geometry. A polygon\u2019s boundary is its outline; a line\u2019s is its two end points; a point has none.' },
    { term: 'DE-9IM', def: 'Dimensionally Extended 9-Intersection Model: a 3 by 3 matrix of the dimensions of the intersections between the parts of two geometries.' },
    { term: 'Touches', def: 'The geometries meet, but only on their boundaries; their interiors do not intersect.' },
    { term: 'Overlaps', def: 'Two geometries of the same dimension share part of their interiors, and each also has parts outside the other.' },
    { term: 'Contains', def: 'No part of B lies outside A, and the interiors meet. Within is the same test the other way round.' },
    { term: 'Covers', def: 'No part of B lies outside A. Unlike contains, B may lie entirely on A\u2019s boundary.' },
    { term: 'Crosses', def: 'A line passes through an area, or two lines cross at points: they share some interior, and part of B lies outside A.' },
  ],
  check: {
    question: 'You want the parcels that share a boundary with the road reserve but do not encroach on it. Which predicate do you use?',
    options: ['Intersects', 'Touches', 'Overlaps', 'Contains'],
    answer: 1,
    explain: 'Touches is true only when the geometries meet on their boundaries and their interiors stay apart. Intersects would also return parcels that encroach, and overlaps would return only those that do.',
  },
  buildsOn: ['spatial-queries', 'topology'],
};
