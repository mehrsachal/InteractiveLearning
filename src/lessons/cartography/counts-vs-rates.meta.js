export const metadata = {
  id: 'counts-vs-rates',
  title: 'Counts, rates and proportional symbols',
  description: 'Map forest, people and water points as totals and as rates, on shaded districts and with proportional circles. See why totals need symbols, rates need dividing by the right thing, and small numbers make jumpy rates.',
  iconName: 'Circle',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Explain why raw counts should not be shown on a choropleth map',
    'Normalise counts by area, by population or by a total to make rates',
    'Scale proportional symbols by area and judge the effect of other scalings',
    'Recognise the small-number problem in rates',
  ],
  intro: [
    'A choropleth map invites readers to compare the colour of areas. If the colour shows a **total**, such as the number of people or hectares of forest, bigger districts tend to get darker colours just because they are bigger, and the map ends up showing district size. Totals, also called counts or absolute values, are better shown with **proportional symbols**: a circle or bar at each district whose size shows the amount.',
    'To shade areas, first **normalise**: divide the count by something that makes districts comparable. Dividing by area gives a **density** (people per km\u00b2). Dividing by a total of the same thing gives a **proportion** (forest as a percentage of the land). Dividing by population gives a **per capita rate** (water points per 1,000 people). Each answers a different question, so choose the denominator that matches yours.',
    'Proportional circles should have their **area** in proportion to the value, so a value twice as large gets twice the ink. Scaling the radius instead makes it four times the area and exaggerates the differences. Experiments by James Flannery in the 1970s showed that people still underestimate large circles a little, so some maps scale the radius by the value to the power 0.57 (**apparent magnitude scaling**). Whatever the scaling, a legend with nested circles lets readers check sizes.',
    'Rates calculated from small numbers are unstable. One broken pump out of two is a 50% failure rate, the same as 50 out of 100, but one repair halves it. This **small-number problem** is a common source of alarming maps of disease or crime in sparsely populated areas.',
  ],
  tryThis: [
    'Map Forest as a total on shaded districts. Which districts look the most forested? Now switch to the rate.',
    'Watch the correlation with district area as you switch between total and rate for Forest. What does a high value warn you about?',
    'Show Forest area with proportional circles, then change the scaling to radius in proportion. How do the biggest circles change?',
    'Map Water points as a total, then per 1,000 people. Which district changes the most, and why?',
    'Map the share of water points broken. Click the darkest districts and check how many water points they have.',
  ],
  keyTerms: [
    { term: 'Count (total)', def: 'An absolute amount for each area, such as the number of people or the area of forest.' },
    { term: 'Normalisation', def: 'Dividing a count by a related quantity, such as area or population, so that areas of different sizes can be compared.' },
    { term: 'Density', def: 'A count divided by area, such as people per km\u00b2.' },
    { term: 'Proportional symbol', def: 'A symbol, usually a circle, whose size shows the value at a place or for an area.' },
    { term: 'Apparent magnitude scaling', def: 'Flannery\u2019s adjustment that makes large circles slightly bigger to offset how people underestimate their area.' },
    { term: 'Small-number problem', def: 'The instability of rates calculated from small counts, where one event changes the rate a lot.' },
  ],
  check: {
    question: 'You have the number of road accidents in each province. Which map is most appropriate?',
    options: [
      'A choropleth of the number of accidents',
      'Proportional circles of the number of accidents, or a choropleth of accidents per 100,000 people',
      'A choropleth of the number of accidents with more classes',
      'Proportional circles with the radius in proportion to the number of accidents',
    ],
    answer: 1,
    explain: 'Counts belong on proportional symbols scaled by area. To shade provinces, first turn the count into a rate, here per 100,000 people (or per km of road, depending on the question).',
  },
  buildsOn: ['data-classification', 'color-schemes'],
};
