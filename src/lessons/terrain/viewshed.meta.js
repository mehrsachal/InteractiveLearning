export const metadata = {
  id: 'viewshed',
  title: 'Line of sight and viewsheds',
  description: 'Can Sarwan Town see Kund? Draw lines of sight across the valley, then site radio masts and map everything they can see, how many people that reaches, and where two masts overlap.',
  iconName: 'Eye',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Decide whether two points are intervisible from a profile and a sight line',
    'Explain how observer height, target height and Earth curvature change visibility',
    'Describe a viewshed as many lines of sight from one observer',
    'Use viewsheds to compare sites and combine observers',
  ],
  intro: [
    'Two points are **intervisible** if a straight line between them passes above the ground all the way. To test it, draw the terrain profile beneath the line, raise the observer and target to their heights above the ground (a person\u2019s eyes, a mast, a rooftop aerial), and check whether any point of the profile rises above the straight **sight line**.',
    'A **viewshed** repeats that test from one observer to every cell of the DEM. The result is a Boolean raster of what can be seen. Viewsheds are used to site radio masts, fire lookouts and wind turbines, and to judge how visible a new building or quarry will be. Several viewsheds can be added together into a **cumulative viewshed** that counts how many observers can see each cell.',
    'Over long distances the Earth curves away below the sight line, by about 7 m at 10 km once the bending of light in the atmosphere (**refraction**) is allowed for. In a valley a few kilometres wide that hardly matters; for coastal radar or long radio links it is essential.',
    'Viewsheds are only as good as the DEM. A bare-earth DEM has no trees or buildings, so it shows views that a forest or a row of houses would block. And height alone does not make a good site: a peak may look out over the mountains and still not see the valley floor beneath its own shoulder.',
  ],
  tryThis: [
    'With the observer at Sarwan Town and the target at Kund, where is the view blocked? Does even a 50 m mast help? Now move the observer up onto the high ground between them.',
    'Turn on the Earth\u2019s curvature. How much does the far end drop over 3 km? Over the length of the whole valley?',
    'In Viewshed, put mast A on the highest peak. How much does it see, and how many people?',
    'Find a single site that brings every village into view. Try the slope above Banda.',
    'Add mast B. Can you place it so that it covers what A misses with little overlap?',
  ],
  keyTerms: [
    { term: 'Line of sight', def: 'A straight line between an observer and a target, used to test whether one can see the other.' },
    { term: 'Intervisibility', def: 'Whether two points can see each other over the terrain.' },
    { term: 'Viewshed', def: 'The set of cells visible from an observer, usually a Boolean raster.' },
    { term: 'Cumulative viewshed', def: 'The sum of several viewsheds, counting how many observers can see each cell.' },
    { term: 'Observer offset', def: 'The height of the observer above the ground, such as a person\u2019s eye level or a mast.' },
    { term: 'Refraction', def: 'The bending of light or radio waves in the atmosphere, which lets them reach slightly beyond the geometric horizon.' },
  ],
  check: {
    question: 'A viewshed made from a bare-earth DEM shows a house to be visible from a proposed wind turbine. Why might it not really be visible?',
    options: [
      'Viewsheds ignore the height of the turbine',
      'Trees and buildings are not in a bare-earth DEM and may block the view',
      'Viewsheds only work over flat ground',
      'The house is too small to appear in the DEM',
    ],
    answer: 1,
    explain: 'A bare-earth DEM shows the ground surface only. Forests, buildings and other objects can block sight lines that the DEM says are clear. A digital surface model, which includes them, gives a more realistic answer.',
  },
  buildsOn: ['dem-contours', 'slope-aspect'],
};
