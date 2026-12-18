export const metadata = {
  id: 'topology',
  title: 'Topology: shared edges and clean networks',
  description: 'Drag a shared corner in Sarwan\u2019s parcel map with and without topology, find the slivers it leaves, then pick a snapping tolerance that repairs a road network without inventing roads.',
  iconName: 'Network',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Explain the difference between spaghetti and topological storage',
    'Find gaps, overlaps and slivers between polygons that should share boundaries',
    'Tell undershoots, overshoots and true dead ends apart in a line network',
    'Choose a snapping tolerance and explain what goes wrong if it is too small or too large',
  ],
  intro: [
    'Two neighbouring parcels share a boundary. In a **spaghetti** layer each polygon keeps its own copy of that boundary, so nothing stops the copies drifting apart when someone edits one of them. The result is a thin **gap** or **overlap** between them, often only a metre or two wide, called a **sliver**. Slivers are hard to see and cause real trouble: an area total that no longer adds up, a field of the wrong owner, or a strip of land that belongs to nobody.',
    '**Topology** records how features relate rather than only where they are. Shared corners are stored once as **nodes**, and shared boundaries once as **edges** (also called arcs), each knowing which polygon lies on its left and right. Move a node and every polygon that uses it moves with it. Modern GIS usually stores simple features and checks topology with **rules** such as "must not overlap" and "must not have gaps", but the idea is the same.',
    'Line networks need topology too. Roads only connect where they meet at a node. A road digitised a few metres short of the one it should join is an **undershoot**; one that runs past it is an **overshoot**. Both leave a **dangle**, a line end that touches nothing, and a routing tool cannot drive across the gap. Not every dangle is an error, though: a lane that stops at a school gate really is a dead end.',
    'Most clean-up tools use a **snapping tolerance** (or cluster tolerance): ends and vertices closer than this distance are moved together. Too small and errors survive. Too large and the tool joins things that were genuinely apart, inventing roads and collapsing detail. A good tolerance is larger than the digitising errors and smaller than the smallest real gap in the data.',
  ],
  tryThis: [
    'In the parcel map, choose Spaghetti, select a parcel and drag one of its corners. Watch the gap and overlap totals. Then do the same in Topological mode.',
    'Load the digitising errors. Find the smallest snapping tolerance that brings both slivers to zero.',
    'Switch to the road network. Raise the tolerance slowly. At what distance does every road join up? At what distance does the first false join appear?',
    'Why is the dangle at the school gate shown in grey and not red?',
  ],
  keyTerms: [
    { term: 'Topology', def: 'The spatial relationships between features, such as adjacency, connectivity and containment, stored or checked explicitly.' },
    { term: 'Spaghetti data', def: 'Vector data with no topology, where each feature stores its own coordinates, even along shared boundaries.' },
    { term: 'Node', def: 'A point where edges meet, or where a line starts or ends.' },
    { term: 'Edge (arc)', def: 'A line between two nodes. In a polygon topology each edge knows the polygon on its left and right.' },
    { term: 'Sliver', def: 'A thin, unintended polygon of gap or overlap between features that should share a boundary.' },
    { term: 'Undershoot', def: 'A line that stops short of the line it should meet.' },
    { term: 'Overshoot', def: 'A line that runs past the line it should end on.' },
    { term: 'Dangle', def: 'A line end not connected to any other line. Sometimes an error, sometimes a real dead end.' },
    { term: 'Snapping tolerance', def: 'The distance within which vertices or line ends are moved together during editing or clean-up.' },
  ],
  check: {
    question: 'A road network has undershoots of up to 8 m. Two separate lanes end 15 m apart and must stay unconnected. Which snapping tolerance is the best choice?',
    options: ['2 m', '10 m', '20 m', '50 m'],
    answer: 1,
    explain: 'The tolerance must be larger than the errors (8 m) so they are closed, and smaller than the smallest real gap (15 m) so the two lanes are not joined. 10 m is the only option between the two.',
  },
  buildsOn: ['geometry-primitives', 'attribute-tables'],
};
