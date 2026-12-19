import { describe, expect, it } from 'vitest';
import { formatNotification, isValidAvatarPath } from '@/lib/utils/notifications';
import { isProtectedPath } from '@/lib/supabase/middleware';

const USER_ID = '11111111-1111-1111-1111-111111111111';
const OTHER_USER_ID = '22222222-2222-2222-2222-222222222222';
const ITEM_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

describe('formatNotification', () => {
  it('formats request_received notifications with requester name and deep link', () => {
    const view = formatNotification('request_received', {
      item_id: ITEM_ID,
      item_title: 'Arduino Uno Kit',
      requester_name: 'Meera Patel',
    });
    expect(view.type).toBe('request_received');
    expect(view.accent).toBe('persimmon');
    expect(view.title).toBe('New request received');
    expect(view.body).toContain('Meera Patel');
    expect(view.body).toContain('Arduino Uno Kit');
    expect(view.href).toBe(`/items/${ITEM_ID}`);
  });

  it('formats request_approved with pickup spot when provided', () => {
    const view = formatNotification('request_approved', {
      item_id: ITEM_ID,
      item_title: 'Digital Multimeter',
      pickup_spot: 'ECE Lab Desk',
    });
    expect(view.type).toBe('request_approved');
    expect(view.accent).toBe('available');
    expect(view.body).toContain('ECE Lab Desk');
    expect(view.href).toBe(`/items/${ITEM_ID}`);
  });

  it('formats request_declined with optional reason', () => {
    const withReason = formatNotification('request_declined', {
      item_id: ITEM_ID,
      item_title: 'Drafter',
      reason: 'Already promised to another lab.',
    });
    expect(withReason.type).toBe('request_declined');
    expect(withReason.accent).toBe('sand');
    expect(withReason.body).toContain('Already promised to another lab.');

    const withoutReason = formatNotification('request_declined', {
      item_title: 'Drafter',
    });
    expect(withoutReason.href).toBe('/dashboard');
    expect(withoutReason.body).toBe('Your request for "Drafter" was declined.');
  });

  it('formats request_cancelled notifications', () => {
    const view = formatNotification('request_cancelled', {
      item_id: ITEM_ID,
      item_title: 'Lab Coat',
      requester_name: 'Rohan',
    });
    expect(view.type).toBe('request_cancelled');
    expect(view.title).toBe('Request cancelled');
    expect(view.body).toContain('Rohan');
  });

  it('formats handover_confirmation_needed notifications', () => {
    const view = formatNotification('handover_confirmation_needed', {
      item_id: ITEM_ID,
      item_title: 'Breadboard Set',
    });
    expect(view.type).toBe('handover_confirmation_needed');
    expect(view.accent).toBe('butter');
    expect(view.title).toBe('Handover confirmation needed');
  });

  it('formats handover_completed notifications', () => {
    const view = formatNotification('handover_completed', {
      item_id: ITEM_ID,
      item_title: 'Breadboard Set',
    });
    expect(view.type).toBe('handover_completed');
    expect(view.accent).toBe('available');
    expect(view.title).toBe('Handover completed!');
  });

  it('falls back safely on unknown types and malformed payloads', () => {
    const view = formatNotification('future_event', null);
    expect(view.type).toBe('other');
    expect(view.accent).toBe('sand');
    expect(view.href).toBe('/dashboard');
    expect(view.body).toContain('an item');
  });
});

describe('isValidAvatarPath', () => {
  it('accepts valid own-folder jpeg, png, and webp paths', () => {
    expect(isValidAvatarPath(`${USER_ID}/avatar-1.jpg`, USER_ID)).toBe(true);
    expect(isValidAvatarPath(`${USER_ID}/avatar-2.jpeg`, USER_ID)).toBe(true);
    expect(isValidAvatarPath(`${USER_ID}/photo.png`, USER_ID)).toBe(true);
    expect(isValidAvatarPath(`${USER_ID}/photo.webp`, USER_ID)).toBe(true);
  });

  it('rejects paths belonging to another user', () => {
    expect(isValidAvatarPath(`${OTHER_USER_ID}/avatar.png`, USER_ID)).toBe(false);
  });

  it('rejects traversal, backslashes, nested paths, external URLs, and bad extensions', () => {
    expect(isValidAvatarPath(`${USER_ID}/../${OTHER_USER_ID}/avatar.png`, USER_ID)).toBe(false);
    expect(isValidAvatarPath(`${USER_ID}\\avatar.png`, USER_ID)).toBe(false);
    expect(isValidAvatarPath(`${USER_ID}/nested/avatar.png`, USER_ID)).toBe(false);
    expect(isValidAvatarPath(`https://evil.example/${USER_ID}/avatar.png`, USER_ID)).toBe(false);
    expect(isValidAvatarPath(`${USER_ID}/avatar.svg`, USER_ID)).toBe(false);
    expect(isValidAvatarPath(`${USER_ID}/avatar.gif`, USER_ID)).toBe(false);
    expect(isValidAvatarPath('', USER_ID)).toBe(false);
  });
});

describe('isProtectedPath (Phase 8 routes)', () => {
  it('protects /notifications, /saved, and /profile routes', () => {
    expect(isProtectedPath('/notifications')).toBe(true);
    expect(isProtectedPath('/saved')).toBe(true);
    expect(isProtectedPath('/profile')).toBe(true);
    expect(isProtectedPath('/profile/settings')).toBe(true);
    expect(isProtectedPath('/browse')).toBe(false);
    expect(isProtectedPath('/impact')).toBe(false);
  });
});
