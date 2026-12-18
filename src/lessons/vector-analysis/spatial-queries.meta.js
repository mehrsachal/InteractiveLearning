export const metadata = {
  id: 'spatial-queries',
  title: 'Select by location',
  description: 'Find the broken hand pumps near the road, the shallow wells in cropland and the water points around Kund by combining attribute and location queries, then build a selection set step by step.',
  iconName: 'Search',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Tell an attribute query from a location (spatial) query',
    'Select features within a distance of other features, or inside a zone',
    'Combine queries with AND and OR, and with selection methods such as add to and select from current selection',
    'Read the same query written as SQL with spatial functions',
  ],
  intro: [
    'An attribute query asks **what** a feature is: status = \u2019Broken\u2019. A **location query**, also called a spatial query or select by location, asks **where** it is compared with other data: within 1 km of the main road, inside the cropland, on the far side of the river. Most real questions need both. A repair crew driving the valley road wants the broken pumps that are near the road, not every broken pump and not every pump near the road.',
    'A location query always has three parts: the **target layer** whose features you want to select (here, the water points), the **relationship** to test (within a distance of, intersects, contains and so on), and the **selecting features** it is tested against (the road, the river, a village, a land cover class). The relationships themselves are the subject of the next lesson.',
    'Queries are combined in two ways. Inside one query, conditions join with **AND** (both must be true, so the result shrinks) or **OR** (either may be true, so it grows). Across several steps, desktop GIS keeps a **selection set** and offers selection methods: a **new selection** replaces it, **add to** is an OR with what you had, **remove from** takes features out, and **select from current selection** is an AND. Building a selection in steps is often clearer than writing one long expression, and lets you check the count after each step.',
    'In a spatial database the same question is one line of SQL. Functions such as ST_DWithin (within a distance) and ST_Intersects do the location part, and the WHERE clause holds the attribute part. The lab writes out the SQL for whatever you build, using the PostGIS function names.',
  ],
  tryThis: [
    'A repair crew will drive the main road. Find every broken water point within 1,000 m of it. How many are there?',
    'Find the water points that sit on cropland and have nitrate above 50 mg/L, the World Health Organization guideline value. What do they have in common?',
    'Build the same selection two ways: once with AND in a single query, once with a new selection followed by select from current selection. Do the counts agree?',
    'Plan a field visit: select the water points within 800 m of Kund, then add those within 800 m of Gali Bala.',
  ],
  keyTerms: [
    { term: 'Attribute query', def: 'A selection based on the values in the attribute table.' },
    { term: 'Location query', def: 'A selection based on the spatial relationship between features and other data. Also called a spatial query or select by location.' },
    { term: 'Target layer', def: 'The layer whose features are being selected.' },
    { term: 'Selecting features', def: 'The features the target layer is compared with, such as a road or a zone.' },
    { term: 'Selection set', def: 'The features currently selected in a layer. Later tools often work on the selection only.' },
    { term: 'Select from current selection', def: 'A selection method that keeps only the selected features that also meet the new query, the same as AND.' },
    { term: 'ST_DWithin', def: 'A spatial SQL function that is true when two geometries are within a given distance of each other.' },
  ],
  check: {
    question: 'You select all water points within 1 km of the road. You then run status = \u2019Working\u2019 with the method remove from current selection. What is left selected?',
    options: [
      'Working water points within 1 km of the road',
      'Water points within 1 km of the road that are not working',
      'All broken water points in the valley',
      'Nothing, because the two queries cancel out',
    ],
    answer: 1,
    explain: 'Remove from current selection takes out every selected feature that matches the new query. The working ones go, so only the non-working points within 1 km of the road remain. Points further from the road were never in the selection.',
  },
  buildsOn: ['attribute-tables', 'layers-and-features'],
};
