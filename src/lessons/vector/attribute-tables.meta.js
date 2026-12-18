export const metadata = {
  id: 'attribute-tables',
  title: 'Attribute tables and queries',
  description: 'The table behind the map: sort, select by attribute, calculate fields, summarise by group and join a tax roll to Sarwan town\u2019s land parcels, mismatched keys and all.',
  iconName: 'Table',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Explain how each row of an attribute table is linked to one feature',
    'Recognise common field types and why they matter',
    'Write a simple attribute query and read its result on the map',
    'Join a table to features by a key field, and diagnose rows that fail to join',
    'Summarise attributes by group',
  ],
  intro: [
    'Geometry says where a feature is; attributes say what it is. In a vector layer every feature has one row in an **attribute table**, and every column is a **field** with a fixed type: text, whole numbers (integer), decimal numbers (real), dates, or true and false. The type matters: "1000" stored as text sorts before "200", and you cannot add up text.',
    'The map and the table are two views of the same data. Selecting rows in the table selects features on the map and the other way round. An **attribute query** selects features by what they are, using expressions like use = \u2019Agricultural\u2019 AND area > 20000. This is the same SQL logic that sits under most GIS software and spatial databases.',
    'New fields can be **calculated** from others or from the geometry itself. Area here is not typed in; it is worked out from each parcel\u2019s coordinates. Rows can also be **summarised**: grouped by a field, counted and totalled, which is how you would answer "how much land is agricultural?"',
    'Often the data you need is in another table, such as a tax roll from the revenue office. A **join** attaches it to the features by matching a **key** field that both tables share. Joins are only as good as their keys: a parcel recorded as "P107" in one table and "P-107" in the other will not match, and its fields come back empty (null). Checking how many rows failed to join is a habit worth forming.',
  ],
  tryThis: [
    'Sort by area, largest first. Which use owns the largest parcel?',
    'Select use = Agricultural. Then add a second condition so only parcels over 20,000 m² stay selected.',
    'Turn on the tax roll join. How many parcels failed to join, and why? Fix the keys and look again.',
    'Group by owner. What share of the area does the government hold?',
  ],
  keyTerms: [
    { term: 'Attribute table', def: 'The table holding one row of descriptive data for each feature in a layer.' },
    { term: 'Field', def: 'A column in an attribute table, with a name and a data type.' },
    { term: 'Record', def: 'A row in an attribute table: all the attributes of one feature.' },
    { term: 'Attribute query', def: 'Selecting features by their attribute values, for example use = \u2019School\u2019.' },
    { term: 'Calculated field', def: 'A field whose values are worked out from other fields or from the geometry.' },
    { term: 'Join', def: 'Attaching the fields of another table to a layer by matching values in a shared key field.' },
    { term: 'Key field', def: 'A field whose values identify each record and are used to match records between tables.' },
    { term: 'Null', def: 'A missing value. Different from zero or an empty text string.' },
  ],
  check: {
    question: 'After joining a tax roll to 12 parcels, two parcels show empty tax values. What should you check first?',
    options: [
      'Whether the parcels\u2019 geometry is valid',
      'Whether the key values match exactly in both tables',
      'Whether the map projection is correct',
      'Whether the tax roll has too many columns',
    ],
    answer: 1,
    explain: 'A join matches records by key value. Different spelling, spacing, letter case or a missing hyphen stops a match, leaving the joined fields null.',
  },
  buildsOn: ['geometry-primitives', 'layers-and-features'],
};
