export const metadata = {
  id: 'maup',
  title: 'The modifiable areal unit problem',
  description: 'Add up the same valley data in squares, hexagons and districts of different sizes and positions. Watch the map, the densest zone and a correlation coefficient change while the data stay exactly the same.',
  iconName: 'Shuffle',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Define the modifiable areal unit problem and its two parts, scale and zoning',
    'Show how aggregation changes maps, extremes and correlation coefficients',
    'Explain the ecological fallacy',
    'Suggest ways to reduce or report the effect of the MAUP',
  ],
  intro: [
    'Much spatial data reaches us added up by area: census counts by district, crop yields by province, cases by postcode. The zones are usually drawn for administrative reasons, not because they mean anything for the question at hand, so they are **modifiable**: someone could have drawn them differently. The **modifiable areal unit problem (MAUP)**, named by Stan Openshaw in 1984, is that the results of an analysis can change when they do.',
    'The **scale effect** is the change you see when the same area is cut into fewer, larger zones or more, smaller ones. Averaging over larger zones smooths away local variation, and correlation coefficients usually grow stronger, sometimes dramatically. The **zoning effect** is the change you see when the number and size of zones stay the same but the boundaries move. A district map can be redrawn to make almost any pattern appear, which is the basis of gerrymandering.',
    'Closely related is the **ecological fallacy**: assuming that a relationship found between zones holds for the individual people or places inside them. The reverse, assuming individual relationships hold for groups, is the atomistic fallacy.',
    'There is no complete fix. Good practice is to use the smallest units you can, test whether conclusions survive other scales and zonings (as this lab does), choose zones that mean something for the process you study, or avoid aggregation altogether by working with points and surfaces.',
  ],
  tryThis: [
    'With People and cropland, step the zone size from 0.5 km to 4 km. What happens to r and to the density of the densest zone?',
    'At 2 km squares, drag the two shift sliders. How far does r move without changing the zone size at all?',
    'Switch to Districts and redraw them several times. Is the densest district always around Sarwan?',
    'Choose Slope and forest. At what zone size does a near-zero relationship turn strongly negative?',
  ],
  keyTerms: [
    { term: 'MAUP', def: 'The modifiable areal unit problem: results that depend on the zones used to aggregate the data.' },
    { term: 'Scale effect', def: 'Changes in results when data are aggregated into larger or smaller units.' },
    { term: 'Zoning effect', def: 'Changes in results when boundaries move while the number and size of units stay the same.' },
    { term: 'Ecological fallacy', def: 'Inferring individual-level relationships from relationships between aggregated zones.' },
    { term: 'Gerrymandering', def: 'Drawing electoral district boundaries to favour a particular outcome: the zoning effect used on purpose.' },
  ],
  check: {
    question: 'An analysis finds r = 0.7 between income and voting for a party across provinces. What can you safely conclude?',
    options: [
      'Richer people are more likely to vote for the party',
      'Provinces with higher average income tend to give the party more votes, at this level of aggregation',
      'The same correlation will hold for districts',
      'Income causes the vote',
    ],
    answer: 1,
    explain: 'The correlation describes provinces at that scale and with those boundaries. Claiming it for individuals is the ecological fallacy, and other zonings or scales may give a different r.',
  },
  buildsOn: ['morans-i', 'local-focal-zonal'],
};
