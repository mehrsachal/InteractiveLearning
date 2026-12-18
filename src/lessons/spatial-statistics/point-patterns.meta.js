export const metadata = {
  id: 'point-patterns',
  title: 'Point pattern analysis',
  description: 'Is a set of points clustered, dispersed or random? Test random, clustered and dispersed patterns and the valley\u2019s water points with the nearest neighbour index, quadrat counts and Ripley\u2019s K, against simulated random patterns.',
  iconName: 'Circle',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Describe complete spatial randomness and why it is the baseline for point patterns',
    'Calculate and interpret the nearest neighbour index R and its z-score',
    'Use quadrat counts and the variance-to-mean ratio, and explain their dependence on quadrat size',
    'Read an L-function plot with a simulation envelope to find clustering at different distances',
  ],
  intro: [
    'Many GIS layers are just points: wells, crimes, trees, cases of a disease. The first question is usually whether they are **clustered**, **dispersed** (more evenly spaced than chance) or **random**. The yardstick is **complete spatial randomness (CSR)**: every point equally likely to fall anywhere, independently of the others.',
    'The **nearest neighbour index** (Clark and Evans, 1954) compares the average distance from each point to its nearest neighbour with the average expected under CSR for the same number of points in the same area. R below 1 means points are closer together than chance (clustered); above 1 means more evenly spaced. A z-score says whether the difference is larger than chance would produce.',
    '**Quadrat analysis** lays a grid over the area and counts points per cell. Under CSR the counts follow a Poisson distribution, whose variance equals its mean, so a **variance-to-mean ratio** well above 1 means clumping and well below 1 means evenness. The result depends heavily on the quadrat size.',
    'Both tests look at one scale. **Ripley\u2019s K** counts how many points lie within distance d of each point, for every d. Its transformed version L(d) \u2212 d sits at 0 under CSR. Comparing it with the range of many simulated random patterns, the **simulation envelope**, shows at which distances a pattern is clustered or dispersed, and handles edge effects because the simulations suffer from them too.',
    'Every test also depends on the **study area**. Points confined to a valley floor look clustered against a box that includes the mountains, whatever their arrangement within the valley.',
  ],
  tryThis: [
    'Compare R for the random, clustered and dispersed patterns. Press New pattern a few times on Random: how much does R wander?',
    'On the clustered pattern, check where the observed R falls in the histogram of 99 random patterns.',
    'Switch to Quadrats and step from 3 \u00d7 3 to 12 \u00d7 12 on the clustered pattern. When does the variance-to-mean ratio show clustering most clearly?',
    'On Ripley\u2019s K, compare the clustered and dispersed patterns. At what distance does each line leave the grey band?',
    'Test the water points. Why is the answer \u201cclustered\u201d almost guaranteed here?',
  ],
  keyTerms: [
    { term: 'Complete spatial randomness', def: 'Points placed independently and with equal probability anywhere in the study area.' },
    { term: 'Nearest neighbour index (R)', def: 'Observed mean nearest neighbour distance divided by the mean expected under complete spatial randomness.' },
    { term: 'Quadrat', def: 'One cell of a regular grid used to count points.' },
    { term: 'Variance-to-mean ratio', def: 'Variance of quadrat counts divided by their mean: about 1 for random points.' },
    { term: 'Ripley\u2019s K', def: 'A function measuring how many points lie within each distance of a typical point, compared with a random pattern.' },
    { term: 'Simulation envelope', def: 'The range of a statistic across many simulated random patterns, used as a test band.' },
    { term: 'Edge effect', def: 'Bias near the study area boundary, where neighbours outside the boundary are not counted.' },
  ],
  check: {
    question: 'Fifty wells have an observed mean nearest neighbour distance of 300 m. Under complete spatial randomness the expected mean is 600 m. What is R and what does it suggest?',
    options: ['R = 2, dispersed', 'R = 0.5, clustered', 'R = 0.5, dispersed', 'R = 300, random'],
    answer: 1,
    explain: 'R = 300 \u00f7 600 = 0.5. The wells are on average half as far from their nearest neighbour as random wells would be, so the pattern is clustered (subject to a significance test).',
  },
  buildsOn: ['voronoi-proximity', 'buffers'],
};
