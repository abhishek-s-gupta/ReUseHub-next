import type { Metadata } from 'next';
import { PhasePlaceholder } from '@/components/features/PhasePlaceholder';

export const metadata: Metadata = {
  title: 'Notifications',
};

export default function NotificationsPage() {
  return (
    <PhasePlaceholder
      phase="Arriving in Phase 8"
      title="Stay in the"
      accent="loop."
      description="This route is protected by Supabase middleware starting in Phase 2. Real-time request approvals, declines, handover reminders, and mark-as-read controls arrive in Phase 8."
    />
  );
}
