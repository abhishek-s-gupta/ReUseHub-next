'use client';

import Link from 'next/link';
import { ArrowRight, Info } from 'lucide-react';
import { Card, CountUp, getButtonClasses, Tag } from '@/components/ui';
import type { CampusImpactData } from '@/lib/queries/impact';
import { computeDepartmentBarPercent, computeDonutSegments } from '@/lib/utils/charts';
import { formatInr } from '@/lib/utils/impact-metrics';

export interface ImpactChartsProps {
  data: CampusImpactData;
}

const DONUT_RADIUS = 56;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

/**
 * Editorial 3-card impact dashboard matching PDF page 9:
 *   1. Pine card: By department horizontal bars
 *   2. Butter card: By category SVG donut chart
 *   3. Persimmon card (ink text): Campus total count-up + personal total
 */
export function ImpactCharts({ data }: ImpactChartsProps) {
  const maxDeptCount = Math.max(1, ...data.byDepartment.map((d) => d.count));
  const donutSegments = computeDonutSegments(data.byCategory, DONUT_CIRCUMFERENCE);

  return (
    <div className="mt-10 flex flex-col gap-6">
      {/* Group A: Verified Facts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Verified campus facts">
        <Card surface="paper" radius="card" className="p-6">
          <p className="font-sans text-label font-semibold uppercase text-mute">
            Items listed (fact)
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold tracking-[-0.04em] text-ink">
            <CountUp value={data.facts.itemsListed} />
          </p>
        </Card>
        <Card surface="paper" radius="card" className="p-6">
          <p className="font-sans text-label font-semibold uppercase text-mute">
            Handovers completed (fact)
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold tracking-[-0.04em] text-ink">
            <CountUp value={data.facts.handoversCompleted} />
          </p>
        </Card>
        <Card surface="paper" radius="card" className="p-6">
          <p className="font-sans text-label font-semibold uppercase text-mute">
            Active members (fact)
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold tracking-[-0.04em] text-ink">
            <CountUp value={data.facts.activeMembers} />
          </p>
        </Card>
      </div>

      {/* Group B: Clearly Labelled Estimate */}
      <Card
        surface="butter"
        radius="panel"
        className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Tag variant="ink">Estimate</Tag>
            <span
              title="Formula: sum of default category replacement values (INR) for every completed handover."
              className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-ink"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sum of category replacement values</span>
            </span>
          </div>
          <p className="mt-3 font-display text-[clamp(36px,4.5vw,52px)] font-extrabold leading-none tracking-[-0.04em] text-ink">
            {formatInr(data.estimatedSavingsInr)}
          </p>
          <p className="mt-1.5 font-sans text-sm text-ink">
            Estimated replacement money saved across completed handovers.
          </p>
        </div>

        <Link
          href="/impact/method"
          className={getButtonClasses({ variant: 'dark', size: 'sm', className: 'w-fit shrink-0' })}
        >
          <span>How we count</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 1. By department — Pine card */}
        <Card
          surface="pine"
          radius="panel"
          className="flex min-h-[340px] flex-col justify-between p-7 sm:p-9"
        >
          <div>
            <h2 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-[-0.03em] text-paper">
              By department
            </h2>

            {/* Accessible table alternative */}
            <table className="sr-only">
              <caption>Reused items by department</caption>
              <thead>
                <tr>
                  <th scope="col">Department</th>
                  <th scope="col">Items reused</th>
                </tr>
              </thead>
              <tbody>
                {data.byDepartment.map((dept) => (
                  <tr key={dept.name}>
                    <td>{dept.name}</td>
                    <td>{dept.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {data.byDepartment.length > 0 ? (
              <ul className="mt-7 flex flex-col gap-5" aria-hidden="true">
                {data.byDepartment.map((dept, idx) => {
                  const widthPct = computeDepartmentBarPercent(dept.count, maxDeptCount);
                  return (
                    <li key={dept.name}>
                      <div className="mb-1.5 flex items-center justify-between font-sans text-sm font-semibold text-paper">
                        <span>{dept.name}</span>
                        <span>{dept.count}</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-paper/15">
                        <div
                          className={
                            idx === 0
                              ? 'h-full rounded-full bg-persimmon transition-all duration-700'
                              : 'h-full rounded-full bg-butter transition-all duration-700'
                          }
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-8 font-sans text-sm leading-relaxed text-paper/75">
                Department totals appear here as campus handovers are confirmed.
              </p>
            )}
          </div>
        </Card>

        {/* 2. By category — Butter card */}
        <Card
          surface="butter"
          radius="panel"
          className="flex min-h-[340px] flex-col justify-between p-7 sm:p-9"
        >
          <h2 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
            By category
          </h2>

          {/* Accessible table alternative */}
          <table className="sr-only">
            <caption>Reused items by category</caption>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Items reused</th>
              </tr>
            </thead>
            <tbody>
              {data.byCategory.map((cat) => (
                <tr key={cat.name}>
                  <td>{cat.name}</td>
                  <td>{cat.count}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {donutSegments.length > 0 ? (
            <>
              <div className="my-6 flex items-center justify-center" aria-hidden="true">
                <svg viewBox="0 0 160 160" className="h-[176px] w-[176px] -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r={DONUT_RADIUS}
                    fill="none"
                    stroke="rgba(22, 19, 15, 0.1)"
                    strokeWidth="22"
                  />
                  {donutSegments.map((segment) => (
                    <circle
                      key={segment.name}
                      cx="80"
                      cy="80"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth="22"
                      strokeDasharray={segment.dashArray}
                      strokeDashoffset={segment.dashOffset}
                    />
                  ))}
                </svg>
              </div>

              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 font-sans text-xs font-semibold text-ink">
                {donutSegments.map((segment) => (
                  <li key={segment.name} className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: segment.color }}
                    />
                    <span>
                      {segment.name} ({segment.count})
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="my-auto py-8 text-center">
              <p className="font-sans text-sm text-ink/80">
                Category breakdown appears once items complete handover.
              </p>
            </div>
          )}
        </Card>

        {/* 3. Your campus — Persimmon card (ink text per DESIGN.md) */}
        <Card
          surface="persimmon"
          radius="panel"
          className="flex min-h-[340px] flex-col justify-between p-7 sm:p-9"
        >
          <h2 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
            Your campus
          </h2>

          <div className="my-6">
            <p
              data-testid="campus-impact-total"
              className="font-display text-[clamp(64px,7vw,92px)] font-extrabold leading-none tracking-[-0.05em] text-ink"
            >
              <CountUp value={data.campusTotal} />
            </p>
            <p className="mt-3 font-sans text-sm font-medium leading-relaxed text-ink/85">
              {data.campusTotal === 1
                ? 'confirmed handover recorded on campus.'
                : 'confirmed handovers recorded on campus.'}
            </p>

            {data.isSignedIn ? (
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-pill bg-ink/10 px-3.5 py-1.5 font-sans text-xs font-bold text-ink">
                Your total: <CountUp value={data.userTotal} /> reused
              </p>
            ) : null}
          </div>

          <Link
            href={data.campusTotal === 0 ? '/list' : '/browse'}
            className={getButtonClasses({ variant: 'dark', size: 'md', className: 'w-fit' })}
          >
            <span>{data.campusTotal === 0 ? 'List an item' : 'Browse items'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </div>
    </div>
  );
}
