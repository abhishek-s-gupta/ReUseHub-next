'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

const STORAGE_KEY = 'reusehub:pickup-safety-tip-dismissed:v1';

export function PickupSafetyTip() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== '1') {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors in private browsing
    }
  };

  return (
    <div
      role="note"
      aria-label="Campus pickup safety reminder"
      className="flex items-start justify-between gap-3 rounded-card border border-butter bg-butter/35 p-4 font-sans text-xs leading-relaxed text-ink"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
        <p>
          <strong>Safe handover tip:</strong> Meet in a public place on campus during daytime if
          possible, and inspect the item before confirming handover.
        </p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss safety tip"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink/10"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
