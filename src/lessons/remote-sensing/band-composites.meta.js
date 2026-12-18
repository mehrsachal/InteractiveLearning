export const metadata = {
  id: 'band-composites',
  title: 'Band composites and contrast stretching',
  description: 'A screen has three colour channels and a satellite image has many bands. Choose which band goes into red, green and blue, stretch the contrast, and learn to read natural-colour and false-colour images of the valley.',
  iconName: 'Layers',
  minutes: 15,
};

export const lesson = {
  objectives: [
    'Explain how three bands are combined into one RGB composite',
    'Read natural-colour, colour-infrared and shortwave-infrared composites',
    'Use a histogram to choose a contrast stretch',
    'Explain why a percent-clip stretch usually looks better than a minimum to maximum stretch',
  ],
  intro: [
    'A screen mixes three colours of light: red, green and blue. A multispectral image has more bands than that, so to look at it you choose three bands and send one to each **colour channel**. The result is a **band composite**, often written by its band numbers, such as 4-3-2.',
    'When the red, green and blue bands go into the red, green and blue channels, you get a **natural-colour** image. Any other choice is a **false-colour** image. False colour lets you see wavelengths your eyes cannot, such as near infrared, where healthy plants are very bright.',
    'Reflectance values usually fill only a small part of the 0 to 255 range a screen can show. A **contrast stretch** maps a chosen range of values onto the full screen range. A **minimum to maximum** stretch uses the extreme values; a **percent clip** stretch ignores a small share of the darkest and brightest pixels and gives the rest more contrast.',
    'Stretching changes only how the image looks, not the data. Measurements and analysis always use the original values.',
  ],
  tryThis: [
    'Switch from natural colour to colour infrared. Which land covers change colour the most, and why are plants red?',
    'Find the snow in the shortwave infrared composite. Why is it blue rather than white?',
    'Set the stretch to none, then minimum to maximum, then percent clip. Watch the black lines on the histograms.',
    'Raise the clip to 10%. What happens to the snow and the darkest shadows?',
    'Build your own composite with bands 5, 6 and 4. What stands out?',
  ],
  keyTerms: [
    { term: 'Band composite', def: 'An image made by displaying three bands in the red, green and blue channels of a screen.' },
    { term: 'False colour', def: 'Any composite in which bands do not go into their matching screen colours.' },
    { term: 'Contrast stretch', def: 'Mapping a range of data values onto the full range of screen brightness.' },
    { term: 'Percent clip', def: 'A stretch that ignores a set share of the darkest and brightest pixels when choosing its range.' },
    { term: 'Histogram', def: 'A chart of how many pixels have each value.' },
  ],
  check: {
    question: 'In a colour-infrared (5-4-3) composite, why do healthy forests and crops look red?',
    options: [
      'Plants reflect a lot of red light',
      'The near-infrared band, where plants are very bright, is shown in the red channel',
      'The image was stretched with a percent clip',
      'Chlorophyll emits infrared heat',
    ],
    answer: 1,
    explain: 'Plants absorb red light and reflect near infrared strongly. In a 5-4-3 composite the near-infrared band drives the red channel, so plants show as red.',
  },
  buildsOn: ['em-spectrum', 'bit-depth'],
};
