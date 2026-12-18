export const metadata = {
  id: 'weighted-overlay',
  title: 'Weighted overlay and site suitability',
  description: 'Where should Sarwan build its next health post? Reclassify six factors to a common scale, weigh them, rule out the impossible, and compare the result with a strict Boolean overlay.',
  iconName: 'Target',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Reclassify layers with different units onto a common suitability scale',
    'Combine factors with weights and constraints into a suitability surface',
    'Explain how changing the weights changes the answer',
    'Contrast a weighted overlay with a Boolean (AND) overlay',
  ],
  intro: [
    'Siting questions rarely have one criterion. A new health post in the Sarwan Valley should sit on gentle ground, near a road, out of the river\u2019s flood zone, off good farmland, far from the hospital and the existing posts, and close to people. Each of those is a raster, and each is measured in different units: degrees, metres, land cover classes, head counts.',
    'The first step is to **reclassify** every factor onto the same scale, here 1 (poor) to 5 (best). That is a judgement as much as a calculation: someone has to decide that 10\u201315\u00b0 of slope is a 3 and that cropland is worse than grassland. The second step is to give each factor a **weight** that says how much it matters, with the weights adding up to 100%. The weighted overlay is then a local operation: each cell\u2019s score is the sum of weight \u00d7 factor score.',
    'Some places are simply impossible: open water, glaciers, cliffs, the river bank itself. Those are **constraints**. They are not scored low; they are removed outright, so that no amount of strength on other factors can bring them back.',
    'The older alternative is a **Boolean overlay**, which keeps only cells that pass a test on every factor. It is easy to explain but harsh: a site that is excellent on five factors and fair on one is thrown out, and nothing ranks the sites that survive. Weighted overlay lets factors trade off against each other. Because the weights are a choice, the honest way to use it is to try several and see which sites stay near the top whatever the weights. That is a simple **sensitivity analysis**.',
  ],
  tryThis: [
    'Look at each factor map in turn. Which factors favour the valley floor, and which favour places away from it?',
    'Hover over the best site and read how each factor contributes to its score.',
    'Switch between Balanced, Equal and Need first. Which site stays in the top five every time?',
    'Set the People weight to zero. Where do the best sites move, and would anyone use them?',
    'Open the Boolean view with a pass mark of 4. How many cells pass? What about a pass mark of 3?',
    'Turn off the river constraint. Which top sites change?',
  ],
  keyTerms: [
    { term: 'Suitability analysis', def: 'Rating every location for a purpose by combining the factors that make a place good or bad for it.' },
    { term: 'Reclassify', def: 'Replacing raster values with new values from a table, for example slope ranges with scores from 1 to 5.' },
    { term: 'Factor', def: 'A layer that makes a site more or less suitable by degree, such as slope or distance to a road.' },
    { term: 'Constraint', def: 'A layer that rules locations out entirely, whatever their other scores.' },
    { term: 'Weighted overlay', def: 'A suitability surface computed as the weighted sum of reclassified factors.' },
    { term: 'Boolean overlay', def: 'Combining yes-or-no layers with AND or OR, so a cell is either suitable or not.' },
    { term: 'Sensitivity analysis', def: 'Changing the inputs, such as weights, to see how much the result depends on them.' },
  ],
  check: {
    question: 'A cell is open water. It scores 5 for distance to a road and 5 for people nearby. How should a suitability model for a building treat it?',
    options: [
      'Give it a high score, since two factors are excellent',
      'Give water a score of 1 on the land cover factor and let the weights decide',
      'Exclude it as a constraint, so it cannot be chosen at all',
      'Average its score with its neighbours',
    ],
    answer: 2,
    explain: 'You cannot build on open water however good the other factors are. A low score could still be outweighed, so impossible places should be removed with a constraint before or after the weighted sum.',
  },
  buildsOn: ['local-focal-zonal', 'buffers', 'voronoi-proximity'],
};
