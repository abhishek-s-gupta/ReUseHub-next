export interface ChartSegment {
  name: string;
  count: number;
  percentage: number;
  dashArray: string;
  dashOffset: number;
  color: string;
}

export const DONUT_PALETTE = ['#0F3D36', '#FF5A2C', '#16130F', '#675F54'] as const;

export function computeBarHeightPercent(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 0;
  return Math.max(8, Math.round((count / maxCount) * 100));
}

export function computeDepartmentBarPercent(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 0;
  return Math.max(6, Math.round((count / maxCount) * 100));
}

export function computeDonutSegments(
  buckets: readonly { name: string; count: number }[],
  circumference: number,
): ChartSegment[] {
  const positive = buckets.filter((b) => b.count > 0);
  const total = positive.reduce((sum, b) => sum + b.count, 0);
  if (total === 0) return [];

  let cumulativeOffset = 0;
  return positive.map((bucket, idx) => {
    const ratio = bucket.count / total;
    const length = ratio * circumference;
    const segment: ChartSegment = {
      name: bucket.name,
      count: bucket.count,
      percentage: Math.round(ratio * 100),
      dashArray: `${length.toFixed(2)} ${circumference.toFixed(2)}`,
      dashOffset: cumulativeOffset === 0 ? 0 : -cumulativeOffset,
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length] ?? '#16130F',
    };
    cumulativeOffset += length;
    return segment;
  });
}

export function getGreeting(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
