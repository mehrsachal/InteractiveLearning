export const metadata = {
  id: 'sensor-resolution',
  title: 'The four resolutions of a sensor',
  description: 'Spatial, spectral, radiometric and temporal resolution, each on its own tab. Coarsen the valley\u2019s pixels, swap a panchromatic band for hyperspectral ones, cut the bits per pixel and change how often a satellite passes over a cloudy field.',
  iconName: 'Satellite',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Define spatial, spectral, radiometric and temporal resolution',
    'Explain mixed pixels and why narrow features disappear at coarse resolution',
    'Show how band number and width affect the ability to tell materials apart',
    'Explain the trade-offs between pixel size, swath width and revisit time',
  ],
  intro: [
    'No sensor sees everything. Each is designed around four kinds of **resolution**, and improving one usually costs another.',
    '**Spatial resolution** is the size of the ground area one pixel covers. Smaller pixels show more detail, but a pixel that straddles two land covers records a **mixed pixel** that matches neither.',
    '**Spectral resolution** is the number and width of the bands. **Radiometric resolution** is how finely each band records brightness, set by the number of bits per pixel. **Temporal resolution** is how often the sensor images the same place, its **revisit time**.',
    'The trade-offs are physical. A sensor that covers a wide **swath** in one pass sees each place often but with large pixels; a sensor with very small pixels covers a narrow strip and must point sideways to revisit. Narrow bands collect less light, so they need larger pixels or longer exposures.',
  ],
  tryThis: [
    'Coarsen the pixels to 500 m and then 1,000 m. What happens to the river and the town?',
    'Click a pixel on a boundary between forest and grassland at 300 m. What does it contain?',
    'On the spectral tab, compare cropland and grassland with the panchromatic band, then with Landsat 8.',
    'On the radiometric tab, drop from 12 bits to 6 bits and then 4. Where does detail vanish first?',
    'On the temporal tab, try a 16-day revisit for several years of weather. How often is the maize peak missed?',
  ],
  keyTerms: [
    { term: 'Spatial resolution', def: 'The ground size of one pixel.' },
    { term: 'Spectral resolution', def: 'The number, position and width of a sensor\u2019s bands.' },
    { term: 'Radiometric resolution', def: 'How many brightness levels a sensor records, set by its bits per pixel.' },
    { term: 'Temporal resolution', def: 'How often a sensor images the same place.' },
    { term: 'Mixed pixel', def: 'A pixel that covers more than one land cover and records a blend of them.' },
    { term: 'Swath', def: 'The width of the strip of ground imaged in one pass.' },
  ],
  check: {
    question: 'You need to follow a monsoon flood that rises and falls within two weeks. Which sensor is the best first choice?',
    options: [
      'A very high-resolution satellite with a 13 km swath',
      'A sensor with a 16-day revisit and 30 m pixels',
      'A wide-swath sensor that images the area every 1 to 2 days, even with coarser pixels',
      'A hyperspectral sensor with 200 bands',
    ],
    answer: 2,
    explain: 'A short event needs frequent images, and monsoon clouds will hide many of them. A daily wide-swath sensor gives the best chance of clear views; its coarse pixels are the price of that frequency. Radar, which sees through cloud, is another good option.',
  },
  buildsOn: ['band-composites', 'resampling', 'bit-depth'],
};
