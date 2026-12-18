export const metadata = {
  id: 'great-circles',
  title: 'Great circles and rhumb lines',
  description: 'Why the shortest flight to New York heads north over the Arctic, and why it looks curved on a flat map. Compare great-circle and constant-bearing routes on a globe and two map projections.',
  iconName: 'Plane',
  minutes: 15,
};

export const lesson = {
  objectives: [
    'Explain why the shortest path on a sphere is an arc of a great circle',
    'Tell a great circle from a rhumb line and say when each is used',
    'Explain why a straight line on a flat map is usually not the shortest route',
    'Compare a spherical distance with a distance measured on the ellipsoid',
  ],
  intro: [
    'In the last lesson every place got a latitude and longitude. The next question is how far apart two places are, and which way to go.',
    'Any plane that passes through the centre of the Earth cuts its surface along a **great circle**, the largest circle that can be drawn on a sphere. The equator and every meridian are great circles; other parallels are not. The shortest route between two points on a sphere always runs along the great circle that joins them. Airlines fly close to these routes, which is why a flight from Islamabad to New York heads north over Central Asia and the Arctic rather than due west.',
    'A great-circle route keeps changing its compass bearing. Sailors before satellite navigation preferred a **rhumb line** (loxodrome): a route that crosses every meridian at the same angle, so it can be steered with one compass heading. It is longer, sometimes much longer, except along the equator or a meridian, where the two coincide.',
    'On a **Mercator** map every rhumb line is a straight line, which is exactly why Mercator drew it that way for navigators. Great circles appear as curves bending towards the nearer pole. Measuring a straight line on a flat world map is therefore a common way to get distances badly wrong. GIS software measures distances on the sphere or, more precisely, on the ellipsoid you will meet in the next lesson. The two answers differ by up to about half a percent.',
  ],
  tryThis: [
    'Start with **Islamabad → New York**. How much longer is the constant-bearing route? What is the highest latitude the great-circle flight reaches?',
    'Switch the flat map between Mercator and plate carrée. Which route is straight on each?',
    'Pick **Quito → Nairobi**. Why do the two routes almost coincide?',
    'Set point A, then click the globe to put point B due east of it at the same latitude, around 50° N. Is the shortest path along the parallel?',
  ],
  keyTerms: [
    { term: 'Great circle', def: 'A circle on a sphere whose plane passes through the centre. Its arcs are the shortest paths on the sphere.' },
    { term: 'Orthodrome', def: 'Another name for a great-circle route.' },
    { term: 'Rhumb line', def: 'A route that crosses every meridian at the same angle, so it can be followed on one compass bearing. Also called a loxodrome.' },
    { term: 'Bearing', def: 'The direction of travel measured clockwise from north, from 0° to 360°.' },
    { term: 'Haversine formula', def: 'A formula for the great-circle distance between two latitude and longitude pairs on a sphere.' },
    { term: 'Geodesic', def: 'The shortest path on a curved surface. On a sphere it is a great-circle arc; on the ellipsoid it is slightly different.' },
  ],
  check: {
    question: 'Two towns lie on the same parallel at 50° N, 60° of longitude apart. Which route is shortest?',
    options: [
      'East along the 50° N parallel',
      'Along the great circle, which bulges towards the North Pole',
      'Along the great circle, which bulges towards the equator',
      'They are all the same length',
    ],
    answer: 1,
    explain: 'Apart from the equator, parallels are not great circles. The great circle through both towns arcs poleward, so it is shorter than following the parallel.',
  },
  buildsOn: ['latitude-longitude'],
};
