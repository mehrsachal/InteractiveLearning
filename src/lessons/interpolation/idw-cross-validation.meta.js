export const metadata = {
  id: 'idw-cross-validation',
  title: 'IDW and cross-validation',
  description: 'Interpolate annual rainfall from 28 rain gauges with inverse distance weighting. See each gauge\u2019s weight, tune the power and search neighbourhood, then test the surface by leaving one gauge out at a time.',
  iconName: 'Waypoints',
  minutes: 25,
};

export const lesson = {
  objectives: [
    'Explain how inverse distance weighting turns distances into weights',
    'Predict how the power and the search neighbourhood change the surface',
    'Run and read a leave-one-out cross-validation: RMSE, mean error and the scatter plot',
    'Recognise when IDW is biased and how a trend from a related variable helps',
  ],
  intro: [
    'Rain is measured at a handful of gauges, yet a water engineer wants a value for every cell. **Interpolation** estimates values at unsampled places from the samples around them. Nearly every method rests on **Tobler\u2019s first law of geography**: near things are more related than distant things.',
    '**Inverse distance weighting (IDW)** puts that law straight into a formula. The estimate is a weighted average of the gauges, and each weight is 1 / distance raised to a **power** p, scaled so the weights add up to 1. With p = 2, a gauge twice as far away counts a quarter as much. Raise p and the nearest gauge takes over; lower it and every gauge counts almost equally, so the surface flattens towards the overall average.',
    'You can also limit which gauges take part: the **nearest k**, or all within a **search radius**. That speeds things up and keeps far-off gauges out, but leaves cells empty where no gauge is in reach.',
    'How do you know whether p = 2 or p = 3 is better when you do not know the true surface? **Cross-validation**. Hide one gauge, predict it from the others, note the error, put it back and repeat for every gauge. The **root mean square error (RMSE)** says how large errors typically are, and the **mean error** shows bias: whether the method is too wet or too dry on average.',
    'IDW has a built-in limit: as a weighted average, it can never go above the highest sample or below the lowest. When the variable follows something you can map everywhere, such as rainfall following elevation, it pays to model that **trend** first and interpolate only the **residuals**.',
  ],
  tryThis: [
    'Click a high ridge with plain IDW. Compare the estimate with the true surface. Which gauges give it its value?',
    'Set the power to 6 and turn on the contours. Where do the bull\u2019s-eyes appear?',
    'Switch to a 2 km search radius. Which parts of the valley are left without a value?',
    'Open Cross-validate. Which power gives the lowest RMSE for plain IDW? Is the best power the same for the elevation trend method?',
    'Look at the mean error of the gauges above 2,800 m with plain IDW, then with the elevation trend.',
  ],
  keyTerms: [
    { term: 'Interpolation', def: 'Estimating values at unsampled locations from nearby samples.' },
    { term: 'IDW', def: 'Inverse distance weighting: a weighted average in which weights fall off with distance raised to a power.' },
    { term: 'Power (p)', def: 'The IDW exponent. Higher values give nearby samples more influence.' },
    { term: 'Exact interpolator', def: 'A method that returns the measured value at every sample point. IDW is one.' },
    { term: 'Cross-validation', def: 'Testing an interpolator by predicting each sample from the others.' },
    { term: 'RMSE', def: 'Root mean square error: the square root of the average squared error.' },
    { term: 'Residual', def: 'What is left of a value after a trend has been subtracted.' },
  ],
  check: {
    question: 'Gauge A is 1 km from a cell and gauge B is 2 km away. With IDW and power 2, using only these two gauges, what share of the weight goes to A?',
    options: ['50%', '67%', '80%', '100%'],
    answer: 2,
    explain: 'The raw weights are 1/1\u00b2 = 1 and 1/2\u00b2 = 0.25. Scaled to add up to 1, A gets 1 / 1.25 = 0.8, or 80%.',
  },
  buildsOn: ['voronoi-proximity', 'dem-contours'],
};
