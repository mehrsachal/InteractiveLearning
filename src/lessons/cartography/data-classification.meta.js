export const metadata = {
  id: 'data-classification',
  title: 'Classifying data for choropleth maps',
  description: 'Group 60 districts into classes with equal intervals, quantiles, natural breaks and standard deviations. Watch the same data tell different stories, and measure how well each set of breaks fits.',
  iconName: 'ChartColumn',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Explain why choropleth maps usually group values into classes',
    'Compute equal interval, quantile, natural breaks and standard deviation classes',
    'Judge a classification with its histogram, class counts and goodness of variance fit',
    'Choose a method that suits the shape of the data and the purpose of the map',
  ],
  intro: [
    'A **choropleth map** shades each area by a value. Readers can tell apart only a handful of shades, so the values are usually grouped into **classes**, typically three to seven. Where the class breaks go changes what the map says: the same numbers can make a region look uniform or sharply divided.',
    '**Equal interval** splits the range from minimum to maximum into equal steps. **Quantile** classes each hold the same number of areas. **Natural breaks**, after George Jenks, place the breaks to make each class as uniform as possible; the exact version, Fisher\u2019s algorithm, finds the grouping with the smallest total squared deviation from the class means. **Standard deviation** classes are measured outward from the mean in steps of one or half a standard deviation, and are shown with a diverging colour scheme.',
    'No method is right for every dataset. Equal intervals suit data spread evenly over their range and make maps with the same range easy to compare. Quantiles suit ranking (which districts are in the top fifth) but can split near-identical values and lump very different ones. Natural breaks suit data with clear groups. Standard deviation classes suit roughly bell-shaped data when the story is "above or below average".',
    'The **goodness of variance fit** (GVF) measures how uniform the classes are: one minus the within-class squared deviations divided by the total. It rewards breaks that follow gaps in the data, but a high GVF does not guarantee a useful map, as heavily skewed data show. Always look at the histogram before choosing, and say in the legend which method you used.',
  ],
  tryThis: [
    'With Population density and 5 classes, compare equal interval and quantile. How many districts share the lightest colour in each?',
    'Turn on the side-by-side view. Which method makes the valley look most densely settled? Which looks emptiest?',
    'Switch to Mean elevation. Why do all four methods now give similar maps and fit values?',
    'Try standard deviation classes on Forest cover, then on Population density. Where does the diverging scheme make sense?',
    'Turn on the log scale for population density. Where would you put the breaks by eye?',
  ],
  keyTerms: [
    { term: 'Choropleth map', def: 'A map that shades areas such as districts according to a value measured for each area.' },
    { term: 'Class break', def: 'A boundary value between two classes of a classified map.' },
    { term: 'Equal interval', def: 'Classes that each span the same range of values.' },
    { term: 'Quantile', def: 'Classes that each contain the same number of areas.' },
    { term: 'Natural breaks (Jenks)', def: 'Classes placed so that values within each class are as similar as possible.' },
    { term: 'Goodness of variance fit', def: 'One minus the squared deviations within classes divided by the total squared deviation; 1 is a perfect fit.' },
  ],
  check: {
    question: 'District incomes are strongly skewed: most districts are poor and a few are very rich. A five-class quantile map is made. What is the main risk?',
    options: [
      'Most districts end up in the lowest class',
      'Some classes are empty',
      'The top class lumps moderately well-off districts together with the very richest',
      'The breaks cannot be computed for skewed data',
    ],
    answer: 2,
    explain: 'Quantiles always fill every class with the same number of districts, so the long tail of very high values is squeezed into the top class with ordinary ones. Equal intervals would instead put most districts in the lowest class.',
  },
  buildsOn: ['visual-variables', 'maup'],
};
