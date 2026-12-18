export const metadata = {
  id: 'overlay',
  title: 'Overlay: intersect, union, erase',
  description: 'Overlay Sarwan’s parcels with flood zones and with a separately digitised crop survey. Compare intersect, union, identity, clip, erase and symmetrical difference, read the output tables, and meet the slivers.',
  iconName: 'Layers',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Predict the geometry and the attribute fields produced by each overlay operation',
    'Use intersect and a summary to answer how much of each land use lies in each zone',
    'Explain how slivers arise when layers are overlaid, and how to deal with them',
  ],
  intro: [
    'An **overlay** combines two polygon layers into a new one. Wherever boundaries cross, polygons are cut, and each piece of the output knows which features of each input it came from. This is how you answer questions that involve two kinds of zone at once: how much agricultural land lies in the high flood zone, which parcels a new road reserve cuts, what share of each district is forest.',
    'The operations differ in which pieces they keep and which fields they carry. **Intersect** keeps only the areas covered by both layers, with the fields of both. **Union** keeps everything from either layer, with nulls where a piece has no partner. **Identity** keeps all of the input layer, split by the overlay layer and labelled where they meet. **Clip** works like a cookie cutter: it keeps the input inside the overlay layer, with the input\u2019s fields only. **Erase** keeps what is outside, and **symmetrical difference** keeps the areas in one layer or the other but not both.',
    'The output of an overlay is usually followed by a calculation. Each piece gets a new area, and summing those areas by attribute gives the answer to the original question. Note that the area of a parcel in the output is not the parcel\u2019s area any more but the area of that piece of it, which is why overlay tools recalculate area fields, or should.',
    'Overlays are honest about their inputs, including their mistakes. Where two layers should share a boundary but were digitised separately, their lines run a metre or two apart, and the overlay cuts long thin **slivers** along them, each a real row in the output with a combination of attributes that does not exist on the ground. Snapping the layers to each other first, or merging small pieces into their neighbours afterwards, are the usual cures.',
  ],
  tryThis: [
    'Run Intersect with the flood zones. How much agricultural land lies in the high zone? Use the summary under the table.',
    'Switch between Intersect, Identity and Union. Which rows appear and disappear each time, and which fields become null?',
    'Compare Clip with Intersect. Same shapes, different tables: what is missing from the Clip output?',
    'Switch the overlay layer to the crop survey and run Intersect. How many rows are slivers, and which parcels do they claim to be wheat?',
  ],
  keyTerms: [
    { term: 'Overlay', def: 'Combining two layers so that the output carries the geometry and attributes of both.' },
    { term: 'Intersect', def: 'Overlay that keeps only areas common to both inputs, with the attributes of both.' },
    { term: 'Union', def: 'Overlay that keeps all areas of both inputs, split where boundaries cross.' },
    { term: 'Identity', def: 'Overlay that keeps all of the input layer, adding the attributes of the identity layer where they overlap.' },
    { term: 'Clip', def: 'Cutting an input layer to the outline of another, keeping only the input\u2019s attributes.' },
    { term: 'Erase (difference)', def: 'Removing the parts of an input layer that fall inside another layer.' },
    { term: 'Sliver polygon', def: 'A thin, spurious polygon created where nearly coincident boundaries from two layers are overlaid.' },
  ],
  check: {
    question: 'You need the area of each parcel that is NOT in any flood zone, with the parcel IDs kept. Which operation fits best?',
    options: ['Intersect', 'Clip', 'Erase', 'Union'],
    answer: 2,
    explain: 'Erase removes the parts of the parcels that fall inside the flood zones and keeps the rest with the parcels\u2019 own attributes. Intersect and clip return the parts inside the zones; union returns everything.',
  },
  buildsOn: ['buffers', 'topology', 'attribute-tables'],
};
