'use client';

import Link from 'next/link';
import { OPEN_FEEDBACK_EVENT, siteConfig } from '@/config/site';

export function ReportProblemButton() {
  if (!siteConfig.features.feedbackWidget) {
    return (
      <Link
        href="/contact"
        className="footer-link inline-flex min-h-[44px] w-fit items-center text-left font-sans text-sm text-bone/90 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
      >
        Report a problem
      </Link>
    );
  }

  const handleClick = () => {
    window.dispatchEvent(new CustomEvent(OPEN_FEEDBACK_EVENT));
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="footer-link inline-flex min-h-[44px] w-fit items-center text-left font-sans text-sm text-bone/90 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
    >
      Report a problem
    </button>
  );
}
