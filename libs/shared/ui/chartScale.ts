export type ChartSeries = {
  label: string;
  values: readonly number[];
  color?: string;
};
export function chartScale(
  series: readonly ChartSeries[],
  count: number,
  integerAxis = false,
) {
  if (!count || !series.length) return null;
  let low = 0,
    high = 0;
  for (const row of series) {
    if (row.values.length !== count) return null;
    for (const n of row.values) {
      if (!Number.isFinite(n)) return null;
      low = Math.min(low, n);
      high = Math.max(high, n);
    }
  }
  if (low === high) high = 1;
  if (integerAxis) {
    low = Math.floor(low);
    high = low + Math.ceil((high - low) / 4) * 4;
  }
  const span = high - low;
  if (!Number.isFinite(span)) return null;
  return {
    ticks: Array.from({ length: 5 }, (_, i) => high - span * (i / 4)),
    y: (n: number) => 100 * ((high - n) / span),
  };
}
export function pieSlices(values: readonly number[]) {
  if (values.some((v) => !Number.isFinite(v) || v < 0)) return null;
  const total = values.reduce((a, b) => a + b, 0);
  if (!Number.isFinite(total)) return null;
  let sum = 0;
  return {
    total,
    slices: values.map((value) => {
      const start = total ? sum / total : 0;
      sum += value;
      return { start, share: total ? value / total : 0 };
    }),
  };
}
