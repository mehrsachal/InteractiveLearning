export const metadata = {
  id: 'line-simplification',
  title: 'Simplifying lines',
  description: 'Step through the Douglas\u2013Peucker algorithm vertex by vertex, then race it against Visvalingam\u2013Whyatt and a naive thinning on a 3.6 km reach of the Sarwan river, and watch simplification break topology.',
  iconName: 'Spline',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Explain why lines are simplified for smaller scales and lighter files',
    'Carry out the Douglas\u2013Peucker algorithm by hand',
    'Compare Douglas\u2013Peucker with Visvalingam\u2013Whyatt using vertex count, length and maximum deviation',
    'Recognise how simplifying layers one at a time can break topology',
  ],
  intro: [
    'A river digitised at 1:5,000 may have a vertex every ten metres. At 1:250,000 those vertices are far closer together than a pen line is wide, so they add file size and drawing time but no visible detail. **Line simplification** (generalisation) removes vertices while trying to keep the shape. It is used every time a map is zoomed out on the web, and in every vector tile.',
    'The best known method is **Douglas\u2013Peucker** (1973). Draw a straight line from the first vertex to the last. Find the vertex furthest from that line. If it is closer than the **tolerance**, every vertex in between can go. If it is further, keep it and repeat the test on the two halves, each with its own straight line. The tolerance is a distance in map units: no dropped vertex ends up further than this from the simplified line.',
    '**Visvalingam\u2013Whyatt** (1993) works the other way round. Every vertex forms a triangle with its two neighbours, and that triangle\u2019s area measures how much the vertex matters. The vertex with the smallest triangle is removed first, then its neighbours\u2019 triangles are recalculated, and so on. It tends to keep the overall shape smoother, while Douglas\u2013Peucker keeps sharp peaks and can produce spiky lines.',
    'Each line is simplified on its own, which is where trouble starts. A road that ran beside a river can end up crossing it, and two parcels that shared a boundary can each simplify it differently and open a sliver between them. **Topology-preserving simplification** simplifies shared edges once, or checks for new crossings, to avoid this.',
  ],
  tryThis: [
    'On the step-through line, press Next step until the end. How many vertices survive at a tolerance of 25 m? Predict, then check, what happens at 60 m.',
    'On the river, set Douglas\u2013Peucker to keep about 10% of the vertices. Which method has the smallest maximum deviation for that same vertex count?',
    'Raise the tolerance until the first building lands on the wrong bank. How far from the real bank was it, compared with the tolerance?',
    'Push the tolerance higher until the road crosses the river. Then simplify the road too. Why do the crossings disappear, and does that make the map right?',
  ],
  keyTerms: [
    { term: 'Generalisation', def: 'Reducing detail so a map stays clear and light at a smaller scale. Simplification is one kind.' },
    { term: 'Tolerance', def: 'In Douglas\u2013Peucker, the largest distance a dropped vertex may lie from the simplified line.' },
    { term: 'Douglas\u2013Peucker', def: 'A recursive simplification that keeps the vertex furthest from a trend line whenever it lies beyond the tolerance.' },
    { term: 'Visvalingam\u2013Whyatt', def: 'A simplification that repeatedly removes the vertex forming the smallest triangle with its neighbours.' },
    { term: 'Maximum deviation', def: 'How far the original line strays from the simplified one at worst; one measure of positional accuracy lost.' },
  ],
  check: {
    question: 'In Douglas\u2013Peucker with a tolerance of 20 m, the vertex furthest from the trend line between vertices 1 and 9 is vertex 5, at 14 m. What happens?',
    options: [
      'Vertex 5 is kept and the test repeats on 1\u20135 and 5\u20139',
      'Vertices 2 to 8 are all removed',
      'Only vertex 5 is removed',
      'The tolerance is doubled and the test repeats',
    ],
    answer: 1,
    explain: 'The furthest vertex is within the tolerance, so every other vertex between 1 and 9 is even closer to the trend line. All of them, 2 to 8, can be dropped at once.',
  },
  buildsOn: ['geometry-primitives', 'topology', 'map-scale'],
};
