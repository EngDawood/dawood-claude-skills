export const HEIGHT = 200;
export const LEFT = 40;
export const TOP = 8;
const BOTTOM = 22;
export const PLOT = HEIGHT - TOP - BOTTOM;

/** Whole-number steps: requests cannot be fractions. */
const STEPS = [0, 1, 2, 3, 4, 5, 6].flatMap((power) => [1, 2, 5].map((n) => n * 10 ** power));

export function makeScale(days, width) {
  const max = Math.max(...days.map((d) => d.ok + d.errors));
  const step = STEPS.find((s) => s * 4 >= max) ?? max;
  const ceiling = Math.max(1, Math.ceil(max / step)) * step;
  const slot = (width - LEFT) / days.length;
  return {
    ...{ width, step, ceiling, slot },
    bar: Math.min(24, Math.max(1.5, slot * 0.7)),
    /** Left edge of a day. */
    x: (i) => LEFT + i * slot,
    y: (n) => TOP + PLOT * (1 - n / ceiling),
  };
}
