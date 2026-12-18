export const metadata = {
  id: 'color-schemes',
  title: 'Colour schemes and colour vision',
  description: 'Match sequential, diverging and qualitative colour schemes to the data, trace each scheme\u2019s lightness, and see the map as readers with colour vision deficiencies or a greyscale printer would.',
  iconName: 'Palette',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Choose a sequential, diverging or qualitative colour scheme from the kind of data',
    'Explain why lightness, not hue, carries order on a map',
    'Recognise the problems with rainbow colour schemes',
    'Check a map for readers with colour vision deficiencies and for greyscale printing',
  ],
  intro: [
    'Colour is the visual variable mapmakers reach for first, and the one most often misused. Cynthia Brewer\u2019s widely used advice sorts colour schemes into three kinds, matched to three kinds of data. **Sequential** schemes run from light to dark, usually in one or two hues, for amounts that go from low to high. **Diverging** schemes join two sequential schemes at a light neutral colour, for data with a meaningful middle such as zero change or the average. **Qualitative** schemes use different hues of similar lightness, for categories with no order.',
    'Order comes from **lightness**. Readers see darker as more without reading the legend, but they do not see any natural order in hues: green is not more than orange. The rainbow scheme fails on both counts. Its lightness rises from dark blue to bright yellow and falls again to red, which creates false boundaries and a bright band that looks important, and some of its neighbouring hues look alike to many readers. Perceptually uniform schemes such as viridis change lightness steadily from one end to the other.',
    'Many readers do not see colour as the mapmaker does. About one man in twelve and one woman in two hundred of northern European ancestry has a red-green colour vision deficiency, so red and green classes side by side can look the same. Maps are also printed in greyscale and shown on poor projectors. A scheme whose lightness changes steadily survives all of these; one that relies only on hue does not.',
    'Colour differences can be measured. In the CIE L*a*b* colour space, distance (\u0394E) roughly follows how different two colours look; a \u0394E of about 2 is just noticeable, and map classes need much more than that to be told apart at a glance.',
  ],
  tryThis: [
    'Map Mean elevation with Blues, then with Rainbow. Look at the lightness chart for each.',
    'Keep Rainbow and switch the view to Deuteranopia. Which neighbouring classes merge?',
    'Map Forest compared with the valley using Brown-teal, then turn off "Put the neutral colour at zero" and try 4 or 6 classes.',
    'Map Main land cover with Blues. What does the map wrongly suggest about bare rock and forest?',
    'Switch Main land cover to Conventional land cover and view it in greyscale. Which categories become hard to tell apart?',
  ],
  keyTerms: [
    { term: 'Sequential scheme', def: 'Colours that run from light to dark, for ordered data from low to high.' },
    { term: 'Diverging scheme', def: 'Two sequential schemes joined at a neutral middle colour, for data with a meaningful midpoint.' },
    { term: 'Qualitative scheme', def: 'Distinct hues of similar lightness, for categories without order.' },
    { term: 'Lightness (L*)', def: 'How light a colour looks, from 0 (black) to 100 (white) in the CIE L*a*b* colour space.' },
    { term: 'Colour vision deficiency', def: 'Reduced ability to tell some colours apart, most often red from green.' },
    { term: '\u0394E', def: 'The distance between two colours in L*a*b* space, a rough measure of how different they look.' },
  ],
  check: {
    question: 'You are mapping the percentage change in population between two censuses, from \u221218% to +35%. Which scheme fits best?',
    options: [
      'A single-hue sequential scheme from \u221218% to +35%',
      'A diverging scheme with its neutral colour at 0%',
      'A rainbow scheme, so every class looks different',
      'A qualitative scheme with one hue per class',
    ],
    answer: 1,
    explain: 'Zero change is a meaningful middle: districts that lost people and districts that gained are two different stories. A diverging scheme centred on 0% shows which side each district is on, and how far.',
  },
  buildsOn: ['data-classification', 'visual-variables'],
};
