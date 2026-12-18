export const metadata = {
  id: 'hot-spots',
  title: 'Hot spot analysis (Getis-Ord Gi*)',
  description: 'Map 260 landslides into hexagons and find statistically significant hot and cold spots with Getis-Ord Gi*. Change the hexagon size and neighbourhood, correct for multiple testing, and see why the busiest hexagon need not be hot.',
  iconName: 'Flame',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Aggregate incidents to a regular grid for hot spot analysis',
    'Explain what Getis-Ord Gi* compares and how to read its z-scores and p-values',
    'Show how cell size and the neighbourhood distance change the result',
    'Explain why a false discovery rate correction is used when many zones are tested',
  ],
  intro: [
    'A dot map of incidents, such as crimes, disease cases or landslides, invites the eye to see clusters everywhere. **Hot spot analysis** asks a sharper question: where do high values cluster together more than chance would produce?',
    'Incidents are first counted into a regular grid; **hexagons** are popular because every neighbour is the same distance away and they follow curved patterns better than squares. The **Getis-Ord Gi\\*** statistic then adds up the counts of each hexagon and its neighbours within a **distance band** (the \\* means the hexagon itself is included) and compares that local sum with the sum expected if counts were spread evenly. The result is a **z-score**: large positive values mark **hot spots**, large negative values **cold spots**, and the matching **p-value** gives the confidence level.',
    'The answer depends on choices you make. Small hexagons and a short band find small, tight clusters; large ones find broad regions. A common starting point for the band is the distance at which spatial autocorrelation is strongest, or one that gives every hexagon at least a handful of neighbours.',
    'Testing hundreds of hexagons at once guarantees some false alarms: at 95% confidence, about 1 in 20 would pass by luck alone. A **false discovery rate (FDR)** correction tightens the threshold so that only a small, known share of the hot spots you report are likely to be false.',
  ],
  tryThis: [
    'Compare the counts map with the hot spot map. Do the darkest hexagons and the hot spots match?',
    'Switch to 0.5 km\u00b2 hexagons. Is the busiest hexagon still a hot spot? Click it to see why.',
    'Widen the band from 1.5 km to 3 km. Do the hot spots grow, merge or disappear?',
    'Turn on the FDR correction. Which hot and cold spots survive?',
    'Show the slope. On what kind of ground do the hot spots sit?',
  ],
  keyTerms: [
    { term: 'Hot spot', def: 'An area where high values cluster together more than expected by chance.' },
    { term: 'Getis-Ord Gi*', def: 'A local statistic comparing the sum of values around each feature (itself included) with the sum expected by chance.' },
    { term: 'Distance band', def: 'The distance within which features count as neighbours.' },
    { term: 'z-score', def: 'How many standard deviations a result lies from what chance would give.' },
    { term: 'False discovery rate', def: 'A correction that controls the share of significant results expected to be false when many tests are run.' },
  ],
  check: {
    question: 'One hexagon has the highest count on the map, but Gi* marks it as not significant. What is the most likely reason?',
    options: [
      'Gi* ignores the hexagon\u2019s own count',
      'Its neighbours have low counts, so the neighbourhood total is not unusual',
      'The count is too high to test',
      'Hot spots can only be found with squares',
    ],
    answer: 1,
    explain: 'Gi* looks at the hexagon together with its neighbours. A single busy hexagon surrounded by quiet ones gives an ordinary neighbourhood total, so it is not a hot spot, though it may be worth a look as an outlier.',
  },
  buildsOn: ['morans-i', 'point-patterns'],
};
