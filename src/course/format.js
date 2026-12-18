// Small text helpers shared by the course pages.
export function fmtHours(mins) {
  const h = Math.max(0.5, Math.round(mins / 30) / 2);
  return `about ${h} ${h === 1 ? 'hour' : 'hours'}`;
}
