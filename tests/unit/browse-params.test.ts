import { describe, expect, it } from 'vitest';
import {
  buildBrowseUrl,
  countActiveBrowseFilters,
  mapBrowseStatusBadge,
  parseBrowseParams,
  sanitizePostgrestIlike,
} from '@/lib/validators/browse';

describe('parseBrowseParams', () => {
  it('returns safe defaults when params are empty or invalid', () => {
    expect(parseBrowseParams({})).toEqual({
      q: '',
      category: '',
      department: '',
      condition: '',
      sort: 'newest',
      page: 1,
    });

    expect(
      parseBrowseParams({
        category: 'abc',
        department: '-4',
        condition: 'broken',
        sort: 'random',
        page: '-2',
      }),
    ).toEqual({
      q: '',
      category: '',
      department: '',
      condition: '',
      sort: 'newest',
      page: 1,
    });
  });

  it('parses valid shareable filter URLs accurately', () => {
    expect(
      parseBrowseParams({
        q: ' arduino ',
        category: '3',
        department: '1',
        condition: 'like_new',
        sort: 'oldest',
        page: '2',
      }),
    ).toEqual({
      q: 'arduino',
      category: '3',
      department: '1',
      condition: 'like_new',
      sort: 'oldest',
      page: 2,
    });
  });
});

describe('buildBrowseUrl', () => {
  it('omits defaults and builds clean shareable query strings', () => {
    expect(buildBrowseUrl({ sort: 'newest', page: 1 })).toBe('/browse');
    expect(
      buildBrowseUrl({
        q: 'arduino',
        category: '3',
        condition: 'good',
        sort: 'oldest',
        page: 2,
      }),
    ).toBe('/browse?q=arduino&category=3&condition=good&sort=oldest&page=2');
  });
});

describe('sanitizePostgrestIlike', () => {
  it('strips PostgREST operators and LIKE wildcards to prevent injection', () => {
    expect(sanitizePostgrestIlike('arduino,status.eq.archived')).toBe('arduino status.eq.archived');
    expect(sanitizePostgrestIlike('kit(test)%_\\name')).toBe('kit test name');
  });
});

describe('filter helpers & status mapping', () => {
  it('counts active filters excluding default sort/page', () => {
    expect(
      countActiveBrowseFilters({
        q: '',
        category: '',
        department: '',
        condition: '',
        sort: 'oldest',
        page: 3,
      }),
    ).toBe(0);

    expect(
      countActiveBrowseFilters({
        q: 'kit',
        category: '2',
        department: '',
        condition: 'fair',
        sort: 'newest',
        page: 1,
      }),
    ).toBe(3);
  });

  it('maps database item statuses to UI badge labels', () => {
    expect(mapBrowseStatusBadge('available')).toEqual({ label: 'Available', variant: 'available' });
    expect(mapBrowseStatusBadge('reserved')).toEqual({ label: 'Pending', variant: 'butter' });
    expect(mapBrowseStatusBadge('handed_over')).toEqual({ label: 'Reused', variant: 'available' });
  });
});
