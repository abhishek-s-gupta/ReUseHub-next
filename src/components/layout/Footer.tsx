import Link from 'next/link';

export function Footer() {
  return (
    <footer className="w-full overflow-hidden bg-bone pb-8 pt-6 sm:pt-12">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
        <div
          aria-hidden="true"
          className="select-none text-center font-display text-[clamp(64px,19.5vw,270px)] font-extrabold leading-[0.82] tracking-[-0.055em] text-sand"
        >
          reusehub
        </div>
      </div>

      <div className="mx-auto mt-6 flex w-full max-w-container flex-col items-start justify-between gap-3 border-t border-sand/70 px-5 pt-6 font-sans text-xs text-mute sm:flex-row sm:items-center sm:px-8 sm:text-sm">
        <p>© ReUseHub · Digital Empowerment for All</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/browse" className="transition-colors hover:text-ink">
            Browse
          </Link>
          <Link href="/list" className="transition-colors hover:text-ink">
            List an item
          </Link>
          <Link href="/impact" className="transition-colors hover:text-ink">
            Impact
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="transition-colors hover:text-ink">
            Terms
          </Link>
          <span className="text-mute">Built for campus, by students.</span>
        </div>
      </div>
    </footer>
  );
}
