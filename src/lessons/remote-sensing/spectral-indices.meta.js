export const metadata = {
  id: 'spectral-indices',
  title: 'Spectral indices: NDVI, NDWI, NDSI and NDBI',
  description: 'Combine two bands into one number that highlights vegetation, water, snow or built-up land. Set thresholds, see what each index confuses, and find out why ratios work better than single bands on shaded mountain slopes.',
  iconName: 'Leaf',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Calculate a normalised difference index from two bands',
    'Explain what NDVI, NDWI, NDSI and NDBI measure and why',
    'Choose a threshold and describe what it misses and what it wrongly includes',
    'Explain why band ratios reduce the effect of topographic shading',
  ],
  intro: [
    'A **spectral index** combines bands into a single value that responds strongly to one kind of surface. Most are **normalised differences**: (A \u2212 B) \u00f7 (A + B), where A is a band in which the target is bright and B one in which it is dark. The result always lies between \u22121 and +1.',
    'The best known is the **NDVI**, which uses near infrared and red, the two sides of the vegetation red edge. Swap in other bands and the same formula maps water (**NDWI**, green and near infrared), snow (**NDSI**, green and shortwave infrared) or built-up land (**NDBI**, shortwave and near infrared).',
    'Turning an index into a map means choosing a **threshold**. Every threshold misses some of the target and includes some of everything else; looking at each land cover\u2019s range of values shows where the overlaps are.',
    'Indices have a second strength. Shade darkens every band by about the same factor, and a ratio divides that factor out, so an index varies much less across sunny and shaded slopes than any single band does.',
  ],
  tryThis: [
    'With NDVI at 0.3, which land covers are wrongly included, and why are they mostly river pixels?',
    'Switch to NDWI with a threshold of 0. Where does the snow end up?',
    'Use NDSI at 0.4. Which land cover besides snow scores high, and how could you separate the two?',
    'Try NDBI and raise the threshold until the false alarms stop. How much of the town is left?',
    'On the second tab, compare the near-infrared band and NDVI across a ridge, then read the two correlations.',
  ],
  keyTerms: [
    { term: 'Spectral index', def: 'A value calculated from two or more bands to highlight one kind of surface.' },
    { term: 'NDVI', def: '(NIR \u2212 Red) \u00f7 (NIR + Red); high for green vegetation.' },
    { term: 'NDWI', def: '(Green \u2212 NIR) \u00f7 (Green + NIR); above zero for open water (McFeeters, 1996).' },
    { term: 'NDSI', def: '(Green \u2212 SWIR) \u00f7 (Green + SWIR); high for snow. The same formula is also called MNDWI when used for water.' },
    { term: 'Threshold', def: 'The cut-off value above which a pixel is mapped as the target.' },
  ],
  check: {
    question: 'A forest covers both sides of a ridge. In the near-infrared band the shaded side is much darker, but its NDVI is almost the same as the sunny side. Why?',
    options: [
      'The shaded forest is a different species',
      'Shading reduces red and near infrared by about the same factor, and the ratio cancels it',
      'NDVI ignores the near-infrared band',
      'Shaded pixels are removed before NDVI is calculated',
    ],
    answer: 1,
    explain: 'Less light reaches the shaded slope, so both bands drop by roughly the same proportion. NDVI is a ratio of their difference to their sum, so the common factor divides out.',
  },
  buildsOn: ['em-spectrum', 'local-focal-zonal'],
};
