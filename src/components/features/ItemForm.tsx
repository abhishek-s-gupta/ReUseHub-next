'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Archive, ArrowRight, Check, Loader2, Sparkles, Undo2 } from 'lucide-react';
import { Button, Input, Select, Skeleton, Tag, Textarea, useToast } from '@/components/ui';
import { PhotoDropzone, type PhotoSlotItem } from '@/components/features/PhotoDropzone';
import { ItemPreviewCard } from '@/components/features/ItemPreviewCard';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { PROHIBITED_ITEMS } from '@/config/site';
import { improveDescriptionAction, suggestListingAction } from '@/lib/actions/ai-assist';
import {
  archiveItemAction,
  createItemAction,
  updateItemAction,
  type EditableItemData,
  type LookupOption,
} from '@/lib/actions/items';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { compressImageClientSide } from '@/lib/utils/image-compress';
import { resizeFileForAi } from '@/lib/utils/image-resize-ai';
import { hasPrivateAddressRisk } from '@/lib/validators/safety';
import {
  buildItemImagePath,
  isAllowedPhotoMime,
  ITEM_CONDITION_OPTIONS,
  itemFormSchema,
  validatePhotoFiles,
  type ItemFormValues,
} from '@/lib/validators/items';
import { cn } from '@/lib/utils';

export interface ItemFormProps {
  mode: 'create' | 'edit';
  categories: readonly LookupOption[];
  departments: readonly LookupOption[];
  supabaseConfigured: boolean;
  lookupError?: string;
  currentUserId?: string | null;
  initialItem?: EditableItemData;
  aiAvailable?: boolean;
}

export function ItemForm({
  mode,
  categories,
  departments,
  supabaseConfigured,
  lookupError,
  currentUserId = null,
  initialItem,
  aiAvailable = false,
}: ItemFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const initialPhotos = useMemo<PhotoSlotItem[]>(
    () =>
      (initialItem?.images ?? []).map((img) => ({
        key: `existing-${img.id}`,
        previewUrl: img.publicUrl,
        label: `Photo ${img.position + 1}`,
        kind: 'existing',
        storagePath: img.path,
      })),
    [initialItem?.images],
  );

  const [photos, setPhotos] = useState<PhotoSlotItem[]>(initialPhotos);
  const [coverKey, setCoverKey] = useState<string | null>(initialPhotos[0]?.key ?? null);
  const [removedExistingPaths, setRemovedExistingPaths] = useState<string[]>([]);
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [photosDirty, setPhotosDirty] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isImproving, setIsImproving] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPersonWarning, setAiPersonWarning] = useState(false);
  const [aiSuggestedFields, setAiSuggestedFields] = useState<
    Partial<Record<'title' | 'categoryId' | 'condition' | 'description', boolean>>
  >({});
  const [aiPreviousSnapshot, setAiPreviousSnapshot] = useState<Pick<
    ItemFormValues,
    'title' | 'categoryId' | 'condition' | 'description'
  > | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: {
      title: initialItem?.title ?? '',
      categoryId: initialItem?.categoryId ?? '',
      departmentId: initialItem?.departmentId ?? '',
      condition: initialItem?.condition ?? 'good',
      pickupSpot: initialItem?.pickupSpot ?? '',
      description: initialItem?.description ?? '',
    },
  });

  const watchedTitle = watch('title');
  const watchedCategoryId = watch('categoryId');
  const watchedDepartmentId = watch('departmentId');
  const watchedCondition = watch('condition');
  const watchedPickupSpot = watch('pickupSpot');
  const watchedDescription = watch('description');

  const formDirty = isDirty || photosDirty;
  const busy = isPending || isSubmitting || isArchiving || isSuggesting || isImproving;

  // Warn before closing/reloading tab with unsaved edits (allow seamless redirect after successful save)
  const skipLeaveWarningRef = useRef(false);
  useUnsavedChanges(formDirty && !skipLeaveWarningRef.current);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const selectedCategoryName = categories.find((c) => c.value === watchedCategoryId)?.label;
  const selectedDepartmentName = departments.find((d) => d.value === watchedDepartmentId)?.label;

  const activeCoverPhoto = photos.find((p) => p.key === coverKey) ?? photos[0] ?? null;

  // Live step progress indicators matching PDF page 7
  const detailsDone =
    watchedTitle.trim().length >= 3 && Boolean(watchedCategoryId) && Boolean(watchedDepartmentId);
  const photosDone = photos.length > 0;
  const pickupDone = watchedPickupSpot.trim().length >= 2;

  const handleAddFiles = async (incomingFiles: File[]) => {
    const validation = validatePhotoFiles(incomingFiles, photos.length);
    setPhotoErrors(validation.errors);

    if (validation.accepted.length === 0) return;

    const prepared: PhotoSlotItem[] = [];
    for (const file of validation.accepted) {
      const compressed = await compressImageClientSide(file);
      const previewUrl = URL.createObjectURL(compressed.file);
      objectUrlsRef.current.add(previewUrl);
      prepared.push({
        key: `new-${crypto.randomUUID()}`,
        previewUrl,
        label: file.name,
        kind: 'new',
        file: compressed.file,
        originalBytes: compressed.originalBytes,
        compressedBytes: compressed.compressedBytes,
        wasCompressed: compressed.wasCompressed,
      });
    }

    setPhotos((prev) => {
      const next = [...prev, ...prepared];
      if (!coverKey && next[0]) {
        setCoverKey(next[0].key);
      }
      return next;
    });
    setPhotosDirty(true);
  };

  const handleRemovePhoto = (key: string) => {
    setPhotoErrors([]);
    setPhotos((prev) => {
      const target = prev.find((p) => p.key === key);
      if (target) {
        if (target.kind === 'existing' && target.storagePath) {
          setRemovedExistingPaths((old) => [...old, target.storagePath!]);
        }
        if (target.kind === 'new') {
          URL.revokeObjectURL(target.previewUrl);
          objectUrlsRef.current.delete(target.previewUrl);
        }
      }
      const next = prev.filter((p) => p.key !== key);
      if (coverKey === key) {
        setCoverKey(next[0]?.key ?? null);
      }
      return next;
    });
    setPhotosDirty(true);
  };

  const handleSetCover = (key: string) => {
    setCoverKey(key);
    setPhotosDirty(true);
  };

  const handleSafeCancel = () => {
    if (formDirty && !skipLeaveWarningRef.current) {
      const leave = window.confirm(
        'You have unsaved changes. Are you sure you want to leave without saving?',
      );
      if (!leave) return;
    }
    router.back();
  };

  const onSubmit = (values: ItemFormValues) => {
    setServerError(null);

    if (!supabaseConfigured) {
      setServerError(
        'Supabase is not configured yet. Copy .env.example to .env.local and add your project credentials to publish listings.',
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase || !currentUserId) {
      setServerError('Please sign in to publish or update your listing.');
      return;
    }

    const itemId = mode === 'edit' && initialItem ? initialItem.id : crypto.randomUUID();

    // Order photos so the chosen cover photo is always first (position 0)
    const orderedSlots = activeCoverPhoto
      ? [activeCoverPhoto, ...photos.filter((p) => p.key !== activeCoverPhoto.key)]
      : photos;

    startTransition(async () => {
      const uploadedPaths: string[] = [];

      try {
        const finalPaths: string[] = [];

        for (let i = 0; i < orderedSlots.length; i++) {
          const slot = orderedSlots[i];
          if (!slot) continue;

          if (slot.kind === 'existing' && slot.storagePath) {
            finalPaths.push(slot.storagePath);
            continue;
          }

          if (slot.kind === 'new' && slot.file) {
            setUploadStatus(`Uploading photo ${i + 1} of ${orderedSlots.length}…`);
            const mime = isAllowedPhotoMime(slot.file.type) ? slot.file.type : 'image/jpeg';
            const ownerFolder =
              mode === 'edit' && initialItem ? initialItem.ownerId : currentUserId;
            const storagePath = buildItemImagePath(ownerFolder, itemId, mime, crypto.randomUUID());

            const { error: uploadError } = await supabase.storage
              .from('item-images')
              .upload(storagePath, slot.file, {
                contentType: mime,
                upsert: false,
              });

            if (uploadError) {
              // Clean up any files uploaded earlier in this attempt before bailing
              if (uploadedPaths.length > 0) {
                await supabase.storage.from('item-images').remove(uploadedPaths);
              }
              setUploadStatus(null);
              setServerError(
                `Failed to upload "${slot.label}". No listing changes were saved — please try again.`,
              );
              return;
            }

            uploadedPaths.push(storagePath);
            finalPaths.push(storagePath);
          }
        }

        setUploadStatus(mode === 'edit' ? 'Saving changes…' : 'Publishing listing…');

        const result =
          mode === 'edit' && initialItem
            ? await updateItemAction({
                ...values,
                itemId,
                orderedImagePaths: finalPaths,
                newUploadedPaths: uploadedPaths,
                removedPaths: removedExistingPaths,
              })
            : await createItemAction({
                ...values,
                itemId,
                imagePaths: finalPaths,
              });

        setUploadStatus(null);

        if (!result.ok) {
          if (result.fieldErrors?.title) setError('title', { message: result.fieldErrors.title });
          if (result.fieldErrors?.categoryId) {
            setError('categoryId', { message: result.fieldErrors.categoryId });
          }
          if (result.fieldErrors?.departmentId) {
            setError('departmentId', { message: result.fieldErrors.departmentId });
          }
          if (result.fieldErrors?.pickupSpot) {
            setError('pickupSpot', { message: result.fieldErrors.pickupSpot });
          }
          if (result.fieldErrors?.description) {
            setError('description', { message: result.fieldErrors.description });
          }
          if (result.fieldErrors?.photos) {
            setPhotoErrors([result.fieldErrors.photos]);
          }
          setServerError(result.error ?? 'Could not save listing. Please try again.');
          return;
        }

        skipLeaveWarningRef.current = true;
        toast({
          title: mode === 'edit' ? 'Changes saved' : 'Listing published!',
          description:
            mode === 'edit'
              ? 'Your item details and photos are updated.'
              : 'Students across campus can now discover your item.',
          variant: 'success',
        });

        router.push(`/items/${result.itemId ?? itemId}`);
        router.refresh();
      } catch {
        if (uploadedPaths.length > 0) {
          await supabase.storage.from('item-images').remove(uploadedPaths);
        }
        setUploadStatus(null);
        setServerError('Something went wrong while saving. Any uploaded photos were cleaned up.');
      }
    });
  };

  const handleArchive = async () => {
    if (!initialItem) return;
    setIsArchiving(true);
    setServerError(null);
    const result = await archiveItemAction(initialItem.id);
    setIsArchiving(false);

    if (!result.ok) {
      setServerError(result.error ?? 'Could not archive listing.');
      setConfirmArchive(false);
      return;
    }

    skipLeaveWarningRef.current = true;
    toast({
      title: 'Listing archived',
      description: 'It is now hidden from browse results.',
      variant: 'default',
    });
    router.push('/dashboard');
    router.refresh();
  };

  const handleSuggestDetails = async () => {
    const target = activeCoverPhoto ?? photos[0];
    if (!target) return;

    setAiError(null);
    setAiPersonWarning(false);
    setIsSuggesting(true);

    try {
      const payload =
        target.kind === 'new' && target.file
          ? await resizeFileForAi(target.file).then((r) => ({
              imageBase64: r.base64,
              mimeType: r.mimeType,
            }))
          : target.storagePath
            ? { imagePath: target.storagePath }
            : null;

      if (!payload) {
        setAiError('Upload a photo first to generate suggestions.');
        return;
      }

      const res = await suggestListingAction(payload);
      if (!res.ok || !res.suggestion) {
        setAiError(res.error ?? 'Could not suggest details right now.');
        return;
      }

      setAiPreviousSnapshot({
        title: watchedTitle,
        categoryId: watchedCategoryId,
        condition: watchedCondition,
        description: watchedDescription ?? '',
      });

      const s = res.suggestion;
      const matchedCat = categories.find(
        (c) => c.label.trim().toLowerCase() === s.category.trim().toLowerCase(),
      );

      setValue('title', s.title, { shouldDirty: true, shouldValidate: true });
      if (matchedCat) {
        setValue('categoryId', matchedCat.value, { shouldDirty: true, shouldValidate: true });
      }
      setValue('condition', s.condition, { shouldDirty: true, shouldValidate: true });
      setValue('description', s.description, { shouldDirty: true, shouldValidate: true });

      setAiSuggestedFields({
        title: true,
        categoryId: Boolean(matchedCat),
        condition: true,
        description: true,
      });
      setAiPersonWarning(Boolean(s.containsPerson));

      toast({
        title: 'AI suggestions ready',
        description: 'Review and edit any field before saving.',
        variant: 'success',
      });
    } catch {
      setAiError('Could not analyse the photo right now. Please fill in the form manually.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleDiscardSuggestions = () => {
    if (!aiPreviousSnapshot) return;
    setValue('title', aiPreviousSnapshot.title, { shouldDirty: true });
    setValue('categoryId', aiPreviousSnapshot.categoryId, { shouldDirty: true });
    setValue('condition', aiPreviousSnapshot.condition, { shouldDirty: true });
    setValue('description', aiPreviousSnapshot.description, { shouldDirty: true });
    setAiSuggestedFields({});
    setAiPreviousSnapshot(null);
    setAiPersonWarning(false);
    toast({ title: 'Suggestions discarded', variant: 'default', duration: 2500 });
  };

  const handleImproveDescription = async () => {
    setAiError(null);
    if (!watchedDescription || watchedDescription.trim().length < 5) {
      setAiError('Add a short note first so AI can improve it.');
      return;
    }
    setIsImproving(true);
    try {
      const res = await improveDescriptionAction({
        title: watchedTitle.trim() || 'Campus item',
        description: watchedDescription.trim(),
        category: selectedCategoryName,
      });
      if (!res.ok || !res.description) {
        setAiError(res.error ?? 'Could not improve description right now.');
        return;
      }
      if (!aiPreviousSnapshot) {
        setAiPreviousSnapshot({
          title: watchedTitle,
          categoryId: watchedCategoryId,
          condition: watchedCondition,
          description: watchedDescription,
        });
      }
      setValue('description', res.description, { shouldDirty: true, shouldValidate: true });
      setAiSuggestedFields((prev) => ({ ...prev, description: true }));
      toast({ title: 'Description improved', variant: 'success', duration: 2500 });
    } catch {
      setAiError('Could not reach AI writing assist right now.');
    } finally {
      setIsImproving(false);
    }
  };

  const lookupsUnavailable = !supabaseConfigured || Boolean(lookupError);

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      {/* Header matching PDF page 7 */}
      <h1 className="font-display text-[clamp(48px,7vw,92px)] font-extrabold leading-[0.9] tracking-[-0.045em] text-ink">
        {mode === 'edit' ? (
          <>
            Edit your
            <br />
            <span className="text-persimmon">listing.</span>
          </>
        ) : (
          <>
            List it.
            <br />
            <span className="text-persimmon">Let it go.</span>
          </>
        )}
      </h1>

      {/* Dynamic step indicator row */}
      <ol
        aria-label="Listing progress"
        className="mt-7 flex flex-wrap items-center gap-5 font-sans text-sm font-semibold text-ink sm:gap-7"
      >
        {[
          { num: '1', label: 'Details', done: detailsDone, active: true },
          { num: '2', label: 'Photos', done: photosDone, active: detailsDone },
          { num: '3', label: 'Pickup', done: pickupDone, active: detailsDone && photosDone },
        ].map((step) => (
          <li key={step.num} className="inline-flex items-center gap-2.5">
            <span
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-full font-display text-xs font-extrabold transition-colors',
                step.done
                  ? 'bg-pine text-paper'
                  : step.active
                    ? 'bg-persimmon text-ink'
                    : 'bg-sand text-ink',
              )}
            >
              {step.done ? <Check className="h-4 w-4" aria-hidden="true" /> : step.num}
            </span>
            <span className={cn(!step.active && !step.done && 'text-mute')}>{step.label}</span>
          </li>
        ))}
      </ol>

      {!supabaseConfigured ? (
        <div
          role="status"
          className="mt-8 flex items-start gap-2.5 rounded-input border border-butter bg-butter/40 p-4 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Supabase credentials are not configured yet. Categories and departments load from the
            database once <code className="rounded bg-paper px-1 py-0.5 text-xs">.env.local</code>{' '}
            is connected. You can still preview photos, live card updates, and validation here.
          </p>
        </div>
      ) : lookupError ? (
        <div
          role="alert"
          className="mt-8 flex items-start gap-2.5 rounded-input border border-ink/20 bg-persimmon/20 p-4 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{lookupError}</p>
        </div>
      ) : null}

      {formDirty ? (
        <p className="mt-6 font-sans text-xs font-semibold text-mute">
          Unsaved changes — you&apos;ll be asked before leaving this page.
        </p>
      ) : null}

      <div className="mt-8 grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Left: Form + Dropzone */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-6 lg:col-span-7"
        >
          <PhotoDropzone
            photos={photos}
            coverKey={activeCoverPhoto?.key ?? null}
            errors={photoErrors}
            disabled={busy}
            onAddFiles={handleAddFiles}
            onRemovePhoto={handleRemovePhoto}
            onSetCover={handleSetCover}
          />

          {/* AI Listing Assist bar (gracefully hidden when ANTHROPIC_API_KEY is unset) */}
          {aiAvailable && photos.length > 0 ? (
            <div className="flex flex-col gap-3 rounded-card border border-sand bg-paper p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="dark"
                    size="sm"
                    disabled={busy}
                    onClick={handleSuggestDetails}
                  >
                    {isSuggesting ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{isSuggesting ? 'Analysing photo…' : 'Suggest details'}</span>
                  </Button>

                  {aiPreviousSnapshot ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={handleDiscardSuggestions}
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Discard suggestions</span>
                    </Button>
                  ) : null}
                </div>
              </div>

              <p className="font-sans text-[11px] leading-relaxed text-mute">
                Your photo is analysed by AI to suggest listing details. AI output is not stored
                unless you save the listing.
              </p>

              {isSuggesting ? (
                <div
                  className="space-y-2 pt-1"
                  aria-busy="true"
                  aria-label="Generating suggestions"
                >
                  <Skeleton variant="text" className="h-3.5 w-2/3" />
                  <Skeleton variant="text" className="h-3.5 w-1/2" />
                </div>
              ) : null}

              {aiPersonWarning ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-input border border-butter bg-butter/40 p-3 font-sans text-xs font-medium text-ink"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    This photo appears to contain a person. For campus privacy, please consider
                    retaking it showing only the item.
                  </p>
                </div>
              ) : null}

              {aiError ? (
                <p role="alert" className="font-sans text-xs font-medium text-ink">
                  {aiError}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            {aiSuggestedFields.title ? (
              <Tag variant="butter" className="w-fit">
                AI suggested
              </Tag>
            ) : null}
            <Input
              label="Item name"
              placeholder="e.g. Arduino starter set"
              error={errors.title?.message}
              disabled={busy}
              {...register('title')}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              {aiSuggestedFields.categoryId ? (
                <Tag variant="butter" className="w-fit">
                  AI suggested
                </Tag>
              ) : null}
              <Select
                label="Category"
                placeholder={
                  lookupsUnavailable ? 'Connect DB to load categories' : 'Select a category'
                }
                options={categories}
                disabled={busy || categories.length === 0}
                error={errors.categoryId?.message}
                {...register('categoryId')}
              />
            </div>

            <div className="flex flex-col justify-end">
              <Select
                label="Department"
                placeholder={
                  lookupsUnavailable ? 'Connect DB to load departments' : 'Select a department'
                }
                options={departments}
                disabled={busy || departments.length === 0}
                error={errors.departmentId?.message}
                {...register('departmentId')}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Input
              label="Pickup spot"
              placeholder="e.g. Central Library Desk, Main Canteen Plaza"
              hint="Choose a public campus location — never share a home or hostel-room address."
              error={errors.pickupSpot?.message}
              disabled={busy}
              {...register('pickupSpot')}
            />
            {hasPrivateAddressRisk(watchedPickupSpot) ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-input border border-butter bg-butter/40 p-3 font-sans text-xs font-medium text-ink"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  Avoid sharing a home or hostel-room address. Please use a public campus location
                  like the library, canteen, department office, or lab block.
                </p>
              </div>
            ) : null}
          </div>

          {/* Condition Pill Chips matching screenshot */}
          <fieldset className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <legend className="font-sans text-label font-semibold uppercase text-mute">
                Condition
              </legend>
              {aiSuggestedFields.condition ? <Tag variant="butter">AI suggested</Tag> : null}
            </div>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Condition">
              {ITEM_CONDITION_OPTIONS.map((option) => {
                const selected = watchedCondition === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={busy}
                    onClick={() =>
                      setValue('condition', option.value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      'inline-flex min-h-[44px] items-center rounded-pill border px-5 font-sans text-sm font-semibold transition-all duration-150',
                      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                      selected
                        ? 'border-ink bg-ink text-paper'
                        : 'border-sand bg-paper text-ink hover:border-ink/60',
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            {errors.condition?.message ? (
              <p role="alert" className="font-sans text-xs font-medium text-ink">
                {errors.condition.message}
              </p>
            ) : null}
          </fieldset>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {aiSuggestedFields.description ? (
                <Tag variant="butter" className="w-fit">
                  AI suggested
                </Tag>
              ) : (
                <span />
              )}
              {mode === 'edit' && aiAvailable ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={handleImproveDescription}
                >
                  {isImproving ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isImproving ? 'Improving…' : 'Improve my description'}</span>
                </Button>
              ) : null}
            </div>
            <Textarea
              label="Notes"
              rows={4}
              placeholder="What's included? Anything to know?"
              hint="Optional · up to 2,000 characters."
              error={errors.description?.message}
              disabled={busy}
              {...register('description')}
            />
          </div>

          {/* Prohibited items reminder synced with /guidelines */}
          <div className="rounded-input border border-sand bg-paper/70 p-4 font-sans text-xs leading-relaxed text-mute">
            <p className="font-semibold text-ink">
              Prohibited items — not allowed on campus reuse listings:
            </p>
            <p className="mt-1">
              {PROHIBITED_ITEMS.map((item) => item.label).join(' · ')}.{' '}
              <Link
                href="/guidelines"
                className="font-semibold text-ink underline hover:text-ink/75"
              >
                Read community guidelines
              </Link>
            </p>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm font-medium text-ink"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{serverError}</p>
            </div>
          ) : null}

          {/* Submit + Cancel + Archive actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" variant="primary" size="lg" disabled={busy}>
              {busy && !isArchiving ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  <span>{uploadStatus ?? 'Saving…'}</span>
                </>
              ) : (
                <>
                  <span>{mode === 'edit' ? 'Save changes' : 'List item'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={handleSafeCancel}
            >
              Cancel
            </Button>

            {mode === 'edit' && initialItem && initialItem.status !== 'handed_over' && (
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {confirmArchive ? (
                  <>
                    <Button
                      type="button"
                      variant="dark"
                      size="md"
                      disabled={busy}
                      onClick={handleArchive}
                    >
                      {isArchiving ? (
                        <Loader2
                          className="h-4 w-4 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Confirm archive</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      disabled={busy}
                      onClick={() => setConfirmArchive(false)}
                    >
                      Keep
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    disabled={busy}
                    onClick={() => setConfirmArchive(true)}
                  >
                    <Archive className="h-4 w-4" aria-hidden="true" />
                    <span>Archive listing</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        </form>

        {/* Right: Sticky Live Preview Card */}
        <div className="lg:sticky lg:top-[104px] lg:col-span-5">
          <ItemPreviewCard
            title={watchedTitle}
            departmentName={selectedDepartmentName}
            categoryName={selectedCategoryName}
            condition={watchedCondition}
            pickupSpot={watchedPickupSpot}
            coverUrl={activeCoverPhoto?.previewUrl ?? null}
            status={initialItem?.status ?? 'available'}
          />
        </div>
      </div>
    </section>
  );
}
