import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { LookupOption } from '@/lib/actions/items';
import type { OfferStatus, WantedStatus } from '@/lib/supabase/database.types';
import { isValidUuid } from '@/lib/validators/items';
import { sanitizeWantedSearch } from '@/lib/validators/wanted';

export const WANTED_PAGE_SIZE = 9;

interface RelName {
  name: string;
}

interface RelProfile {
  full_name: string;
}

function pickName(rel: RelName | RelName[] | null | undefined, fallback: string): string {
  if (!rel) return fallback;
  if (Array.isArray(rel)) return rel[0]?.name ?? fallback;
  return rel.name;
}

function pickFullName(rel: RelProfile | RelProfile[] | null | undefined, fallback: string): string {
  if (!rel) return fallback;
  if (Array.isArray(rel)) return rel[0]?.full_name ?? fallback;
  return rel.full_name;
}

export interface WantedPostCardRecord {
  id: string;
  title: string;
  description: string | null;
  categoryName: string;
  categoryId: number | null;
  neededBy: string | null;
  status: WantedStatus;
  expiresAt: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  offerCount: number;
}

export interface WantedBoardResult {
  state: 'ok' | 'unconfigured' | 'error';
  posts: WantedPostCardRecord[];
  categories: LookupOption[];
  totalCount: number;
  page: number;
  totalPages: number;
  isSignedIn: boolean;
  errorMessage?: string;
}

export async function getWantedPosts(params: {
  q?: string;
  category?: string;
  page?: number;
}): Promise<WantedBoardResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      state: 'unconfigured',
      posts: [],
      categories: [],
      totalCount: 0,
      page: 1,
      totalPages: 1,
      isSignedIn: false,
    };
  }

  try {
    const page = Number.isInteger(params.page) && (params.page ?? 0) > 0 ? Number(params.page) : 1;
    const from = (page - 1) * WANTED_PAGE_SIZE;
    const to = from + WANTED_PAGE_SIZE - 1;
    const cleanQ = sanitizeWantedSearch(params.q);
    const categoryId =
      params.category && Number.isInteger(Number(params.category)) && Number(params.category) > 0
        ? Number(params.category)
        : null;

    const [{ data: authData }, catsRes] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('categories').select('id, name').order('name', { ascending: true }),
    ]);

    const isSignedIn = Boolean(authData.user);
    const selectClause = isSignedIn
      ? `
        id,
        title,
        description,
        category_id,
        needed_by,
        status,
        expires_at,
        created_at,
        author_id,
        categories ( name ),
        profiles ( full_name ),
        wanted_offers ( id )
        `
      : `
        id,
        title,
        description,
        category_id,
        needed_by,
        status,
        expires_at,
        created_at,
        author_id,
        categories ( name )
        `;

    let query = supabase
      .from('wanted_posts')
      .select(selectClause, { count: 'exact' })
      .eq('status', 'open')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .range(from, to);

    if (categoryId) {
      query = query.eq('category_id', categoryId);
    }

    if (cleanQ) {
      query = query.or(`title.ilike.%${cleanQ}%,description.ilike.%${cleanQ}%`);
    }

    const { data, count, error } = await query;

    if (error) {
      return {
        state: 'error',
        posts: [],
        categories: (catsRes.data ?? []).map((c) => ({ value: String(c.id), label: c.name })),
        totalCount: 0,
        page,
        totalPages: 1,
        isSignedIn: Boolean(authData.user),
        errorMessage: 'Could not load wanted posts right now.',
      };
    }

    const posts: WantedPostCardRecord[] = ((data ?? []) as unknown[]).map((raw) => {
      const row = raw as {
        id: string;
        title: string;
        description: string | null;
        category_id: number | null;
        needed_by: string | null;
        status: WantedStatus;
        expires_at: string;
        created_at: string;
        author_id: string;
        categories: RelName | RelName[] | null;
        profiles?: RelProfile | RelProfile[] | null;
        wanted_offers?: Array<{ id: string }> | null;
      };
      return {
        id: row.id,
        title: row.title,
        description: row.description,
        categoryId: row.category_id,
        categoryName: pickName(row.categories, 'General'),
        neededBy: row.needed_by,
        status: row.status,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
        authorId: row.author_id,
        authorName: isSignedIn ? pickFullName(row.profiles, 'Member') : 'Campus member',
        offerCount: isSignedIn ? (row.wanted_offers?.length ?? 0) : 0,
      };
    });

    const totalCount = count ?? 0;
    return {
      state: 'ok',
      posts,
      categories: (catsRes.data ?? []).map((c) => ({ value: String(c.id), label: c.name })),
      totalCount,
      page,
      totalPages: Math.max(1, Math.ceil(totalCount / WANTED_PAGE_SIZE)),
      isSignedIn: Boolean(authData.user),
    };
  } catch {
    return {
      state: 'error',
      posts: [],
      categories: [],
      totalCount: 0,
      page: 1,
      totalPages: 1,
      isSignedIn: false,
      errorMessage: 'Unable to reach the Wanted board right now.',
    };
  }
}

export interface WantedOfferDetailRecord {
  id: string;
  responderId: string;
  responderName: string;
  itemId: string | null;
  itemTitle: string | null;
  message: string | null;
  status: OfferStatus;
  createdAt: string;
}

export interface WantedPostDetailRecord {
  id: string;
  title: string;
  description: string | null;
  categoryName: string;
  neededBy: string | null;
  status: WantedStatus;
  expiresAt: string;
  createdAt: string;
  isExpired: boolean;
  authorId: string;
  authorName: string;
  isSignedIn: boolean;
  isAuthor: boolean;
  myOffer: WantedOfferDetailRecord | null;
  offers: WantedOfferDetailRecord[];
  myAvailableItems: LookupOption[];
}

export type WantedDetailResult =
  | { state: 'ok'; post: WantedPostDetailRecord }
  | { state: 'unconfigured' }
  | { state: 'not_found' }
  | { state: 'error'; message: string };

export async function getWantedPostDetail(id: string): Promise<WantedDetailResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { state: 'unconfigured' };
  }

  if (!isValidUuid(id)) {
    return { state: 'not_found' };
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('wanted_posts')
      .select(
        `
        id,
        title,
        description,
        needed_by,
        status,
        expires_at,
        created_at,
        author_id,
        categories ( name ),
        profiles ( full_name )
        `,
      )
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      return { state: 'not_found' };
    }

    const row = data as unknown as {
      id: string;
      title: string;
      description: string | null;
      needed_by: string | null;
      status: WantedStatus;
      expires_at: string;
      created_at: string;
      author_id: string;
      categories: RelName | RelName[] | null;
      profiles: RelProfile | RelProfile[] | null;
    };

    const isAuthor = Boolean(user && user.id === row.author_id);
    const isExpired = new Date(row.expires_at).getTime() <= Date.now();

    let offers: WantedOfferDetailRecord[] = [];
    let myOffer: WantedOfferDetailRecord | null = null;
    let myAvailableItems: LookupOption[] = [];

    if (user) {
      const [offersRes, myItemsRes] = await Promise.all([
        supabase
          .from('wanted_offers')
          .select(
            `
            id,
            responder_id,
            item_id,
            message,
            status,
            created_at,
            profiles ( full_name ),
            items ( title )
            `,
          )
          .eq('wanted_id', row.id)
          .order('created_at', { ascending: false }),
        !isAuthor
          ? supabase
              .from('items')
              .select('id, title')
              .eq('owner_id', user.id)
              .eq('status', 'available')
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
      ]);

      const mappedOffers: WantedOfferDetailRecord[] = ((offersRes.data ?? []) as unknown[]).map(
        (raw) => {
          const o = raw as {
            id: string;
            responder_id: string;
            item_id: string | null;
            message: string | null;
            status: OfferStatus;
            created_at: string;
            profiles: RelProfile | RelProfile[] | null;
            items: { title: string } | Array<{ title: string }> | null;
          };
          const itemObj = Array.isArray(o.items) ? o.items[0] : o.items;
          return {
            id: o.id,
            responderId: o.responder_id,
            responderName: pickFullName(o.profiles, 'Member'),
            itemId: o.item_id,
            itemTitle: itemObj?.title ?? null,
            message: o.message,
            status: o.status,
            createdAt: o.created_at,
          };
        },
      );

      if (isAuthor) {
        offers = mappedOffers;
      } else {
        myOffer = mappedOffers.find((o) => o.responderId === user.id) ?? null;
      }

      myAvailableItems = (myItemsRes.data ?? []).map((item) => ({
        value: item.id,
        label: item.title,
      }));
    }

    return {
      state: 'ok',
      post: {
        id: row.id,
        title: row.title,
        description: row.description,
        categoryName: pickName(row.categories, 'General'),
        neededBy: row.needed_by,
        status: row.status,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
        isExpired,
        authorId: row.author_id,
        authorName: pickFullName(row.profiles, 'Member'),
        isSignedIn: Boolean(user),
        isAuthor,
        myOffer,
        offers,
        myAvailableItems,
      },
    };
  } catch {
    return { state: 'error', message: 'Could not load this wanted post.' };
  }
}
