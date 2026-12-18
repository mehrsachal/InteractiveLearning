export const metadata = {
  id: 'morans-i',
  title: 'Spatial autocorrelation: Moran\u2019s I',
  description: 'Do neighbouring zones have similar values? Measure it with global Moran\u2019s I and the Moran scatterplot, test it by shuffling, change who counts as a neighbour, then find local clusters and outliers with LISA.',
  iconName: 'Grid2x2',
  minutes: 30,
};

export const lesson = {
  objectives: [
    'Define spatial autocorrelation and relate it to Tobler\u2019s first law',
    'Build spatial weights with rook, queen and distance-band rules',
    'Compute and interpret global Moran\u2019s I with the Moran scatterplot and a permutation test',
    'Map local clusters and outliers with Local Moran\u2019s I, and explain why many tests need correcting',
  ],
  intro: [
    '**Spatial autocorrelation** is the degree to which values at nearby places resemble each other. Positive autocorrelation, the usual case, means high values sit near high values and low near low. Negative autocorrelation means neighbours tend to be different, as on a chessboard. None means the map looks like a random shuffle of its values.',
    'Before measuring it you must decide who is a neighbour, and write it down as a **spatial weights matrix**. For zones, the **rook** rule counts zones sharing an edge and the **queen** rule adds those touching at a corner; a **distance band** counts every zone whose centre is within a set distance. Weights are usually **row-standardised**, so each zone\u2019s neighbours share a total weight of 1 and their weighted sum is simply their average, the **spatial lag**.',
    '**Moran\u2019s I** compares each zone\u2019s deviation from the mean with its neighbours\u2019 deviations. It runs from about \u22121 (perfect alternation) through about 0 (random) to about +1 (smooth gradients and large patches). On the **Moran scatterplot**, each zone\u2019s standardised value is plotted against its spatial lag, and the slope of the fitted line equals I.',
    'Is an I of 0.3 meaningful? A **permutation test** shuffles the values among the zones many times and recomputes I each time. If the real I lies far out in the tail of the shuffled values, the pattern is unlikely to be chance.',
    'A single I summarises the whole map. **Local Moran\u2019s I** (LISA) splits it into a contribution from each zone, so you can map where the significant **clusters** (high among high, low among low) and **spatial outliers** (high among low, low among high) are. Testing every zone separately produces false positives, so a correction such as the **false discovery rate** is often applied.',
  ],
  tryThis: [
    'Start with mean elevation. Then try the shuffled version of the same numbers. What happens to I and to the scatterplot?',
    'Pick the checkerboard with the rook rule, then the queen rule. Why does one neighbour rule turn \u22121 into almost 0?',
    'Look at People. People clearly cluster in the valley, so why is Moran\u2019s I so close to 0? Check the town zone\u2019s neighbours.',
    'Switch from 1 km to 2 km zones on mean elevation. How do I and its significance change?',
    'Open Local Moran on mean elevation and turn the FDR correction on and off. How many zones stop being significant?',
  ],
  keyTerms: [
    { term: 'Spatial autocorrelation', def: 'The similarity of values at nearby locations, compared with locations far apart.' },
    { term: 'Spatial weights', def: 'A table saying which zones are neighbours and how much each counts.' },
    { term: 'Rook and queen', def: 'Contiguity rules: neighbours share an edge (rook) or an edge or a corner (queen).' },
    { term: 'Spatial lag', def: 'The weighted average of a zone\u2019s neighbours\u2019 values.' },
    { term: 'Moran\u2019s I', def: 'A global index of spatial autocorrelation, about \u22121 to +1.' },
    { term: 'Permutation test', def: 'A significance test that compares the statistic with its values on randomly shuffled data.' },
    { term: 'LISA', def: 'Local indicators of spatial association, such as Local Moran\u2019s I, computed for each zone.' },
  ],
  check: {
    question: 'A map of rents per neighbourhood has Moran\u2019s I = 0.62 with a pseudo p-value of 0.005. What does this mean?',
    options: ['Rents are randomly distributed', 'Expensive neighbourhoods tend to border expensive ones, and cheap ones border cheap ones', 'Expensive neighbourhoods tend to border cheap ones', '62% of neighbourhoods are expensive'],
    answer: 1,
    explain: 'A strongly positive I means similar values sit together, and p = 0.005 says that fewer than 1 in 100 shuffles of the same rents produced a value as high, so the clustering is very unlikely to be chance.',
  },
  buildsOn: ['point-patterns', 'spatial-predicates'],
};
