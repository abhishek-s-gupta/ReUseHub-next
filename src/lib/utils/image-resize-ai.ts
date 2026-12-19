import type { AllowedAiImageMime } from '@/lib/validators/ai-assist';

export interface ResizedAiPayload {
  base64: string;
  mimeType: AllowedAiImageMime;
}

const MAX_DIMENSION = 1024;

/**
 * Resizes a File client-side to at most 1024px on its longest side and returns raw base64
 * (without data: prefix) for safe, low-cost transmission to the AI suggestion server action.
 */
export async function resizeFileForAi(file: File): Promise<ResizedAiPayload> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas 2D context unavailable.');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  const base64 = dataUrl.split(',')[1] ?? '';
  return { base64, mimeType: 'image/jpeg' };
}
