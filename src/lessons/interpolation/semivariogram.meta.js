export const metadata = {
  id: 'semivariogram',
  title: 'The semivariogram and kriging',
  description: 'Measure how quickly soil moisture stops being alike as samples get farther apart. Build the semivariogram from point pairs, fit nugget, sill and range, then krige a surface and map its standard error.',
  iconName: 'TrendingUp',
  minutes: 30,
};

export const lesson = {
  objectives: [
    'Build an empirical semivariogram from pairs of samples grouped by distance',
    'Read nugget, sill and range, and say what each means on the ground',
    'Fit spherical, exponential and Gaussian models and compare them',
    'Explain how kriging uses the model to set weights and why it can report its own uncertainty',
  ],
  intro: [
    'IDW assumes influence falls off with distance in a fixed way that you choose. **Geostatistics** measures it from the data instead. Take every pair of samples, note how far apart they are (the **lag**) and how different their values are. Half the squared difference is the pair\u2019s **semivariance**. Plotted against lag, all the pairs form the **variogram cloud**; averaging them in distance bins gives the **empirical semivariogram**.',
    'For most spatial data the semivariance rises with distance, because near samples are alike, then levels off once samples are too far apart to be related. Three numbers describe that shape. The **range** is the distance at which it levels off: beyond it, samples tell you nothing about each other. The **sill** is the level it reaches, roughly the overall variance of the data. The **nugget** is the jump at the very start: variation at distances shorter than the closest samples, plus measurement error.',
    'A smooth **model** is fitted to the binned points, because kriging needs a semivariance for any distance, not just the bins. The **spherical** model rises in a near-straight line and reaches the sill exactly at the range; the **exponential** approaches it gradually; the **Gaussian** starts flat, which suits very smooth surfaces such as groundwater levels.',
    '**Ordinary kriging** then chooses weights for each sample that give the smallest expected error, given the model and the sample layout. Clustered samples share their weight, and samples hidden behind closer ones can get small negative weights. Because the error is modelled, kriging also gives a **kriging variance** for every cell, which shows where the map is least certain.',
  ],
  tryThis: [
    'Click the first point on the chart, then one near 3 km. Compare how far apart the drawn pairs are and how high each point sits.',
    'Turn on the variogram cloud. Why is it so much messier than the binned points?',
    'Change the lag width from 0.2 km to 1 km. What do you gain and what do you lose?',
    'Fit each of the three models automatically. Which gives the largest nugget, and why might that be?',
    'On Kriging with it, switch to standard error. Where is the map least certain? Then set the nugget to almost the whole sill and look at the prediction.',
    'Switch to the rainfall gauges. Why is their semivariogram hard to trust?',
  ],
  keyTerms: [
    { term: 'Lag', def: 'The distance separating the two points of a pair.' },
    { term: 'Semivariance', def: 'Half the average squared difference between values a given lag apart.' },
    { term: 'Nugget', def: 'Semivariance at a lag near zero: micro-scale variation plus measurement error.' },
    { term: 'Sill', def: 'The semivariance at which the semivariogram levels off.' },
    { term: 'Range', def: 'The lag beyond which samples are no longer spatially related.' },
    { term: 'Kriging', def: 'Interpolation with weights chosen from a semivariogram model to minimise the expected error.' },
    { term: 'Kriging variance', def: 'The expected squared error of a kriged estimate, mapped for every cell.' },
  ],
  check: {
    question: 'A soil moisture semivariogram has a nugget of 2, a sill of 16 and a range of 2.2 km. What does it tell you about two samples taken 5 km apart?',
    options: ['They are strongly alike', 'They are about as different as two random samples from the area', 'Their difference is mostly measurement error', 'Nothing, because 5 km is beyond the data'],
    answer: 1,
    explain: '5 km is beyond the 2.2 km range, where the semivariance has reached the sill. At that distance knowing one sample tells you nothing extra about the other: they differ as much as any two samples picked at random.',
  },
  buildsOn: ['idw-cross-validation'],
};
