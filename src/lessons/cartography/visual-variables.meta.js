export const metadata = {
  id: 'visual-variables',
  title: 'Visual variables and levels of measurement',
  description: 'Symbolise the valley\u2019s water points with size, lightness, hue, shape and orientation. See which visual variables suit categories, ranks and amounts, and which ones mislead.',
  iconName: 'PenTool',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Tell nominal, ordinal, interval and ratio data apart',
    'Name the main visual variables a map can use for point symbols',
    'Match each visual variable to the levels of measurement it can show honestly',
    'Explain why some combinations, such as size for categories, mislead readers',
  ],
  intro: [
    'Every map symbol is built from a handful of **visual variables**: the ways a mark can differ from its neighbours. Jacques Bertin listed them in 1967 as position, size, value (lightness), colour hue, shape, orientation and texture, and later cartographers added a few more such as colour saturation and transparency. Position is used up by the map itself, since a symbol has to sit where its feature is. Everything else is free for the attributes.',
    'What to use depends on the **level of measurement** of the attribute. **Nominal** data are kinds with no order, such as hand pump, tube well and spring. **Ordinal** data are ranks, such as low, raised and unsafe. **Interval** data are numbers with equal steps but no true zero, such as calendar years or temperature in \u00b0C. **Ratio** data have a true zero, so one value can be twice another, such as well depth or population. Interval and ratio together are often called numerical data.',
    'Some visual variables carry a sense of order: bigger, darker. Readers see **size** and **value** as "more" without looking at the legend, so they fit ordinal and numerical data, and size even lets readers judge how much more. Others carry no order at all: **hue**, **shape** and **orientation** say "different kind", which suits nominal data and misleads with ranked data. Using an ordered variable for categories invents a ranking; using an unordered one for amounts hides it.',
    'Variables also differ in how quickly the eye picks them out. Hue is highly **selective**: one red symbol among grey ones is seen in an instant, while finding one triangle among squares takes a search. That is why hue is the usual choice when one group must stand out.',
  ],
  tryThis: [
    'Show Type with hue, then with size. What does the size map wrongly suggest about springs?',
    'Show Depth with hue. Can you tell at a glance which wells are deepest? Now try size.',
    'Show Village served with shape. How easy is it to pick out every water point for one village?',
    'Turn on a second attribute: Type with hue and Depth with size. Can you read both at once?',
    'In the second tab, choose a visual variable for each job and check the feedback.',
  ],
  keyTerms: [
    { term: 'Visual variable', def: 'A property of a map symbol that can vary to show data: position, size, value, hue, shape, orientation, texture and others.' },
    { term: 'Nominal data', def: 'Categories with no order, such as land use type or water point type.' },
    { term: 'Ordinal data', def: 'Ranked categories, such as low, medium and high.' },
    { term: 'Interval data', def: 'Numbers with equal steps but no true zero, so ratios are meaningless (calendar years, \u00b0C).' },
    { term: 'Ratio data', def: 'Numbers with a true zero, so one value can be a multiple of another (depth, population, rainfall).' },
    { term: 'Selective', def: 'A visual variable that lets the eye pick out all symbols of one kind at a glance, such as hue.' },
  ],
  check: {
    question: 'You must map land ownership (government, private, community) for a black-and-white report. Which visual variable is the best choice?',
    options: ['Size', 'Value (lightness)', 'Shape or texture', 'Colour hue'],
    answer: 2,
    explain: 'Ownership is nominal, so it needs a variable without order. Hue would be ideal but is lost in black and white; shape for points or texture for areas separates the kinds without suggesting that one is more than another.',
  },
  buildsOn: ['vector-vs-raster', 'attribute-tables'],
};
