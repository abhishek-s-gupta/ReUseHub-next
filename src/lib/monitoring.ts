/**
 * Vendor-neutral error monitoring hook (Sentry-ready).
 *
 * To enable Sentry in production:
 *   1. Install `@sentry/nextjs` and run `npx @sentry/wizard@latest -i nextjs`.
 *   2. Set `NEXT_PUBLIC_SENTRY_DSN` in Vercel environment variables.
 *   3. Forward `captureException` / `captureMessage` below to `Sentry.captureException` /
 *      `Sentry.captureMessage`.
 */

export interface MonitoringContext {
  source?: string;
  digest?: string;
  route?: string;
  extra?: Record<string, string | number | boolean | null | undefined>;
}

const SENSITIVE_KEY_PATTERN = /password|token|secret|authorization|cookie|key/i;

function sanitizeExtra(
  extra: MonitoringContext['extra'],
): Record<string, string | number | boolean | null | undefined> | undefined {
  if (!extra) return undefined;
  const clean: Record<string, string | number | boolean | null | undefined> = {};
  for (const [key, value] of Object.entries(extra)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      clean[key] = '[redacted]';
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

export function captureException(error: unknown, context: MonitoringContext = {}): void {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'Unknown error';
  const payload = {
    level: 'error' as const,
    message,
    source: context.source ?? 'app',
    digest: context.digest,
    route: context.route,
    extra: sanitizeExtra(context.extra),
    timestamp: new Date().toISOString(),
  };

  // Hook point: when @sentry/nextjs is installed, invoke Sentry.captureException(error, { ... }) here.
  console.error('[ReUseHub monitoring]', JSON.stringify(payload));
}

export function captureMessage(message: string, context: MonitoringContext = {}): void {
  const payload = {
    level: 'info' as const,
    message,
    source: context.source ?? 'app',
    route: context.route,
    extra: sanitizeExtra(context.extra),
    timestamp: new Date().toISOString(),
  };

  // Hook point: when @sentry/nextjs is installed, invoke Sentry.captureMessage(message, { ... }) here.
  console.info('[ReUseHub monitoring]', JSON.stringify(payload));
}
