export const metadata = {
  id: 'gnss-trilateration',
  title: 'How GNSS finds you',
  description: 'Drag satellites around a flat model of the sky and watch range circles, clock error and satellite geometry decide where your receiver thinks it is.',
  iconName: 'Satellite',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Explain how a position comes from measured ranges to known satellite positions (trilateration)',
    'Explain why a receiver needs one more satellite than the number of coordinates it solves for',
    'Describe how a tiny clock error turns into tens of metres of range error',
    'Use dilution of precision to explain why satellite geometry matters as much as range accuracy',
  ],
  intro: [
    'Latitude and longitude tell us how to write a position down. A GNSS receiver (GPS, Galileo, GLONASS, BeiDou) tells us how to find it. Each satellite broadcasts where it is and exactly when it sent its signal. The receiver notes when the signal arrives, multiplies the travel time by the speed of light, and gets a **range**: its distance from that satellite.',
    'One range puts you somewhere on a sphere around the satellite. Two put you on the circle where two spheres meet, and three narrow it to two points, one of which is usually far out in space. This is **trilateration**: position from distances, not angles. This lab flattens the problem to two dimensions so you can see it. Here each range is a circle, and two circles meet in two points.',
    'The catch is time. Light travels about **30 cm in a nanosecond**, and a receiver\u2019s cheap quartz clock can be off by milliseconds. So every measured range carries the same unknown offset, and is called a **pseudorange**. The receiver treats its clock error as one more unknown and solves for it alongside position. That is why a 3D fix needs **four** satellites, not three. In this 2D lab you need three.',
    'Even with a perfect clock, every range has some noise from the atmosphere, signal reflections and the electronics. How much that noise moves your answer depends on **geometry**. Satellites spread across the sky give circles that cross at wide angles and pin you down. Satellites bunched together give circles that cross at shallow angles, so a small range error slides the fix a long way. This multiplier is the **dilution of precision (DOP)**: position error ≈ DOP × range error. Because every satellite is above you, height is always the weakest direction, which is why GNSS heights are typically about one and a half to two times worse than horizontal positions.',
  ],
  tryThis: [
    'With no clock error and no noise, the circles meet at one point. Now add 30 ns of clock error. Why do the circles no longer meet, even though nothing else changed?',
    'Turn on **Solve for clock error**. How many satellites do you need before the solver can find you again?',
    'Add 10 m of range noise and press **Bunched sky**, then **Spread sky**. Compare DOP and the size of the cloud of fixes.',
    'Drag one satellite so that all of them sit on one side of the receiver. What happens to DOP?',
  ],
  keyTerms: [
    { term: 'GNSS', def: 'Global Navigation Satellite System: the general name for GPS (USA), Galileo (EU), GLONASS (Russia), BeiDou (China) and others.' },
    { term: 'Trilateration', def: 'Finding a position from measured distances to points whose positions are known.' },
    { term: 'Pseudorange', def: 'A range worked out from signal travel time using the receiver\u2019s own clock, so it includes the clock error.' },
    { term: 'Receiver clock bias', def: 'The offset between the receiver\u2019s clock and satellite time. Solved as an extra unknown in every fix.' },
    { term: 'Dilution of precision (DOP)', def: 'A number from satellite geometry that multiplies range error into position error. Lower is better. HDOP and VDOP are its horizontal and vertical parts.' },
    { term: 'Least squares', def: 'A way to find the position that best fits more measurements than unknowns, by minimising the sum of squared misfits.' },
  ],
  check: {
    question: 'A receiver\u2019s clock is 10 microseconds fast. Roughly how large is the error it adds to every pseudorange?',
    options: ['3 cm', '3 m', '3 km', '30 km'],
    answer: 2,
    explain: 'Light travels about 300 m in a microsecond, so 10 µs is about 3,000 m. That is why the clock bias must be solved for rather than ignored.',
  },
  buildsOn: ['latitude-longitude'],
};
