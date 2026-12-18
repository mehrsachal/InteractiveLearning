export const metadata = {
  id: 'utm-zones',
  title: 'UTM zones',
  description: 'Click anywhere on Earth to find its UTM zone, then zoom into the zone to see eastings, northings, false origins and the scale factor that makes UTM accurate to better than 1 part in 1,000.',
  iconName: 'Grid3x3',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Find the UTM zone and latitude band for any location',
    'Read and write a UTM coordinate as zone, easting and northing',
    'Explain the false easting and false northing and why they exist',
    'Explain why scale is 0.9996 on the central meridian and where it equals 1',
    'Describe what goes wrong when data from two zones are mixed',
  ],
  intro: [
    'Latitude and longitude are angles, and angles are awkward for measuring in metres. The **Universal Transverse Mercator** (UTM) system gives almost every place on Earth a grid coordinate in metres instead. It slices the world into **60 zones**, each 6° of longitude wide, numbered eastwards from 180° W. Each zone has its own secant transverse Mercator projection, built on the cylinder on its side that you met two lessons ago.',
    'Within a zone, the **central meridian** gets an easting of 500,000 m. This **false easting** keeps every easting in the zone positive. Northings count metres from the equator in the northern hemisphere. In the southern hemisphere the equator is given a **false northing** of 10,000,000 m so that southern northings stay positive too. So a full UTM coordinate needs a zone, a hemisphere (or a latitude band letter), an easting and a northing. The Sarwan Valley\u2019s south-west corner is roughly zone 43 N, 360,000 m E, 3,846,000 m N.',
    'The scale on the central meridian is set to **0.9996**, slightly too small. That makes two lines, about 180 km either side, where scale is exactly 1, and keeps the worst error at the zone edges to about 1 part in 1,000 near the equator. In UTM, 1 km measured on the grid is never more than about 40 cm away from 1 km on the ground.',
    'The price is that zones do not join. A point on a zone edge has two different coordinates, one in each zone, about 670 km of easting apart near the equator. A dataset that crosses a zone boundary, as Pakistan does (zones 41, 42 and 43), must either be held in one zone, accepting more distortion at the far end, or kept in a different projection. A few zones near Norway and Svalbard are widened or narrowed by agreement, and UTM is not used beyond 84° N and 80° S, where the polar stereographic system takes over.',
  ],
  tryThis: [
    'Click **Sarwan Valley** and read its zone, easting and northing. Is it east or west of its central meridian?',
    'Click **Cape Town**. Why is its northing over 6 million when it is in the southern hemisphere?',
    'Move the point onto a zone edge and compute it in the neighbouring zone. How far apart are the two eastings, and how do the scale factors compare?',
    'In the zone close-up, find the two lines where scale is exactly 1. How far are they from the central meridian?',
  ],
  keyTerms: [
    { term: 'UTM', def: 'Universal Transverse Mercator: 60 zones of 6° longitude, each with its own transverse Mercator projection, giving coordinates in metres.' },
    { term: 'Central meridian', def: 'The meridian down the middle of a zone. Its easting is 500,000 m and its scale factor is 0.9996.' },
    { term: 'Easting', def: 'Grid distance east in metres, including the 500,000 m false easting.' },
    { term: 'Northing', def: 'Grid distance north of the equator in metres; in the southern hemisphere, measured from a false origin 10,000,000 m south of the equator.' },
    { term: 'False easting / false northing', def: 'Constants added to grid coordinates so that every coordinate in the zone is positive.' },
    { term: 'Latitude band', def: 'Letters C to X marking 8° bands of latitude, used with the zone number (for example 43S). Bands N and later are in the northern hemisphere.' },
    { term: 'Scale factor', def: 'Grid distance divided by distance on the ellipsoid. In UTM it runs from 0.9996 at the central meridian to about 1.001 at the zone edge at the equator.' },
  ],
  check: {
    question: 'Two survey points are in UTM zones 42 and 43. What is the safest way to work out the distance between them?',
    options: [
      'Subtract their eastings and northings as given',
      'Convert both into one zone (or to latitude and longitude) first',
      'Add 500,000 m to the easting of the western point',
      'It cannot be done',
    ],
    answer: 1,
    explain: 'Each zone has its own grid and origin, so coordinates from two zones cannot be compared directly. Put both in the same zone, or work from latitude and longitude on the ellipsoid.',
  },
  buildsOn: ['developable-surfaces', 'projection-distortion'],
};
