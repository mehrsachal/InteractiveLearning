export const metadata = {
  id: 'image-classification',
  title: 'Image classification',
  description: 'Turn the valley image into a land cover map. Place training samples and compare minimum distance with maximum likelihood, or let k-means find clusters on its own, and watch every pixel move in feature space.',
  iconName: 'Shapes',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Explain the difference between supervised and unsupervised classification',
    'Describe how minimum distance and maximum likelihood classifiers decide',
    'Read a feature space plot and relate class clouds to the map',
    'Explain why training samples must be representative of each class',
  ],
  intro: [
    'A **classification** gives every pixel a class label, turning measurements into a map. Each pixel is a point in **feature space**, with one axis per band; pixels of the same land cover form a cloud, and classification draws boundaries between the clouds.',
    'In **supervised** classification you show the computer examples. **Training samples** are areas of known land cover; from them the classifier learns what each class looks like. A **minimum distance** classifier assigns each pixel to the class with the nearest mean. A **maximum likelihood** classifier also learns each class\u2019s spread and orientation (its covariance) and assigns the pixel to the class it most probably belongs to.',
    'In **unsupervised** classification the computer groups pixels by itself. **k-means** finds k clusters of similar pixels; an analyst then decides what each cluster is. Clusters follow spectral differences, which are not always the differences you care about.',
    'Whatever the method, the result is only as good as its inputs. Training samples must be pure and representative, covering sunny and shaded examples, vigorous and sparse vegetation. The next lesson shows how to measure how good the map is.',
  ],
  tryThis: [
    'Switch from minimum distance to maximum likelihood. Agreement rises from about 91% to 96%. Where on the map does it improve?',
    'Set the feature space to bands 4 and 5 and look at the forest and cropland clouds. Why does the nearest mean fail?',
    'Use only bands 4 and 5 for the classification. What does losing the other bands cost?',
    'Clear the settlement samples and add a few on the town. How does the confusion with rock change?',
    'Run k-means with 7 clusters and name them. Why are there two forest clusters and no cropland?',
  ],
  keyTerms: [
    { term: 'Feature space', def: 'A plot or space with one axis per band, in which each pixel is a point.' },
    { term: 'Training sample', def: 'A group of pixels of known class used to teach a supervised classifier.' },
    { term: 'Minimum distance classifier', def: 'Assigns each pixel to the class whose mean is nearest in feature space.' },
    { term: 'Maximum likelihood classifier', def: 'Models each class as a normal distribution with its own mean and covariance and picks the most probable class.' },
    { term: 'k-means', def: 'An unsupervised method that groups pixels into k clusters around repeatedly updated centres.' },
  ],
  check: {
    question: 'k-means produces two clusters that are both forest, one on sunny slopes and one on shaded slopes. What should the analyst do?',
    options: [
      'Delete one of the clusters',
      'Label both clusters as forest, since clusters are spectral groups, not land covers',
      'Run k-means again with fewer bands until there is only one forest cluster',
      'Reclassify the shaded cluster as water',
    ],
    answer: 1,
    explain: 'Unsupervised clusters often split one land cover by lighting, density or moisture. Merging them under one label is a normal part of the workflow.',
  },
  buildsOn: ['spectral-indices', 'band-composites'],
};
