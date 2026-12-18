export const metadata = {
  id: 'accuracy-assessment',
  title: 'Accuracy assessment',
  description: 'How good is the land cover map? Check it against reference points, build an error matrix, read user\u2019s and producer\u2019s accuracy, and repeat the sample 200 times to see how far an estimate can stray from the truth.',
  iconName: 'ClipboardCheck',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Build and read an error (confusion) matrix',
    'Calculate overall, user\u2019s and producer\u2019s accuracy and relate them to commission and omission errors',
    'Compare simple random and stratified random sampling designs',
    'Report accuracy with a confidence interval and explain why sample size matters',
  ],
  intro: [
    'Every classified map contains errors. An **accuracy assessment** estimates how many and of what kind by comparing the map with **reference data**, usually a sample of points whose true class is found from fieldwork or sharper imagery.',
    'The results go into an **error matrix**: rows for what the map says, columns for what the reference says. The diagonal counts agreements. **Overall accuracy** is the share on the diagonal. **User\u2019s accuracy** reads along a row: when the map says forest, how often is it forest? Its complement is the **commission error**. **Producer\u2019s accuracy** reads down a column: how much of the real forest did the map find? Its complement is the **omission error**.',
    'The sample design matters. A **simple random** sample puts few points in rare classes. A **stratified random** sample draws points separately from each map class, so every class is tested; the counts are then weighted by each class\u2019s share of the map.',
    'A sample gives an estimate, not the truth, so report a **confidence interval** with it. In this lab you can do what real projects cannot: check every pixel and see how close each estimate comes.',
  ],
  tryThis: [
    'With 200 random points, read the user\u2019s and producer\u2019s accuracy for settlement. How many settlement points did you get?',
    'Switch to a stratified sample. What happens to the settlement row?',
    'Press Repeat 200 times at 50 points and again at 600. How does the spread of estimates change?',
    'Compare the minimum distance and maximum likelihood maps. Which classes does each confuse?',
    'Turn on every error. Where do the errors cluster, and why?',
  ],
  keyTerms: [
    { term: 'Error matrix', def: 'A table comparing map classes (rows) with reference classes (columns) at sample locations; also called a confusion matrix.' },
    { term: 'Overall accuracy', def: 'The share of sample points where the map and the reference agree.' },
    { term: 'User\u2019s accuracy', def: 'Of the points the map gives a class, the share that really are that class; 1 minus the commission error.' },
    { term: 'Producer\u2019s accuracy', def: 'Of the points that really are a class, the share the map got right; 1 minus the omission error.' },
    { term: 'Stratified random sample', def: 'A sample drawn separately within each class (stratum), so that every class is represented.' },
  ],
  check: {
    question: 'A map\u2019s forest class has a producer\u2019s accuracy of 98% and a user\u2019s accuracy of 75%. What does that mean?',
    options: [
      'The map misses a lot of real forest',
      'The map finds nearly all real forest, but a quarter of what it calls forest is something else',
      'The map is 98% accurate overall',
      'The reference data are wrong for a quarter of the forest',
    ],
    answer: 1,
    explain: 'High producer\u2019s accuracy means little omission: almost all real forest is mapped as forest. Low user\u2019s accuracy means high commission: other covers have been labelled forest too.',
  },
  buildsOn: ['image-classification'],
};
