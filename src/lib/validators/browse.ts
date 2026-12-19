import { z } from 'zod';
import type { ItemCondition, ItemStatus } from '@/lib/supabase/database.types';

export const BROWSE_PAGE_SIZE = 9;

export type BrowseSort = 'newest' | 'oldest';

export interface BrowseParams {
  q: string;
  category: string;
  department: string;
  condition: '' | ItemCondition;
  sort: BrowseSort;
  page: number;
}

const positiveIntString = z
  .string()
  .trim()
  .refine((val) => val === '' || (/^\d+$/.test(val) && Number(val) > 0), {
    message: 'Invalid identifier',
  });

function firstParam(raw: string | string[] | undefined): string {
  if (Array.isArray(raw)) return raw[0] ?? '';
  return raw ?? '';
}

/**
 * Safely parses URL searchParams into typed BrowseParams with sane defaults.
 */
export function parseBrowseParams(
  raw: Record<string, string | string[] | undefined>,
): BrowseParams {
  const qRaw = firstParam(raw.q).trim().slice(0, 80);

  const catParsed = positiveIntString.safeParse(firstParam(raw.category));
  const category = catParsed.success ? catParsed.data : '';

  const deptParsed = positiveIntString.safeParse(firstParam(raw.department));
  const department = deptParsed.success ? deptParsed.data : '';

  const condRaw = firstParam(raw.condition).trim();
  const condition: '' | ItemCondition =
    condRaw === 'like_new' || condRaw === 'good' || condRaw === 'fair' ? condRaw : '';

  const sortRaw = firstParam(raw.sort).trim();
  const sort: BrowseSort = sortRaw === 'oldest' ? 'oldest' : 'newest';

  const pageNum = Number(firstParam(raw.page));
  const page = Number.isInteger(pageNum) && pageNum > 0 && pageNum <= 1000 ? pageNum : 1;

  return {
    q: qRaw,
    category,
    department,
    condition,
    sort,
    page,
  };
}

/**
 * Builds a clean, shareable /browse URL omitting empty and default values.
 */
export function buildBrowseUrl(params: Partial<BrowseParams>): string {
  const search = new URLSearchParams();

  const q = (params.q ?? '').trim();
  if (q) search.set('q', q);

  if (params.category) search.set('category', params.category);
  if (params.department) search.set('department', params.department);
  if (params.condition) search.set('condition', params.condition);
  if (params.sort && params.sort !== 'newest') search.set('sort', params.sort);
  if (params.page && params.page > 1) search.set('page', String(params.page));

  const query = search.toString();
  return query ? `/browse?${query}` : '/browse';
}

/**
 * Strips PostgREST logic operators and escapes LIKE wildcards to prevent filter injection.
 */
export function sanitizePostgrestIlike(raw: string): string {
  return raw
    .trim()
    .slice(0, 80)
    .replace(/[,()]/g, ' ')
    .replace(/[%_\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countActiveBrowseFilters(params: BrowseParams): number {
  let count = 0;
  if (params.q) count += 1;
  if (params.category) count += 1;
  if (params.department) count += 1;
  if (params.condition) count += 1;
  return count;
}

export interface BrowseStatusBadge {
  label: 'Available' | 'Pending' | 'Reused';
  variant: 'available' | 'butter' | 'sand';
}

export function mapBrowseStatusBadge(status: ItemStatus): BrowseStatusBadge {
  switch (status) {
    case 'reserved':
      return { label: 'Pending', variant: 'butter' };
    case 'handed_over':
      return { label: 'Reused', variant: 'available' };
    case 'available':
    default:
      return { label: 'Available', variant: 'available' };
  }
}
