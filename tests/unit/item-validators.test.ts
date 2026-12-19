import { describe, expect, it } from 'vitest';
import {
  buildItemImagePath,
  formatBytes,
  getCategoryIllustration,
  isValidOwnedItemImagePath,
  itemFormSchema,
  MAX_ITEM_PHOTOS,
  MAX_PHOTO_BYTES,
  validatePhotoFiles,
} from '@/lib/validators/items';

function makeFile(name: string, type: string, sizeBytes: number): File {
  const bytes = new Uint8Array(Math.min(sizeBytes, 8));
  const file = new File([bytes], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

describe('itemFormSchema', () => {
  const validPayload = {
    title: 'Arduino starter set',
    categoryId: '3',
    departmentId: '1',
    condition: 'good' as const,
    pickupSpot: 'Block C, Lab 2',
    description: 'Includes UNO board and sensors.',
  };

  it('accepts a valid listing payload', () => {
    const parsed = itemFormSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
  });

  it('enforces title length between 3 and 80 characters', () => {
    expect(itemFormSchema.safeParse({ ...validPayload, title: 'Hi' }).success).toBe(false);
    expect(itemFormSchema.safeParse({ ...validPayload, title: 'Kit' }).success).toBe(true);
    expect(itemFormSchema.safeParse({ ...validPayload, title: 'A'.repeat(80) }).success).toBe(true);
    expect(itemFormSchema.safeParse({ ...validPayload, title: 'A'.repeat(81) }).success).toBe(
      false,
    );
  });

  it('rejects missing category, department, pickup spot, and invalid condition', () => {
    const parsed = itemFormSchema.safeParse({
      title: 'Valid kit',
      categoryId: '',
      departmentId: '0',
      condition: 'broken',
      pickupSpot: 'A',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      expect(flat.categoryId?.[0]).toBeTruthy();
      expect(flat.departmentId?.[0]).toBeTruthy();
      expect(flat.condition?.[0]).toBeTruthy();
      expect(flat.pickupSpot?.[0]).toBeTruthy();
    }
  });

  it('rejects notes longer than 2000 characters', () => {
    const parsed = itemFormSchema.safeParse({
      ...validPayload,
      description: 'x'.repeat(2001),
    });
    expect(parsed.success).toBe(false);
  });
});

describe('photo validation helpers', () => {
  it('accepts JPEG, PNG, and WebP files within 5 MB and max 4 count', () => {
    const files = [
      makeFile('a.jpg', 'image/jpeg', 200_000),
      makeFile('b.png', 'image/png', 1_000_000),
      makeFile('c.webp', 'image/webp', MAX_PHOTO_BYTES),
    ];
    const result = validatePhotoFiles(files, 0);
    expect(result.accepted).toHaveLength(3);
    expect(result.errors).toEqual([]);
  });

  it('rejects unsupported MIME types and oversized images with clear errors', () => {
    const files = [
      makeFile('bad.gif', 'image/gif', 100_000),
      makeFile('doc.pdf', 'application/pdf', 100_000),
      makeFile('huge.jpg', 'image/jpeg', MAX_PHOTO_BYTES + 1),
      makeFile('empty.png', 'image/png', 0),
    ];
    const result = validatePhotoFiles(files, 0);
    expect(result.accepted).toHaveLength(0);
    expect(result.errors).toHaveLength(4);
    expect(result.errors[0]).toMatch(/JPEG, PNG, or WebP/i);
    expect(result.errors[2]).toMatch(/5 MB/i);
  });

  it('caps total photos at MAX_ITEM_PHOTOS (4)', () => {
    const files = [
      makeFile('1.jpg', 'image/jpeg', 100_000),
      makeFile('2.jpg', 'image/jpeg', 100_000),
      makeFile('3.jpg', 'image/jpeg', 100_000),
    ];
    const result = validatePhotoFiles(files, 2);
    expect(result.accepted).toHaveLength(MAX_ITEM_PHOTOS - 2);
    expect(result.errors[0]).toMatch(/Only 4 photos/i);

    const full = validatePhotoFiles([makeFile('extra.jpg', 'image/jpeg', 100_000)], 4);
    expect(full.accepted).toHaveLength(0);
    expect(full.errors[0]).toMatch(/up to 4 photos/i);
  });

  it('formats byte sizes legibly', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });
});

describe('storage path builders and security guards', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const itemId = '22222222-2222-4222-8222-222222222222';
  const otherUser = '33333333-3333-4333-8333-333333333333';

  it('builds valid {user_id}/{item_id}/{uuid}.{ext} paths', () => {
    const p = buildItemImagePath(userId, itemId, 'image/webp', 'abc-123');
    expect(p).toBe(`${userId}/${itemId}/abc-123.webp`);
    expect(isValidOwnedItemImagePath(p, userId, itemId)).toBe(true);
  });

  it('blocks spoofing, traversal, external URLs, and wrong extensions', () => {
    expect(isValidOwnedItemImagePath(`${otherUser}/${itemId}/a.jpg`, userId, itemId)).toBe(false);
    expect(isValidOwnedItemImagePath(`${userId}/${itemId}/../a.jpg`, userId, itemId)).toBe(false);
    expect(isValidOwnedItemImagePath(`${userId}/${itemId}/sub/a.jpg`, userId, itemId)).toBe(false);
    expect(isValidOwnedItemImagePath('https://evil.example/a.jpg', userId, itemId)).toBe(false);
    expect(isValidOwnedItemImagePath(`${userId}/${itemId}/evil.svg`, userId, itemId)).toBe(false);
  });

  it('maps DB category names to matching fallback illustrations', () => {
    expect(getCategoryIllustration('Textbooks')).toBe('textbooks');
    expect(getCategoryIllustration('Calculators')).toBe('calculator');
    expect(getCategoryIllustration('Drawing tools')).toBe('drawing-kit');
    expect(getCategoryIllustration('Electronics')).toBe('arduino');
  });
});
