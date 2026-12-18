export const metadata = {
  id: 'latitude-longitude',
  title: 'Latitude and longitude',
  description: 'Spin a globe, drop a pin, and see latitude and longitude as the two angles they really are, in decimal degrees and in degrees, minutes and seconds.',
  iconName: 'Globe',
  minutes: 15,
};

export const lesson = {
  objectives: [
    'Explain latitude and longitude as angles measured from the centre of the Earth',
    'Convert between decimal degrees and degrees, minutes and seconds',
    'Explain why a degree of longitude shrinks towards the poles',
    'Choose a sensible number of decimal places for a coordinate',
  ],
  intro: [
    'The Sarwan Valley needs an address on the planet before any of its layers can be lined up with anyone else\u2019s. The oldest worldwide address system is **latitude and longitude**, and both are angles.',
    '**Latitude** is the angle north or south of the equator, from 0° at the equator to 90° at each pole. Lines of equal latitude are called **parallels**: circles that run east to west and get smaller towards the poles. **Longitude** is the angle east or west of the **prime meridian** through Greenwich, from 0° to 180° each way. Lines of equal longitude are **meridians**: half-circles from pole to pole that all meet at the poles.',
    'Because meridians meet at the poles, the ground distance covered by one degree of longitude depends on where you are. At the equator it is about 111 km. At the latitude of the Sarwan Valley, about 34.8° N, it is only about 91 km, and at the poles it is zero. A degree of latitude stays close to 111 km everywhere.',
    'Coordinates are written two ways. **Decimal degrees** (34.8014, 73.5351) suit computers; south and west are negative. **Degrees, minutes and seconds** (34° 48′ 05″ N) suit people and old maps; a degree has 60 minutes and a minute has 60 seconds. Convert with decimal = degrees + minutes/60 + seconds/3600. Most GIS software expects latitude first in speech but longitude first (x, y) in files, a classic source of points that land in the wrong ocean.',
  ],
  tryThis: [
    'Click **Sarwan Valley** and read its coordinates both ways. Check the conversion by hand for the latitude.',
    'Drag the latitude slider from 0° to 80°. Watch the length of one degree of longitude. At what latitude is it half its equator value?',
    'Click **Quito**. Why is its latitude negative even though it is very close to the equator?',
    'Swap the order: what place would you hit at latitude 73.54, longitude 34.80? This is the "lat, lon or lon, lat" mistake.',
  ],
  keyTerms: [
    { term: 'Latitude', def: 'The angle north (+) or south (−) of the equator, from 0° to 90°. Often written φ (phi).' },
    { term: 'Longitude', def: 'The angle east (+) or west (−) of the prime meridian, from 0° to 180°. Often written λ (lambda).' },
    { term: 'Parallel', def: 'A circle joining points of equal latitude. The equator is the longest parallel.' },
    { term: 'Meridian', def: 'A half-circle from pole to pole joining points of equal longitude.' },
    { term: 'Prime meridian', def: 'The meridian chosen as 0° longitude, by international agreement the one through Greenwich, London.' },
    { term: 'Decimal degrees', def: 'An angle written as one decimal number, such as 34.8014°. South and west are negative.' },
    { term: 'DMS', def: 'Degrees, minutes and seconds: 1° = 60′ and 1′ = 60″. Hemisphere is shown with N, S, E or W.' },
  ],
  check: {
    question: 'A survey record gives 34° 30′ 00″ N. What is that in decimal degrees?',
    options: ['34.30°', '34.50°', '34.83°', '35.00°'],
    answer: 1,
    explain: '30 minutes is 30/60 = 0.5 of a degree, so 34° 30′ is 34.5°. Reading the minutes as a decimal (34.30) is a common mistake.',
  },
  buildsOn: ['layers-and-features'],
};
