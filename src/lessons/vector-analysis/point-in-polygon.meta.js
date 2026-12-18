export const metadata = {
  id: 'point-in-polygon',
  title: 'Point in polygon',
  description: 'How a computer decides whether a point is in Sarwan Lake: cast a ray and count crossings, walk the shoreline and count turns, and use bounding boxes to skip most of the work.',
  iconName: 'LocateFixed',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Explain the crossing number (ray casting) test and why odd means inside',
    'Explain the winding number test and how holes are handled',
    'Recognise the corner case and the half-open rule that handles it',
    'Explain why bounding boxes and spatial indexes make large queries fast',
  ],
  intro: [
    'Is this well inside the flood zone? Which district is this address in? Every select-by-location on points and polygons comes down to the same small question asked over and over: is this point inside this polygon? You can see the answer at a glance. A computer has only a list of corner coordinates, so it needs a rule.',
    'The most common rule is **ray casting**, also called the **crossing number** or even-odd test. Draw a ray from the point in any direction and count how many times it crosses the polygon\u2019s boundary. Each crossing takes you from inside to outside or back again, and the ray ends far outside, so an **odd** count means the point is inside and an **even** count means outside. It works for concave shapes with bays and peninsulas, and for polygons with **holes** such as an island in a lake, because the island\u2019s shore is just more boundary to cross.',
    'The **winding number** test asks a different question: standing at the point, how many full turns do you make while watching someone walk once around the boundary? Outside, you turn back and forth and end where you started, so the total is zero. Inside, you turn once. Holes are stored running the opposite way, so they subtract a turn. Winding numbers matter when polygons overlap themselves, where the two rules can disagree.',
    'The awkward case is a ray that passes exactly through a corner, which happens surprisingly often with real coordinates. Two edges meet there, and counting both would add two crossings where there is only one. The standard fix is the **half-open rule**: an edge counts only if one end is strictly above the ray and the other is on or below it. And because a large layer can have millions of edges, software first checks each polygon\u2019s **bounding box**, which takes four comparisons, and uses a **spatial index** so that most polygons are never tested at all.',
  ],
  tryThis: [
    'Drag the point around the lake, onto the island and into the bays. Turn the ray to several directions. Does the count ever change from odd to even without the point moving?',
    'Press Through a corner and turn on the naive count. Why does it give the wrong answer here, and why does the half-open rule not?',
    'On the winding number tab, put the point on the island. What are the two winding numbers, and what is the net?',
    'On the many points tab, compare the edge checks with and without bounding boxes. Roughly what share of the work do the boxes save?',
  ],
  keyTerms: [
    { term: 'Point in polygon', def: 'The test of whether a point lies inside, on the boundary of, or outside a polygon.' },
    { term: 'Ray casting (crossing number)', def: 'Counting the boundary crossings along a ray from the point: odd means inside, even means outside.' },
    { term: 'Winding number', def: 'The number of times the boundary winds around the point. Non-zero means inside.' },
    { term: 'Half-open rule', def: 'Counting an edge only when one end lies strictly above the ray and the other on or below it, so a corner on the ray is not counted twice.' },
    { term: 'Bounding box', def: 'The smallest rectangle, aligned with the axes, that encloses a geometry. Also called the envelope or minimum bounding rectangle.' },
    { term: 'Spatial index', def: 'A structure, such as an R-tree, that finds the features whose bounding boxes are near a location without checking every feature.' },
  ],
  check: {
    question: 'A ray from a point crosses the boundary of a lake 4 times, and the lake has one island. Where is the point?',
    options: ['Inside the lake', 'Outside the lake, which includes on the island', 'You cannot tell without the direction of the ray', 'On the boundary'],
    answer: 1,
    explain: 'An even number of crossings means outside, whatever the direction of the ray. The island is a hole in the lake polygon, so a point on the island is outside the lake.',
  },
  buildsOn: ['spatial-predicates', 'geometry-primitives'],
};
