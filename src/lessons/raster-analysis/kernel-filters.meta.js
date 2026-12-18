export const metadata = {
  id: 'kernel-filters',
  title: 'Kernels and filters',
  description: 'Slide a small grid of weights across the valley\u2019s elevation and near-infrared images. Blur, sharpen, find edges, clean up noise with a median, and design your own kernel.',
  iconName: 'Filter',
  minutes: 20,
};

export const lesson = {
  objectives: [
    'Describe convolution as a weighted sum over a moving window',
    'Work out one output cell of a 3 \u00d7 3 kernel by hand',
    'Tell smoothing, sharpening and edge-detection kernels apart by their weights',
    'Explain why a median filter removes speckle noise better than a mean filter',
  ],
  intro: [
    'A **kernel** is a small grid of weights, usually 3 \u00d7 3 or 5 \u00d7 5. To filter a raster, the kernel is centred on each cell in turn; every input value under it is multiplied by the weight on top of it, and the products are added up. That weighted sum, sometimes divided by the sum of the weights, becomes the output cell. The process is called **convolution**, and it is a focal operation with weights.',
    'The weights decide what the filter does. If they are all positive, the output is an average of the neighbourhood and the image is **smoothed**. A **Gaussian** kernel gives more weight to the centre than to the corners, so it smooths more gently than a plain mean. If the weights sum to zero, flat areas come out as zero and only change survives, so the kernel **detects edges**. The **Sobel** kernels measure change in one direction; the **Laplacian** responds to curvature. A **sharpening** kernel is the original image plus a little of its Laplacian, which makes edges stand out.',
    'Not every filter is a weighted sum. A **median** filter sorts the values in the window and keeps the middle one. A single wild value, such as a dead pixel or a speck of noise, cannot pull the median the way it pulls a mean, so median filters are the usual cure for speckle. At the edge of the raster the window runs off the grid; this lab repeats the nearest edge value, which is one of several common choices.',
  ],
  tryThis: [
    'Click a cell and check the arithmetic for the Gaussian 3 \u00d7 3 kernel. Why divide by 16?',
    'Add noise, then compare Mean 3 \u00d7 3 with Median 3 \u00d7 3. Which one keeps the ridges crisp?',
    'Run Sobel x on the elevation. Which way do blue slopes face, and which way do red ones face?',
    'Run the Laplacian on the elevation. Where are the strongest blue and red values?',
    'Make your own kernel that does nothing at all, then one that shifts the whole image by one cell.',
  ],
  keyTerms: [
    { term: 'Kernel', def: 'A small grid of weights moved across a raster in a convolution. Also called a filter or mask.' },
    { term: 'Convolution', def: 'Replacing each cell by the weighted sum of its neighbourhood, using the kernel\u2019s weights.' },
    { term: 'Low-pass filter', def: 'A smoothing filter, such as a mean or Gaussian kernel, that keeps gradual change and removes fine detail.' },
    { term: 'High-pass filter', def: 'A filter that keeps fine detail and edges and removes gradual change, such as the Laplacian.' },
    { term: 'Sobel operator', def: 'A pair of 3 \u00d7 3 kernels that estimate the rate of change across and down the grid.' },
    { term: 'Median filter', def: 'A rank filter that outputs the middle value of the window. It removes isolated noise while keeping edges.' },
  ],
  check: {
    question: 'A 3 \u00d7 3 kernel has weights that add up to zero. What will its output be over a perfectly flat area?',
    options: ['The same as the input', 'Zero', 'Nine times the input', 'NoData'],
    answer: 1,
    explain: 'Over a flat area every input value is the same, say v. The weighted sum is v times the sum of the weights, which is zero. That is why such kernels highlight only change: edges, slopes and curvature.',
  },
  buildsOn: ['local-focal-zonal', 'resampling'],
};
