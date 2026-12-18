export const metadata = {
  id: 'buffers',
  title: 'Buffers',
  description: 'Draw zones around Sarwan’s health facilities, river and reservoir. Count who lives inside, see why overlapping buffers must be dissolved, shrink a polygon until it vanishes, and find out where all those vertices come from.',
  iconName: 'Circle',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Describe a buffer as the zone within a set distance of a feature',
    'Buffer points, lines and polygons, including inward (negative) buffers',
    'Explain why overlapping buffers should be dissolved before counting what is inside',
    'Explain how curved buffer edges are approximated by straight segments, and what that does to area',
  ],
  intro: [
    'A **buffer** is the area within a given distance of a feature. It turns a question about distance into a polygon you can overlay, select by and measure. Who lives within 2 km of a health facility? Which plots fall inside the 200 m riverside setback? How much land lies within 300 m of the reservoir? Each is a buffer followed by a count or an overlay.',
    'Around a **point**, a buffer is a circle. Around a **line**, it is a corridor with rounded corners where the line bends and, at its two ends, either rounded or flat **end caps**. Around a **polygon**, it grows the shape outward. A **negative** (inward) buffer shrinks it instead, which is useful for things like the core of a forest away from its edges. Shrink far enough and a narrow polygon disappears altogether.',
    'Buffers of nearby features overlap. Left as separate polygons, the overlap is counted once for every buffer it falls in, so populations and areas come out too large. **Dissolving** merges the overlapping buffers into one shape before anything is counted. Most tools offer it as an option; for counting, it is usually the one you want.',
    'There is no such thing as a curve in most vector formats, only straight segments. A buffer\u2019s arcs are drawn with a fixed number of segments per quarter circle, so a single buffered point can turn into dozens of vertices, and the shape is always slightly smaller than a true circle. Remember too that a buffer measures straight-line distance on the map. Two kilometres across a ridge may be a long day\u2019s walk, which is what the cost distance tools in the raster module deal with.',
  ],
  tryThis: [
    'With 2,000 m buffers around the three health facilities, how many people live inside? Which villages are left out?',
    'Turn off Dissolve and raise the distance to 3,000 m. How many people does the sum say? How many different people are there really?',
    'Buffer the river by 200 m. Which village has households inside the setback?',
    'Shrink the reservoir with an inward buffer. At what distance does nothing remain, and why that distance?',
    'Set the segments per quarter circle to 1, then 16. Watch the vertex count and the area.',
  ],
  keyTerms: [
    { term: 'Buffer', def: 'A polygon covering everything within a given distance of a feature.' },
    { term: 'Dissolve', def: 'Merging overlapping or touching polygons into one, removing the boundaries between them.' },
    { term: 'End cap', def: 'The shape of a line buffer at the ends of the line: round or flat.' },
    { term: 'Negative buffer', def: 'A buffer inward from a polygon\u2019s boundary, which shrinks the polygon.' },
    { term: 'Setback', def: 'A zone, often defined by a buffer, in which building or some other activity is not allowed.' },
    { term: 'Euclidean distance', def: 'Straight-line distance on the map, ignoring terrain and obstacles.' },
  ],
  check: {
    question: 'Three schools have 1 km buffers that overlap. You add up the number of children living in each buffer. What is wrong with the total?',
    options: [
      'Nothing; each buffer is counted once',
      'Children in the overlaps are counted more than once, so the total is too high',
      'Children in the overlaps are missed, so the total is too low',
      'Buffers cannot be used for counting',
    ],
    answer: 1,
    explain: 'A child who lives in the overlap of two buffers is inside both, so the sum counts them twice. Dissolve the buffers first, then count the children inside the merged polygon.',
  },
  buildsOn: ['spatial-queries', 'geometry-primitives'],
};
