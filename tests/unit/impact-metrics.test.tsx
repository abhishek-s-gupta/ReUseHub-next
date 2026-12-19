import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ImpactCharts } from '@/components/features/ImpactCharts';
import {
  buildHandoversCsv,
  computeEstimatedSavingsInr,
  escapeCsvCell,
  formatInr,
} from '@/lib/utils/impact-metrics';

describe('Honest impact metrics formula & CSV helpers', () => {
  it('computes estimated savings strictly as sum(count * estimatedValue)', () => {
    expect(
      computeEstimatedSavingsInr([
        { count: 2, estimatedValue: 1800 },
        { count: 3, estimatedValue: 650 },
        { count: 0, estimatedValue: 1500 },
        { count: -1, estimatedValue: 1200 },
      ]),
    ).toBe(5550);
    expect(computeEstimatedSavingsInr([])).toBe(0);
  });

  it('formats INR amounts with en-IN grouping', () => {
    expect(formatInr(0)).toBe('₹0');
    expect(formatInr(12500)).toBe('₹12,500');
  });

  it('escapes CSV cells against quotes and spreadsheet formula injection', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+123')).toBe("'+123");
    expect(escapeCsvCell('Lab, "A"')).toBe('"Lab, ""A"""');

    const csv = buildHandoversCsv([
      {
        completed_date: '2026-12-19',
        category_name: 'Lab kits',
        department_name: 'ECS',
        estimated_value_inr: 1800,
      },
    ]);
    expect(csv).toBe('date,category,department,estimated_value_inr\n2026-12-19,Lab kits,ECS,1800');
  });
});

describe('ImpactCharts estimate labelling', () => {
  it('always renders the explicit Estimate label next to the estimated rupee savings and links to /impact/method', () => {
    render(
      <ImpactCharts
        data={{
          state: 'ok',
          campusTotal: 4,
          userTotal: 1,
          isSignedIn: true,
          byDepartment: [{ name: 'ECS', count: 4 }],
          byCategory: [{ name: 'Lab kits', count: 4 }],
          facts: {
            itemsListed: 12,
            handoversCompleted: 4,
            activeMembers: 25,
          },
          estimatedSavingsInr: 7200,
        }}
      />,
    );

    expect(screen.getByText('Estimate')).toBeInTheDocument();
    expect(screen.getByText('₹7,200')).toBeInTheDocument();
    expect(screen.getByText(/Items listed \(fact\)/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /how we count/i })).toHaveAttribute(
      'href',
      '/impact/method',
    );
  });
});
