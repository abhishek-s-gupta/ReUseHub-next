import { describe, expect, it } from 'vitest';
import {
  computeBarHeightPercent,
  computeDepartmentBarPercent,
  computeDonutSegments,
  getGreeting,
} from '@/lib/utils/charts';

describe('chart helpers', () => {
  it('computes bar heights safely including zero max', () => {
    expect(computeBarHeightPercent(0, 10)).toBe(0);
    expect(computeBarHeightPercent(5, 0)).toBe(0);
    expect(computeBarHeightPercent(1, 100)).toBe(8); // readable minimum floor
    expect(computeBarHeightPercent(50, 100)).toBe(50);
    expect(computeDepartmentBarPercent(100, 100)).toBe(100);
  });

  it('computes donut arc segments summing to full circumference', () => {
    const circumference = 2 * Math.PI * 56;
    expect(computeDonutSegments([], circumference)).toEqual([]);
    expect(computeDonutSegments([{ name: 'Empty', count: 0 }], circumference)).toEqual([]);

    const segments = computeDonutSegments(
      [
        { name: 'Electronics', count: 3 },
        { name: 'Books', count: 1 },
      ],
      circumference,
    );
    expect(segments).toHaveLength(2);
    expect(segments[0]?.percentage).toBe(75);
    expect(segments[1]?.percentage).toBe(25);
    expect(segments[0]?.dashOffset).toBe(0);
    expect(segments[1]?.dashOffset).toBeLessThan(0);
  });

  it('returns time-appropriate greeting', () => {
    expect(getGreeting(8)).toBe('Good morning');
    expect(getGreeting(14)).toBe('Good afternoon');
    expect(getGreeting(20)).toBe('Good evening');
  });
});
