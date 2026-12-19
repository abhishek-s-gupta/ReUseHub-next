import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseListingSuggestionJson, stripCodeFences } from '@/lib/validators/ai-assist';
import { callAnthropicForSuggestion, callAnthropicToImproveDescription } from '@/lib/ai/anthropic';

const CATEGORIES = ['Lab kits', 'Textbooks', 'Electronics', 'Drawing tools', 'Calculators'];

describe('AI listing assist Zod parser & fence stripping', () => {
  it('strips markdown code fences and surrounding prose', () => {
    const fenced = 'Here you go:\n```json\n{"title":"Arduino Uno"}\n```\nHope that helps!';
    expect(stripCodeFences(fenced)).toBe('{"title":"Arduino Uno"}');
  });

  it('parses valid plain JSON and normalizes category casing', () => {
    const raw = JSON.stringify({
      title: 'Arduino Uno Kit',
      category: 'electronics',
      condition: 'like_new',
      description: 'Clean board with breadboard and jumper cables visible.',
      confidence: 0.92,
      containsPerson: false,
    });

    const result = parseListingSuggestionJson(raw, CATEGORIES);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.category).toBe('Electronics');
      expect(result.data.containsPerson).toBe(false);
    }
  });

  it('parses fenced JSON including containsPerson=true flag', () => {
    const raw = `\`\`\`json
{
  "title": "Mini Drafter",
  "category": "Drawing tools",
  "condition": "good",
  "description": "Steel ruler arms look aligned inside pouch.",
  "confidence": 0.85,
  "containsPerson": true
}
\`\`\``;
    const result = parseListingSuggestionJson(raw, CATEGORIES);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.containsPerson).toBe(true);
      expect(result.data.condition).toBe('good');
    }
  });

  it('rejects malformed JSON, invented categories, invalid condition, and oversized title/description', () => {
    expect(parseListingSuggestionJson('{not valid json', CATEGORIES).ok).toBe(false);
    expect(
      parseListingSuggestionJson(
        JSON.stringify({
          title: 'Random Gadget',
          category: 'Furniture',
          condition: 'good',
          description: 'Looks okay.',
          confidence: 0.7,
        }),
        CATEGORIES,
      ).ok,
    ).toBe(false);
    expect(
      parseListingSuggestionJson(
        JSON.stringify({
          title: 'Calculator',
          category: 'Calculators',
          condition: 'mint',
          description: 'Looks okay.',
          confidence: 0.8,
        }),
        CATEGORIES,
      ).ok,
    ).toBe(false);
    expect(
      parseListingSuggestionJson(
        JSON.stringify({
          title: 'x'.repeat(81),
          category: 'Calculators',
          condition: 'good',
          description: 'Looks okay.',
          confidence: 0.8,
        }),
        CATEGORIES,
      ).ok,
    ).toBe(false);
    expect(
      parseListingSuggestionJson(
        JSON.stringify({
          title: 'Calculator',
          category: 'Calculators',
          condition: 'good',
          description: 'x'.repeat(301),
          confidence: 0.8,
        }),
        CATEGORIES,
      ).ok,
    ).toBe(false);
  });
});

describe('callAnthropicForSuggestion & callAnthropicToImproveDescription (mocked fetch)', () => {
  const originalKey = process.env.ANTHROPIC_API_KEY;

  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key-for-unit-tests';
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.ANTHROPIC_API_KEY;
    } else {
      process.env.ANTHROPIC_API_KEY = originalKey;
    }
    vi.restoreAllMocks();
  });

  it('returns UNAVAILABLE gracefully when ANTHROPIC_API_KEY is missing', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const res = await callAnthropicForSuggestion({
      imageBase64: 'AAAA',
      mimeType: 'image/jpeg',
      categories: CATEGORIES,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('UNAVAILABLE');
  });

  it('retries once when first output is malformed JSON and succeeds on second attempt', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ content: [{ type: 'text', text: 'not json at all' }] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  title: 'Casio Calculator',
                  category: 'Calculators',
                  condition: 'good',
                  description: 'Solar panel and screen look intact.',
                  confidence: 0.9,
                }),
              },
            ],
          }),
          { status: 200 },
        ),
      );

    const res = await callAnthropicForSuggestion({
      imageBase64: 'AAAA',
      mimeType: 'image/jpeg',
      categories: CATEGORIES,
      fetchImpl: fetchMock,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.title).toBe('Casio Calculator');
  });

  it('returns PARSE_ERROR cleanly after two malformed outputs and handles API errors', async () => {
    const badFetch = vi.fn<typeof fetch>().mockImplementation(async () =>
      new Response(JSON.stringify({ content: [{ type: 'text', text: '{oops' }] }), {
        status: 200,
      }),
    );

    const parseFail = await callAnthropicForSuggestion({
      imageBase64: 'AAAA',
      mimeType: 'image/jpeg',
      categories: CATEGORIES,
      fetchImpl: badFetch,
    });
    expect(badFetch).toHaveBeenCalledTimes(2);
    expect(parseFail.ok).toBe(false);
    if (!parseFail.ok) expect(parseFail.code).toBe('PARSE_ERROR');

    const errorFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('rate limited', { status: 429 }));
    const apiFail = await callAnthropicForSuggestion({
      imageBase64: 'AAAA',
      mimeType: 'image/jpeg',
      categories: CATEGORIES,
      fetchImpl: errorFetch,
    });
    expect(apiFail.ok).toBe(false);
    if (!apiFail.ok) expect(apiFail.code).toBe('API_ERROR');
  });

  it('improves description text via mocked Anthropic response', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          content: [
            {
              type: 'text',
              text: '```json\n{"description":"Clean soldering kit ready for Sem 3 lab work."}\n```',
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const res = await callAnthropicToImproveDescription({
      title: 'Soldering Iron',
      description: 'works good used once',
      category: 'Lab kits',
      fetchImpl: fetchMock,
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.description).toContain('Clean soldering kit');
  });
});
