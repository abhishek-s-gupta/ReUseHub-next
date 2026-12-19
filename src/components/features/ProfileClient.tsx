'use client';

import { useRef, useState, useTransition, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Camera, Loader2, LogOut, PlusCircle, Trash2 } from 'lucide-react';
import { Button, Card, CountUp, getButtonClasses, Input, Select, useToast } from '@/components/ui';
import { BrowseItemCard } from '@/components/features/BrowseItemCard';
import { DeleteAccountButton } from '@/components/features/DeleteAccountButton';
import { signOutAction } from '@/lib/actions/auth';
import { updateProfileAction } from '@/lib/actions/profile';
import type { ProfilePageData } from '@/lib/queries/profile';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { compressImageClientSide } from '@/lib/utils/image-compress';
import { extensionForMime, isAllowedPhotoMime } from '@/lib/validators/items';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB matching avatars bucket policy

export interface ProfileClientProps {
  data: ProfilePageData;
}

export function ProfileClient({ data }: ProfileClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(data.fullName ?? '');
  const [departmentId, setDepartmentId] = useState(data.departmentId ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(data.avatarUrl ?? null);
  const [avatarPath, setAvatarPath] = useState<string | null>(data.avatarPath ?? null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const busy = isPending || isUploading;

  const handleAvatarSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !data.userId) return;

    setError(null);

    if (!isAllowedPhotoMime(file.type)) {
      setError('Avatar must be a JPEG, PNG, or WebP image.');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setError('Avatar must be 2 MB or smaller.');
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase is not configured yet.');
      return;
    }

    setIsUploading(true);
    try {
      const compressed = await compressImageClientSide(file);
      const mime = isAllowedPhotoMime(compressed.file.type) ? compressed.file.type : 'image/jpeg';
      const newPath = `${data.userId}/${crypto.randomUUID()}.${extensionForMime(mime)}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(newPath, compressed.file, { contentType: mime, upsert: false });

      if (uploadError) {
        setError('Could not upload avatar. Please try again.');
        setIsUploading(false);
        return;
      }

      const saveRes = await updateProfileAction({
        fullName: fullName.trim() || data.fullName || 'Member',
        departmentId,
        avatarPath: newPath,
        previousAvatarPath: avatarPath,
      });

      if (!saveRes.ok) {
        await supabase.storage.from('avatars').remove([newPath]);
        setError(saveRes.error ?? 'Could not save avatar.');
        setIsUploading(false);
        return;
      }

      setAvatarPath(newPath);
      setAvatarUrl(saveRes.avatarUrl ?? null);
      toast({ title: 'Avatar updated!', variant: 'success' });
      router.refresh();
    } catch {
      setError('Something went wrong while uploading your avatar.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveAvatar = () => {
    if (!avatarPath) return;
    setError(null);
    startTransition(async () => {
      const res = await updateProfileAction({
        fullName: fullName.trim() || data.fullName || 'Member',
        departmentId,
        avatarPath: null,
        previousAvatarPath: avatarPath,
      });
      if (!res.ok) {
        setError(res.error ?? 'Could not remove avatar.');
        return;
      }
      setAvatarPath(null);
      setAvatarUrl(null);
      toast({ title: 'Avatar removed', variant: 'default' });
      router.refresh();
    });
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await updateProfileAction({ fullName, departmentId });
      if (!res.ok) {
        setError(res.fieldErrors?.fullName ?? res.error ?? 'Could not update profile.');
        return;
      }
      toast({ title: 'Profile saved', variant: 'success' });
      router.refresh();
    });
  };

  return (
    <div className="mt-8 flex flex-col gap-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form + Avatar Upload */}
        <Card surface="paper" radius="panel" className="p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-5 border-b border-sand pb-6">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-pine text-paper shadow-soft">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center font-display text-2xl font-extrabold">
                  {data.initials}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="font-display text-xl font-extrabold text-ink">{fullName || 'Member'}</p>
              <p className="font-sans text-xs text-mute">{data.email}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarSelected}
                  disabled={busy}
                  aria-label="Upload profile avatar"
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="dark"
                  size="sm"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {isUploading ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{avatarUrl ? 'Change avatar' : 'Upload avatar'}</span>
                </Button>
                {avatarUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={handleRemoveAvatar}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </Button>
                ) : null}
              </div>
              <p className="font-sans text-[11px] text-mute">JPEG, PNG or WebP · max 2 MB.</p>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm text-ink"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          ) : null}

          <form onSubmit={handleSave} className="mt-6 flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={busy}
              />
              <Select
                label="Department"
                value={departmentId}
                options={[{ value: '', label: 'Select a department' }, ...data.departments]}
                onChange={(e) => setDepartmentId(e.target.value)}
                disabled={busy || data.departments.length === 0}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" variant="primary" size="md" disabled={busy}>
                {isPending ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>

          <div className="mt-6 border-t border-sand pt-6">
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="md">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            </form>
          </div>
        </Card>

        {/* Reuse Count KPI Card */}
        <Card
          surface="pine"
          radius="panel"
          className="flex flex-col justify-between p-7 lg:col-span-4"
        >
          <p className="font-sans text-label font-semibold uppercase text-paper/75">
            Your reuse count
          </p>
          <div className="my-6">
            <p className="font-display text-7xl font-extrabold leading-none tracking-[-0.05em] text-butter">
              <CountUp value={data.reusedCount} />
            </p>
            <p className="mt-3 font-sans text-sm leading-relaxed text-paper/80">
              {data.reusedCount === 1
                ? 'item completed handover and stayed in circulation.'
                : 'items completed handover and stayed in circulation.'}
            </p>
          </div>
          <Link
            href="/impact"
            className={getButtonClasses({ variant: 'primary', size: 'sm', className: 'w-fit' })}
          >
            See campus impact
          </Link>
        </Card>
      </div>

      {/* Own Listings */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            Your listings ({data.listings.length})
          </h2>
          <Link href="/list" className={getButtonClasses({ variant: 'primary', size: 'sm' })}>
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>List an item</span>
          </Link>
        </div>

        {data.listings.length === 0 ? (
          <Card surface="paper" radius="panel" className="mt-5 p-10 text-center">
            <p className="font-sans text-sm text-mute">You haven&apos;t listed any items yet.</p>
          </Card>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.listings.map((item) => (
              <BrowseItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>

      {/* Danger Zone: Account deletion & anonymisation */}
      <DeleteAccountButton />
    </div>
  );
}
