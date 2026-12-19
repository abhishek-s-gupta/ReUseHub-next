import { describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/health/route';
import { captureException, captureMessage } from '@/lib/monitoring';

describe('GET /health', () => {
  it('returns 200 JSON with safe status fields and never leaks secrets', async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');

    const body = (await response.json()) as {
      status: string;
      service: string;
      timestamp: string;
      checks: { supabaseConfigured: boolean; database: string };
    };

    expect(body.status).toBe('ok');
    expect(body.service).toBe('reusehub');
    expect(typeof body.timestamp).toBe('string');
    expect(body.checks.database).toMatch(/ok|unconfigured/);
    expect(JSON.stringify(body)).not.toMatch(/SERVICE_ROLE|ANON_KEY|SECRET/i);
  });
});

describe('monitoring hook (Sentry-ready)', () => {
  it('redacts sensitive keys in extra context when logging exceptions and messages', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

    captureException(new Error('Boom'), {
      source: 'unit-test',
      extra: { route: '/list', password: 'secret-value', apiKey: 'sk-123' },
    });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const errArg = String(errorSpy.mock.calls[0]?.[1] ?? '');
    expect(errArg).toContain('"[redacted]"');
    expect(errArg).not.toContain('secret-value');
    expect(errArg).not.toContain('sk-123');

    captureMessage('Health ping', { source: 'unit-test', extra: { token: 'abc' } });
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const infoArg = String(infoSpy.mock.calls[0]?.[1] ?? '');
    expect(infoArg).not.toContain('"abc"');

    errorSpy.mockRestore();
    infoSpy.mockRestore();
  });
});
