import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface ImpactBucket {
  name: string;
  count: number;
}

export interface CampusImpactData {
  state: 'ok' | 'unconfigured' | 'error';
  campusTotal: number;
  userTotal: number;
  isSignedIn: boolean;
  byDepartment: ImpactBucket[];
  byCategory: ImpactBucket[];
  errorMessage?: string;
}

export async function getCampusImpact(): Promise<CampusImpactData> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      state: 'unconfigured',
      campusTotal: 0,
      userTotal: 0,
      isSignedIn: false,
      byDepartment: [],
      byCategory: [],
    };
  }

  try {
    const [{ data: userData }, { data: statsRaw, error }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.rpc('get_campus_impact_stats'),
    ]);

    if (error) {
      return {
        state: 'error',
        campusTotal: 0,
        userTotal: 0,
        isSignedIn: Boolean(userData.user),
        byDepartment: [],
        byCategory: [],
        errorMessage: 'Could not load campus impact metrics right now.',
      };
    }

    const stats = (statsRaw ?? {}) as {
      campus_total?: number;
      user_total?: number;
      by_department?: ImpactBucket[];
      by_category?: ImpactBucket[];
    };

    return {
      state: 'ok',
      campusTotal: Number(stats.campus_total ?? 0),
      userTotal: Number(stats.user_total ?? 0),
      isSignedIn: Boolean(userData.user),
      byDepartment: Array.isArray(stats.by_department) ? stats.by_department : [],
      byCategory: Array.isArray(stats.by_category) ? stats.by_category : [],
    };
  } catch {
    return {
      state: 'error',
      campusTotal: 0,
      userTotal: 0,
      isSignedIn: false,
      byDepartment: [],
      byCategory: [],
      errorMessage: 'Unable to reach the campus database.',
    };
  }
}
