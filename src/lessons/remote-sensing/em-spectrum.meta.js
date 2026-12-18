export const metadata = {
  id: 'em-spectrum',
  title: 'The spectrum and spectral signatures',
  description: 'Follow sunlight through the atmosphere to the ground and back to a satellite. See where the atmosphere lets energy through, why sensors put their bands there, and how water, plants, rock and snow each reflect light in their own way.',
  iconName: 'Rainbow',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Name the regions of the electromagnetic spectrum used in remote sensing',
    'Explain atmospheric windows and why sensor bands are placed in them',
    'Use Wien\u2019s law to explain why the Sun and the Earth are measured at different wavelengths',
    'Read the spectral signatures of water, vegetation, bare ground and snow',
  ],
  intro: [
    'Most satellite images record **reflected sunlight**. Energy leaves the Sun, crosses the atmosphere, bounces off the ground and crosses the atmosphere again before it reaches the sensor. Each step leaves a mark.',
    'The atmosphere is not equally clear at all wavelengths. Air and haze **scatter** short blue wavelengths, and water vapour, carbon dioxide and ozone **absorb** whole bands of the infrared. The clear stretches between are **atmospheric windows**, and that is where sensors place their bands.',
    'Everything warm also **emits** energy. **Wien\u2019s law** says a body\u2019s emission peaks at 2,898 \u00f7 T micrometres, where T is its temperature in kelvin. The hot Sun peaks in visible light; the cool Earth peaks near 10 \u00b5m, in the **thermal infrared**, which is why thermal bands measure surface temperature rather than reflected light.',
    'Each material reflects a different share of the light at each wavelength. Plotted against wavelength, those shares form its **spectral signature**. Signatures are what make it possible to tell land covers apart from space, and they are the basis of every lesson in this module.',
  ],
  tryThis: [
    'Move the wavelength slider to 1.4 \u00b5m and then 1.6 \u00b5m. What happens to the energy reaching the ground?',
    'Find where the Sun\u2019s and the Earth\u2019s curves peak. At what wavelength does the main source of the signal switch?',
    'On the signatures tab, compare cropland and forest in the red and near-infrared bands.',
    'Click a forest pixel on a sunny slope and another on a shaded slope. How do their dots differ?',
    'Snow and cloud both look white in true colour, but cloud stays bright in the shortwave infrared. Which band would you use to separate them?',
  ],
  keyTerms: [
    { term: 'Electromagnetic spectrum', def: 'The range of all wavelengths of electromagnetic energy, from gamma rays to radio waves.' },
    { term: 'Atmospheric window', def: 'A range of wavelengths that passes through the atmosphere with little absorption.' },
    { term: 'Wien\u2019s law', def: 'A black body\u2019s emission peaks at a wavelength of 2,898 \u00f7 T \u00b5m, with T in kelvin.' },
    { term: 'Spectral signature', def: 'How a material\u2019s reflectance changes with wavelength.' },
    { term: 'Red edge', def: 'The steep rise in vegetation reflectance between red (about 0.68 \u00b5m) and near infrared (about 0.75 \u00b5m).' },
  ],
  check: {
    question: 'Why do Earth observation sensors rarely have bands centred on 1.4 \u00b5m or 1.9 \u00b5m?',
    options: [
      'Plants reflect nothing there',
      'Water vapour in the atmosphere absorbs almost all the energy at those wavelengths',
      'The Sun emits no energy beyond 1 \u00b5m',
      'Those wavelengths are only used for thermal sensing',
    ],
    answer: 1,
    explain: 'Both are strong water vapour absorption bands, so little sunlight reaches the ground or gets back to the sensor. Landsat\u2019s cirrus band uses this on purpose, to see only high cloud above most of the water vapour.',
  },
  buildsOn: ['vector-vs-raster', 'bit-depth'],
};
