export const metadata = {
  id: 'bit-depth',
  title: 'Bit depth and data types',
  description: 'Store the Sarwan Valley elevation model in 1 to 16 bits and watch smooth slopes turn into terraces, then try each data type from Byte to Float64 and see which ones can hold 4,000 m mountains.',
  iconName: 'Binary',
  minutes: 15,
};

export const lesson = {
  objectives: [
    'Work out how many values n bits can store',
    'Relate bit depth to the smallest step a raster can record',
    'Choose a data type that fits a layer\u2019s range and precision',
    'Estimate the storage size of a raster from its cells and data type',
  ],
  intro: [
    'Every cell value is stored as a binary number. With **n bits** a cell can hold 2\u207F different values: 1 bit gives 2 (0 or 1), 8 bits give 256, 16 bits give 65,536. This is the raster\u2019s **bit depth** or **radiometric resolution**, and it limits how finely the values can vary from cell to cell.',
    'If a layer\u2019s range is squeezed into too few values, smooth surfaces become steps. The Sarwan Valley rises from about 1,200 m to nearly 4,200 m. In 8 bits, using a **scale and offset** so that 0 means the lowest point and 255 the highest, each step is about 12 m. That is fine for a picture, but slope and hillshade calculated from it show terraces.',
    'GIS software names its bit depths as **data types**. Unsigned 8-bit (Byte) holds whole numbers 0 to 255. Signed 16-bit (Int16) holds \u221232,768 to 32,767, enough for any elevation in whole metres, which is why many DEMs use it. Float32 holds decimals with about seven significant digits. The type also sets file size: a Float32 cell takes four times the space of a Byte cell.',
    'One value is usually set aside as **NoData**, meaning "no measurement here". It must be a value the real data can never take, such as \u221232,768 in an Int16 DEM. Categorical layers such as land cover need only as many values as there are classes, so a Byte is plenty.',
  ],
  tryThis: [
    'Lower the bit depth until terraces show on the valley floor. How many metres is each step then?',
    'Find the smallest bit depth at which the step is less than 1 m.',
    'In the data types view, choose Byte. Why does almost the whole valley turn the same colour?',
    'How much larger is the same DEM stored as Float64 rather than Int16? Is the extra precision useful for elevations?',
  ],
  keyTerms: [
    { term: 'Bit', def: 'A binary digit, 0 or 1. n bits can represent 2\u207F values.' },
    { term: 'Bit depth (radiometric resolution)', def: 'The number of bits used per cell, which sets how many distinct values a cell can hold.' },
    { term: 'Data type', def: 'How cell values are stored: integer or floating point, signed or unsigned, and how many bits.' },
    { term: 'Scale and offset', def: 'Stored value \u00D7 scale + offset = real value. Lets a small integer type hold a wider or finer range.' },
    { term: 'Quantisation', def: 'Rounding continuous values to the nearest storable level.' },
    { term: 'NoData', def: 'A reserved value meaning that a cell has no valid measurement.' },
  ],
  check: {
    question: 'A land-cover map has 12 classes and needs one NoData value. What is the smallest standard data type that fits?',
    options: ['1-bit', 'Byte (8-bit unsigned)', 'Int16', 'Float32'],
    answer: 1,
    explain: 'Thirteen values need at least 4 bits, and the smallest standard data type with that many is the 8-bit Byte, which holds 256 values. Int16 and Float32 would work but take two and four times the space.',
  },
  buildsOn: ['vector-vs-raster', 'rasterization'],
};
