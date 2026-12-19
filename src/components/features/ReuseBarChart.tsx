'use client';

import { Card } from '@/components/ui';
import { computeBarHeightPercent } from '@/lib/utils/charts';

export interface MonthlyReusePoint {
  month: string;
  label: string;
  count: number;
}

export interface ReuseBarChartProps {
  series: readonly MonthlyReusePoint[];
}

/**
 * Accessible 6-month vertical bar chart matching PDF page 8.
 * Current month bar is persimmon; prior months are ink.
 */
export function ReuseBarChart({ series }: ReuseBarChartProps) {
  const maxCount = Math.max(1, ...series.map((point) => point.count));
  const hasAnyReuse = series.some((point) => point.count > 0);

  return (
    <Card
      surface="paper"
      radius="panel"
      className="flex h-full flex-col justify-between p-6 sm:p-8"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
          Items reused
        </h2>
        <span className="font-sans text-xs font-medium text-mute">Last 6 months</span>
      </div>

      {/* Screen-reader data table alternative */}
      <table className="sr-only">
        <caption>Monthly items reused over the last 6 months</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Items reused</th>
          </tr>
        </thead>
        <tbody>
          {series.map((point) => (
            <tr key={point.month}>
              <td>{point.label}</td>
              <td>{point.count}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {hasAnyReuse ? (
        <div
          aria-hidden="true"
          className="mt-8 grid h-[170px] grid-cols-6 items-end gap-3 sm:gap-4"
        >
          {series.map((point, idx) => {
            const isCurrent = idx === series.length - 1;
            const heightPct = computeBarHeightPercent(point.count, maxCount);
            return (
              <div
                key={point.month}
                className="flex h-full flex-col items-center justify-end gap-2"
              >
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={
                      isCurrent
                        ? 'w-full rounded-t-[12px] bg-persimmon transition-all duration-500'
                        : 'w-full rounded-t-[12px] bg-ink transition-all duration-500'
                    }
                    style={{
                      height: point.count > 0 ? `${heightPct}%` : '6px',
                      opacity: point.count > 0 ? 1 : 0.14,
                    }}
                    title={`${point.label}: ${point.count}`}
                  />
                </div>
                <span className="font-sans text-xs font-medium text-mute">{point.label}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 flex h-[150px] flex-col items-center justify-center rounded-card border border-dashed border-sand bg-bone/50 px-4 text-center">
          <p className="font-sans text-sm text-mute">
            Your reuse trend will appear here after your first confirmed handover.
          </p>
        </div>
      )}
    </Card>
  );
}
