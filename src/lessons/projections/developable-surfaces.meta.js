export const metadata = {
  id: 'developable-surfaces',
  title: 'Cylinders, cones and planes',
  description: 'Wrap a cylinder, cone or plane around the globe, touch it or cut through it, and see where the flat map keeps true scale and where it stretches.',
  iconName: 'Cylinder',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Name the three developable surfaces used to build map projections',
    'Explain the difference between a tangent and a secant projection',
    'Locate the standard lines of a projection and explain why scale is true only there',
    'Choose a surface that suits the shape and position of an area to be mapped',
  ],
  intro: [
    'A sphere cannot be flattened without stretching or tearing, which is why every flat map distorts something. Map projections get around this with surfaces that can be unrolled flat without stretching, called **developable surfaces**. There are three: the **cylinder**, the **cone** and the **plane**.',
    'Imagine the surface placed against the globe and the graticule projected onto it. Where the surface touches the globe, the map has exactly the right scale. These places are the **standard lines** (or a standard point, for a plane). Away from them the map is stretched or squeezed, and the further away, the worse it gets.',
    'A **tangent** surface touches the globe along one line. A **secant** surface cuts through it along two lines. Between those lines the map is slightly too small, outside them slightly too large, and the worst error is roughly halved. That is why most national and survey projections are secant.',
    'The surface also has an **aspect**. A cylinder wrapped around the equator (normal aspect) suits areas that stretch east to west near the equator. Turned on its side (transverse aspect) it touches along a meridian and suits areas that stretch north to south, like UTM zones. A cone suits mid-latitude countries that are wide from east to west, such as Pakistan, and a plane suits the polar regions. The maps here are all **conformal** (they keep shapes locally correct), so the only thing changing is scale.',
  ],
  tryThis: [
    'Start with the tangent cylinder. Hover over Greenland and over the Sarwan Valley. How much is each stretched?',
    'Switch to secant and slide the standard parallels from 5° to 45°. Watch the share of the map within 1 % of true scale.',
    'Choose the cone and set the standard parallels to 25° and 37°. How close to true is the Sarwan Valley now?',
    'Choose the transverse cylinder and move the secant lines to 180 km from the central meridian. You have just built a UTM zone.',
  ],
  keyTerms: [
    { term: 'Developable surface', def: 'A surface that can be unrolled flat without stretching: a cylinder, a cone or a plane.' },
    { term: 'Standard line', def: 'A line along which the map has true scale (scale factor exactly 1). Standard parallels are the commonest case.' },
    { term: 'Tangent projection', def: 'One built on a surface that touches the globe along a single line or at a single point.' },
    { term: 'Secant projection', def: 'One built on a surface that cuts the globe along two lines, spreading the error more evenly.' },
    { term: 'Scale factor (k)', def: 'Map distance divided by true ground distance at a point, after allowing for the map\u2019s stated scale. 1 is perfect.' },
    { term: 'Aspect', def: 'How the surface is oriented: normal (around the equator), transverse (around a meridian) or oblique (anything else).' },
    { term: 'Conformal', def: 'A projection that keeps angles, and so the shapes of small areas, correct. Mercator and Lambert conformal conic are conformal.' },
  ],
  check: {
    question: 'On a secant conic projection with standard parallels at 25° N and 37° N, where is the scale factor less than 1?',
    options: ['North of 37° N', 'Between 25° N and 37° N', 'South of 25° N', 'Nowhere; it is 1 everywhere'],
    answer: 1,
    explain: 'Between the two cutting lines the surface lies inside the globe, so the map there is slightly too small. Outside them it lies outside the globe and the map is too large.',
  },
  buildsOn: ['latitude-longitude', 'map-scale'],
};
