export const metadata = {
  id: 'map-scale',
  title: 'Map scale',
  description: 'Print the Sarwan Valley on a 10 cm sheet at different scales, measure distances with a ruler, and find out why a scale bar beats a ratio.',
  iconName: 'Ruler',
  minutes: 15,
};

export const lesson = {
  objectives: [
    'Read a scale written as a representative fraction, in words and as a bar',
    'Convert between map distance and ground distance',
    'Explain why "large scale" means a small area in great detail',
    'Know that data has a scale too, and that a scale bar survives resizing',
  ],
  intro: [
    'A map is smaller than the ground it shows. **Scale** says by how much. The most exact way to write it is a **representative fraction** (RF) such as 1:50 000, which means one unit on the map stands for 50 000 of the same units on the ground. One centimetre on the map is 50 000 cm, or 500 m, on the ground. Because the units are the same on both sides, the fraction works in centimetres, inches or anything else.',
    'The words trip people up. A **large-scale** map has a large fraction: 1:10 000 is larger than 1:100 000, because one ten-thousandth is a bigger number than one hundred-thousandth. Large-scale maps show a small area in a lot of detail. Small-scale maps show a big area with little detail. A world map is very small scale.',
    'Scale also limits what can be drawn. A pen line about half a millimetre wide is the smallest mark most maps can show clearly, so at 1:100 000 anything narrower than 50 m on the ground either vanishes or has to be exaggerated. Data has a scale of its own as well: the Sarwan elevation grid uses 100 m cells, so zooming in to 1:10 000 shows blocks, not new detail.',
    'Ratios break when a map is copied at a different size, which happens every time a map appears on a screen. A **scale bar** is drawn on the map itself, so it shrinks and grows with the map and stays correct. Try it in the lab.',
  ],
  tryThis: [
    'Set the scale to 1:50 000. Drag the ruler from Sarwan to Banda. What is the map distance in millimetres and the ground distance in kilometres? Check one using the other.',
    'Change the scale to 1:25 000. Is that larger or smaller scale? Did the area shown grow or shrink?',
    'Go to 1:120 000 and look at the village labels and symbols. What would a cartographer have to do here?',
    'Set **Printed at** to 150 %. Which part of the map margin is now wrong: the ratio or the scale bar?',
  ],
  keyTerms: [
    { term: 'Map scale', def: 'The ratio between a distance on the map and the same distance on the ground.' },
    { term: 'Representative fraction', def: 'Scale written as 1:n, unit-free. 1:25 000 means 1 cm on the map is 25 000 cm (250 m) on the ground.' },
    { term: 'Verbal scale', def: 'Scale stated in words, such as "1 cm to 500 m".' },
    { term: 'Scale bar', def: 'A ruler drawn on the map, marked in ground distances. It stays correct when the map is enlarged or reduced.' },
    { term: 'Large scale', def: 'A map with a large representative fraction (such as 1:5 000) showing a small area in detail.' },
    { term: 'Small scale', def: 'A map with a small representative fraction (such as 1:1 000 000) showing a large area with little detail.' },
  ],
  check: {
    question: 'On a 1:25 000 map two springs are 6 cm apart. How far apart are they on the ground?',
    options: ['150 m', '600 m', '1.5 km', '15 km'],
    answer: 2,
    explain: '6 cm x 25 000 = 150 000 cm. Divide by 100 to get 1 500 m, which is 1.5 km.',
  },
  buildsOn: ['layers-and-features'],
};
