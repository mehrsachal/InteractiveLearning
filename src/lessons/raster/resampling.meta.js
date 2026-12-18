export const metadata = {
  id: 'resampling',
  title: 'Resampling',
  description: 'Regrid land cover, elevation and a satellite band around Sarwan town to new cell sizes and a rotated grid with nearest neighbour, bilinear, cubic, majority and average, and catch bilinear inventing land-cover classes that are not there.',
  iconName: 'Scaling',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Explain why resampling happens whenever a raster is reprojected, aligned or resized',
    'Describe how nearest neighbour, bilinear and cubic convolution pick a new value',
    'Choose majority or nearest neighbour for categorical data and bilinear, cubic or average for continuous data',
    'Recognise the artefacts each method creates',
  ],
  intro: [
    'Whenever a raster is reprojected, lined up with another raster, or given a new cell size, its cells no longer sit where the old ones did. Each new cell must take a value from the old cells around it. This is **resampling**, and the method you choose changes the data, not just its appearance.',
    '**Nearest neighbour** copies the value of whichever old cell contains the new cell\u2019s centre. It never invents a value, so it is the safe choice for **categorical** data such as land cover or soil type, but it makes blocky, slightly shifted edges. **Bilinear** interpolation takes a distance-weighted average of the four nearest cell centres, giving smooth surfaces. **Cubic convolution** uses sixteen cells and keeps edges sharper, but it can overshoot, giving values higher or lower than any of its neighbours.',
    'When the new cells are much larger than the old, a better choice is to look at every old cell inside the new one: the **majority** (mode) for categories, or the **average** for continuous values such as elevation or rainfall.',
    'The classic mistake is to use bilinear or cubic on categories. Land-cover codes are labels, not amounts. Halfway between Water (0) and Cropland (2) is 1, which here means Settlement, so a riverbank can sprout houses that are not there.',
  ],
  tryThis: [
    'Resample land cover to 320 m with nearest neighbour, then majority. Compare the water share with the input. Then try average and watch the river.',
    'Choose bilinear on land cover. Click an output cell outlined in red and read which input cells it averaged.',
    'Rotate the grid by 30° as if reprojecting. What happens to straight class boundaries with nearest neighbour?',
    'On near-infrared reflectance at 50 m, compare bilinear and cubic. Where do the impossible negative values appear, and why there?',
  ],
  keyTerms: [
    { term: 'Resampling', def: 'Working out cell values for a new grid from the values of an existing one.' },
    { term: 'Nearest neighbour', def: 'Each new cell takes the value of the old cell containing its centre. Never creates new values.' },
    { term: 'Bilinear interpolation', def: 'A distance-weighted average of the four nearest old cell centres.' },
    { term: 'Cubic convolution', def: 'A smooth weighted fit through the sixteen nearest old cells. Sharper than bilinear, but can overshoot.' },
    { term: 'Majority (mode)', def: 'The most common old value inside a new, larger cell. Suited to categories.' },
    { term: 'Categorical data', def: 'Values that are labels (classes), so arithmetic on them is meaningless.' },
    { term: 'Continuous data', def: 'Values that are measurements varying smoothly, such as elevation or temperature.' },
  ],
  check: {
    question: 'You must reproject a soil-type raster to UTM. Which resampling method should you use?',
    options: ['Bilinear', 'Cubic convolution', 'Nearest neighbour', 'Average'],
    answer: 2,
    explain: 'Soil type is categorical. Nearest neighbour (or majority when making cells much larger) keeps only codes that exist; the averaging methods would create codes that mean a different soil, or nothing at all.',
  },
  buildsOn: ['rasterization', 'bit-depth', 'utm-zones'],
};
