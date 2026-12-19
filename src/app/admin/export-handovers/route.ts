import { NextResponse } from 'next/server';
import { siteConfig } from '@/config/site';
import { requireAdminAccess } from '@/lib/queries/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { buildHandoversCsv, type AnonymizedHandoverCsvRow } from '@/lib/utils/impact-metrics';

export const dynamic = 'force-dynamic';

export async function GET() {
  const access = await requireAdminAccess();
  if (access.state === 'unauthenticated') {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (access.state === 'forbidden') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  if (access.state === 'unconfigured') {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase.rpc('admin_export_handovers_csv');
  if (error) {
    return NextResponse.json({ error: 'Could not export handovers.' }, { status: 500 });
  }

  const rows: AnonymizedHandoverCsvRow[] = (Array.isArray(data) ? data : []).map((raw) => {
    const r = raw as Partial<AnonymizedHandoverCsvRow>;
    return {
      completed_date: String(r.completed_date ?? ''),
      category_name: String(r.category_name ?? 'Uncategorised'),
      department_name: String(r.department_name ?? 'Unassigned'),
      estimated_value_inr: Number(r.estimated_value_inr ?? 0),
    };
  });

  const csv = buildHandoversCsv(rows);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${siteConfig.shortName}-handovers.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
