import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card, Tag } from '@/components/ui';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatInr } from '@/lib/utils/impact-metrics';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Impact methodology',
};

export default async function ImpactMethodPage() {
  const supabase = await createSupabaseServerClient();
  let categories: Array<{ id: number; name: string; estimated_value: number }> = [];

  if (supabase) {
    const { data } = await supabase
      .from('categories')
      .select('id, name, estimated_value')
      .order('name', { ascending: true });
    categories = (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      estimated_value: Number(row.estimated_value ?? 0),
    }));
  }

  return (
    <section className="mx-auto w-full max-w-[820px] px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <Link
        href="/impact"
        className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to impact</span>
      </Link>

      <h1 className="mt-3 font-display text-[clamp(36px,5.2vw,60px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        How we count <span className="text-persimmon">impact.</span>
      </h1>
      <p className="mt-4 font-sans text-base leading-relaxed text-mute">
        We separate exact database facts from rupee estimates so campus reports stay completely
        honest and easy to audit.
      </p>

      <Card surface="paper" radius="panel" className="mt-8 space-y-5 p-7 sm:p-9">
        <div className="flex items-center gap-2">
          <Tag variant="available">Verified facts</Tag>
        </div>
        <ul className="space-y-3 font-sans text-sm leading-relaxed text-ink">
          <li>
            <strong>Items listed:</strong> Count of non-archived rows in <code>items</code>.
          </li>
          <li>
            <strong>Handovers completed:</strong> Count of rows in <code>handovers</code> where{' '}
            <em>both</em> the owner and requester confirmed pickup (<code>completed_at</code> is
            stamped).
          </li>
          <li>
            <strong>Active members:</strong> Count of non-suspended campus profiles in{' '}
            <code>profiles</code>.
          </li>
        </ul>
      </Card>

      <Card surface="paper" radius="panel" className="mt-6 space-y-5 p-7 sm:p-9">
        <div className="flex items-center gap-2">
          <Tag variant="butter">Estimate</Tag>
        </div>
        <p className="font-sans text-sm leading-relaxed text-ink">
          <strong>Estimated money saved (₹)</strong> = sum of each category&apos;s default average
          replacement value (<code>categories.estimated_value</code>) across every completed
          handover.
        </p>
        <p className="font-sans text-sm leading-relaxed text-mute">
          Because we do not ask students to upload purchase receipts, this rupee number is always
          labelled <strong>Estimate</strong>. Admins can adjust category replacement values anytime.
        </p>

        {categories.length > 0 ? (
          <table className="mt-4 w-full border-collapse text-left font-sans text-sm">
            <thead>
              <tr className="border-b border-sand text-label font-semibold uppercase text-mute">
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 text-right">Default replacement value (Estimate)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="py-2.5 pr-4 font-medium text-ink">{cat.name}</td>
                  <td className="py-2.5 text-right font-semibold text-ink">
                    {formatInr(cat.estimated_value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="rounded-input bg-bone px-4 py-3 font-sans text-xs text-mute">
            Live category values appear here once Supabase is connected and migration{' '}
            <code>0015</code> is applied.
          </p>
        )}
      </Card>

      <Card surface="paper" radius="panel" className="mt-6 space-y-3 p-7 sm:p-9">
        <h2 className="font-display text-xl font-extrabold text-ink">Privacy in exports</h2>
        <p className="font-sans text-sm leading-relaxed text-mute">
          The admin CSV export contains only completed handover date, category, department, and
          estimated category value — never student names, emails, or account IDs.
        </p>
      </Card>
    </section>
  );
}
