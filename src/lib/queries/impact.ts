import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface ImpactBucket {
  name: string;
  count: number;
}

export interface HonestImpactMetrics {
  itemsListed: number;
  handoversCompleted: number;
  activeMembers: number;
  estimatedSavingsInr: number;
}

export interface CampusImpactData {
  state: 'ok' | 'unconfigured' | 'error';
  campusTotal: number;
  userTotal: number;
  isSignedIn: boolean;
  byDepartment: ImpactBucket[];
  byCategory: ImpactBucket[];
  facts: {
    itemsListed: number;
    handoversCompleted: number;
    activeMembers: number;
  };
  estimatedSavingsInr: number;
  errorMessage?: string;
}

const EMPTY_FACTS = {
  itemsListed: 0,
  handoversCompleted: 0,
  activeMembers: 0,
};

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
      facts: EMPTY_FACTS,
      estimatedSavingsInr: 0,
    };
  }

  try {
    const [{ data: userData }, { data: statsRaw, error }, { data: honestRaw }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.rpc('get_campus_impact_stats'),
      supabase.rpc('get_honest_impact_metrics'),
    ]);

    if (error) {
      return {
        state: 'error',
        campusTotal: 0,
        userTotal: 0,
        isSignedIn: Boolean(userData.user),
        byDepartment: [],
        byCategory: [],
        facts: EMPTY_FACTS,
        estimatedSavingsInr: 0,
        errorMessage: 'Could not load campus impact metrics right now.',
      };
    }

    const stats = (statsRaw ?? {}) as {
      campus_total?: number;
      user_total?: number;
      by_department?: ImpactBucket[];
      by_category?: ImpactBucket[];
    };

    const honest = (honestRaw ?? {}) as Partial<HonestImpactMetrics>;
    const campusTotal = Number(stats.campus_total ?? 0);

    return {
      state: 'ok',
      campusTotal,
      userTotal: Number(stats.user_total ?? 0),
      isSignedIn: Boolean(userData.user),
      byDepartment: Array.isArray(stats.by_department) ? stats.by_department : [],
      byCategory: Array.isArray(stats.by_category) ? stats.by_category : [],
      facts: {
        itemsListed: Number(honest.itemsListed ?? 0),
        handoversCompleted: Number(honest.handoversCompleted ?? campusTotal),
        activeMembers: Number(honest.activeMembers ?? 0),
      },
      estimatedSavingsInr: Number(honest.estimatedSavingsInr ?? 0),
    };
  } catch {
    return {
      state: 'error',
      campusTotal: 0,
      userTotal: 0,
      isSignedIn: false,
      byDepartment: [],
      byCategory: [],
      facts: EMPTY_FACTS,
      estimatedSavingsInr: 0,
      errorMessage: 'Unable to reach the campus database.',
    };
  }
}
