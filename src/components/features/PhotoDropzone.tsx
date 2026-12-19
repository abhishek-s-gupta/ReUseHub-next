'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, Star, Trash2, UploadCloud } from 'lucide-react';
import { Button, Tag } from '@/components/ui';
import { formatBytes, MAX_ITEM_PHOTOS } from '@/lib/validators/items';
import { cn } from '@/lib/utils';

export interface PhotoSlotItem {
  key: string;
  previewUrl: string;
  label: string;
  kind: 'existing' | 'new';
  /** Existing storage path in Supabase (for already-uploaded images) */
  storagePath?: string;
  /** Original/compressed local file metadata */
  file?: File;
  originalBytes?: number;
  compressedBytes?: number;
  wasCompressed?: boolean;
}

export interface PhotoDropzoneProps {
  photos: readonly PhotoSlotItem[];
  coverKey: string | null;
  errors: readonly string[];
  disabled?: boolean;
  onAddFiles: (files: File[]) => void;
  onRemovePhoto: (key: string) => void;
  onSetCover: (key: string) => void;
}

export function PhotoDropzone({
  photos,
  coverKey,
  errors,
  disabled = false,
  onAddFiles,
  onRemovePhoto,
  onSetCover,
}: PhotoDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isFull = photos.length >= MAX_ITEM_PHOTOS;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;
    onAddFiles(Array.from(fileList));
    // Reset input value so selecting the same file again after removal still triggers onChange
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled || isFull) return;
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || isFull) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) {
      onAddFiles(files);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Dashed Dropzone Panel matching screenshot */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col items-center justify-center rounded-card border-2 border-dashed bg-paper px-6 py-10 text-center transition-colors duration-200 sm:py-12',
          isDragging ? 'border-persimmon bg-butter/20' : 'border-ink/35 hover:border-ink/60',
          (disabled || isFull) && 'opacity-70',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={disabled || isFull}
          aria-label="Upload item photos"
          className="sr-only"
        />

        <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-bone text-ink">
          <UploadCloud className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
          Drop photos here
        </p>
        <p className="mt-1.5 max-w-[360px] font-sans text-sm text-mute">
          Up to {MAX_ITEM_PHOTOS} photos. Clear light, one item per photo. JPEG, PNG or WebP (max 5
          MB each).
        </p>

        <Button
          type="button"
          variant="dark"
          size="md"
          disabled={disabled || isFull}
          onClick={() => inputRef.current?.click()}
          className="mt-5 px-7"
        >
          {isFull ? 'Max 4 photos added' : 'Choose files'}
        </Button>

        <p className="mt-3 font-sans text-xs text-mute">
          {photos.length} / {MAX_ITEM_PHOTOS} photos selected
        </p>
      </div>

      {/* Validation error banner for rejected files */}
      {errors.length > 0 ? (
        <div
          role="alert"
          className="flex flex-col gap-1.5 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm text-ink"
        >
          {errors.map((err, idx) => (
            <div key={`${err}-${idx}`} className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      ) : null}

      {/* Thumbnail Previews with Cover Picker & Remove Controls */}
      {photos.length > 0 ? (
        <ul
          aria-label="Selected item photos"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
        >
          {photos.map((photo, index) => {
            const isCover = photo.key === coverKey || (!coverKey && index === 0);
            return (
              <li
                key={photo.key}
                className={cn(
                  'group relative overflow-hidden rounded-[18px] border bg-paper p-1.5 shadow-soft transition-colors',
                  isCover ? 'border-2 border-persimmon' : 'border-sand',
                )}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[12px] bg-bone">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.previewUrl}
                    alt={`Preview of ${photo.label}`}
                    className="h-full w-full object-cover"
                  />

                  {isCover ? (
                    <Tag
                      variant="butter"
                      className="absolute left-1.5 top-1.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]"
                    >
                      <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      <span>Cover</span>
                    </Tag>
                  ) : null}
                </div>

                <div className="mt-2 flex items-center justify-between gap-1 px-0.5">
                  <button
                    type="button"
                    disabled={disabled || isCover}
                    onClick={() => onSetCover(photo.key)}
                    aria-label={
                      isCover ? `${photo.label} is the cover photo` : `Set ${photo.label} as cover`
                    }
                    className={cn(
                      'inline-flex min-h-[36px] flex-1 items-center justify-center rounded-pill px-2 font-sans text-[11px] font-semibold transition-colors',
                      isCover
                        ? 'cursor-default bg-bone text-mute'
                        : 'border border-sand bg-paper text-ink hover:bg-ink hover:text-paper',
                    )}
                  >
                    {isCover ? 'Cover' : 'Set cover'}
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRemovePhoto(photo.key)}
                    aria-label={`Remove ${photo.label}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sand bg-paper text-ink transition-colors hover:bg-persimmon hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {photo.wasCompressed && photo.originalBytes && photo.compressedBytes ? (
                  <p className="mt-1 truncate px-1 text-center font-sans text-[10px] font-medium text-pine">
                    {formatBytes(photo.originalBytes)} → {formatBytes(photo.compressedBytes)}
                  </p>
                ) : photo.originalBytes ? (
                  <p className="mt-1 truncate px-1 text-center font-sans text-[10px] text-mute">
                    {formatBytes(photo.originalBytes)}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
