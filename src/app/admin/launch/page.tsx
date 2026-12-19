import type { Metadata } from 'next';
import {
  AdminLaunchClient,
  type FeedbackEntryRow,
  type WeeklyEventRow,
} from '@/components/features/AdminLaunchClient';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin — Analytics & banner',
};

export default async function AdminLaunchPage() {
  const supabase = await createSupabaseServerClient();
  let weeklyEvents: WeeklyEventRow[] = [];
  let feedbackEntries: FeedbackEntryRow[] = [];
  let initialNotice: {
    message: string | null;
    tone: 'butter' | 'persimmon' | 'pine';
    isActive: boolean;
  } = {
    message: null,
    tone: 'butter',
    isActive: false,
  };

  if (supabase) {
    const [eventsRes, feedbackRes, noticeRes] = await Promise.all([
      supabase.rpc('get_weekly_event_totals'),
      supabase
        .from('feedback')
        .select('id, message, contact_email, page_path, created_at')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('site_notices').select('message, tone, is_active').eq('id', 1).maybeSingle(),
    ]);

    if (Array.isArray(eventsRes.data)) {
      weeklyEvents = eventsRes.data;
    }
    if (Array.isArray(feedbackRes.data)) {
      feedbackEntries = feedbackRes.data;
    }
    if (noticeRes.data) {
      initialNotice = {
        message: noticeRes.data.message,
        tone: noticeRes.data.tone,
        isActive: noticeRes.data.is_active,
      };
    }
  }

  return (
    <AdminLaunchClient
      weeklyEvents={weeklyEvents}
      feedbackEntries={feedbackEntries}
      initialNotice={initialNotice}
    />
  );
}
