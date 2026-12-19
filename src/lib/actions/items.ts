'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ItemCondition, ItemStatus } from '@/lib/supabase/database.types';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import {
  createItemServerSchema,
  isValidOwnedItemImagePath,
  isValidUuid,
  updateItemServerSchema,
  type CreateItemServerInput,
  type ItemActionResult,
  type UpdateItemServerInput,
} from '@/lib/validators/items';

export interface LookupOption {
  value: string;
  label: string;
}

export interface CatalogLookupsResult {
  categories: LookupOption[];
  departments: LookupOption[];
  configured: boolean;
  error?: string;
}

export interface EditableItemImage {
  id: string;
  path: string;
  position: number;
  publicUrl: string;
}

export interface EditableItemData {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  categoryId: string;
  departmentId: string;
  condition: ItemCondition;
  pickupSpot: string;
  status: ItemStatus;
  images: EditableItemImage[];
}

export type ItemEditLoadResult =
  | { state: 'ok'; item: EditableItemData; userId: string }
  | { state: 'unconfigured' }
  | { state: 'unauthenticated' }
  | { state: 'forbidden' }
  | { state: 'not_found' }
  | { state: 'error'; message: string };

export async function getCatalogLookups(): Promise<CatalogLookupsResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { categories: [], departments: [], configured: false };
  }

  try {
    const [catsRes, deptsRes] = await Promise.all([
      supabase.from('categories').select('id, name').order('name', { ascending: true }),
      supabase.from('departments').select('id, name').order('name', { ascending: true }),
    ]);

    if (catsRes.error || deptsRes.error) {
      return {
        categories: [],
        departments: [],
        configured: true,
        error: 'Could not load categories and departments from the database.',
      };
    }

    return {
      categories: (catsRes.data ?? []).map((row) => ({ value: String(row.id), label: row.name })),
      departments: (deptsRes.data ?? []).map((row) => ({ value: String(row.id), label: row.name })),
      configured: true,
    };
  } catch {
    return {
      categories: [],
      departments: [],
      configured: true,
      error: 'Unable to reach the database right now.',
    };
  }
}

async function cleanupStoragePaths(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  paths: readonly string[],
): Promise<void> {
  if (paths.length === 0) return;
  try {
    await supabase.storage.from('item-images').remove([...paths]);
  } catch {
    // Best-effort cleanup so original error always surfaces cleanly
  }
}

/**
 * Creates a new item + its item_images rows atomically with rollback cleanup.
 * If item insert or image-row insert fails, cleans up both DB row and uploaded storage files.
 */
export async function createItemAction(input: CreateItemServerInput): Promise<ItemActionResult> {
  const parsed = createItemServerSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      code: 'VALIDATION',
      error: 'Please check the highlighted fields and try again.',
      fieldErrors: {
        title: flat.title?.[0],
        categoryId: flat.categoryId?.[0],
        departmentId: flat.departmentId?.[0],
        condition: flat.condition?.[0],
        pickupSpot: flat.pickupSpot?.[0],
        description: flat.description?.[0],
        photos: flat.imagePaths?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error:
        'Supabase is not configured yet. Copy .env.example to .env.local and add your project credentials to list items.',
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Please sign in before listing an item.',
    };
  }

  const rate = checkRateLimit(`create-item:${user.id}`, 10, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'You are posting too quickly. Please wait a minute before listing another item.',
    };
  }

  const {
    itemId,
    title,
    categoryId,
    departmentId,
    condition,
    pickupSpot,
    description,
    imagePaths,
  } = parsed.data;

  // Verify every photo path strictly belongs to {user.id}/{itemId}/ (defense in depth on top of RLS)
  const ownedPaths = imagePaths.filter((path) => isValidOwnedItemImagePath(path, user.id, itemId));
  if (ownedPaths.length !== imagePaths.length) {
    if (ownedPaths.length > 0) {
      await cleanupStoragePaths(supabase, ownedPaths);
    }
    return {
      ok: false,
      code: 'VALIDATION',
      error: 'One or more uploaded photo paths are invalid.',
      fieldErrors: { photos: 'Please re-upload your photos and try again.' },
    };
  }

  let itemInserted = false;

  try {
    const { error: itemError } = await supabase.from('items').insert({
      id: itemId,
      owner_id: user.id,
      title,
      description: description && description.length > 0 ? description : null,
      category_id: Number(categoryId),
      department_id: Number(departmentId),
      condition,
      pickup_spot: pickupSpot,
      status: 'available',
    });

    if (itemError) {
      await cleanupStoragePaths(supabase, imagePaths);
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: 'Could not save your listing. Uploaded photos were cleaned up — please try again.',
      };
    }

    itemInserted = true;

    if (imagePaths.length > 0) {
      const imageRows = imagePaths.map((path, index) => ({
        item_id: itemId,
        path,
        position: index,
      }));

      const { error: imagesError } = await supabase.from('item_images').insert(imageRows);
      if (imagesError) {
        // Roll back both item row and uploaded storage files (zero half-created listings)
        await supabase.from('items').delete().eq('id', itemId).eq('owner_id', user.id);
        await cleanupStoragePaths(supabase, imagePaths);
        return {
          ok: false,
          code: 'SERVER_ERROR',
          error:
            'Photos could not be linked to your listing, so everything was rolled back cleanly. Please try again.',
        };
      }
    }

    revalidatePath('/');
    revalidatePath('/browse');
    revalidatePath('/dashboard');
    revalidatePath(`/items/${itemId}`);

    return { ok: true, itemId };
  } catch {
    if (itemInserted) {
      await supabase.from('items').delete().eq('id', itemId).eq('owner_id', user.id);
    }
    await cleanupStoragePaths(supabase, imagePaths);
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'Something went wrong while creating your listing. No partial data was kept.',
    };
  }
}

export async function getItemForEdit(itemId: string): Promise<ItemEditLoadResult> {
  if (!isValidUuid(itemId)) {
    return { state: 'not_found' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { state: 'unconfigured' };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { state: 'unauthenticated' };
    }

    const [{ data: profile }, { data: item, error: itemError }] = await Promise.all([
      supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
      supabase
        .from('items')
        .select(
          'id, owner_id, title, description, category_id, department_id, condition, pickup_spot, status',
        )
        .eq('id', itemId)
        .maybeSingle(),
    ]);

    if (itemError) {
      return { state: 'error', message: 'Could not load this listing.' };
    }

    if (!item) {
      return { state: 'not_found' };
    }

    const isAdmin = profile?.role === 'admin';
    if (item.owner_id !== user.id && !isAdmin) {
      return { state: 'forbidden' };
    }

    const { data: images } = await supabase
      .from('item_images')
      .select('id, path, position')
      .eq('item_id', item.id)
      .order('position', { ascending: true });

    const mappedImages: EditableItemImage[] = (images ?? []).map((img) => {
      const { data: publicUrlData } = supabase.storage.from('item-images').getPublicUrl(img.path);
      return {
        id: img.id,
        path: img.path,
        position: img.position,
        publicUrl: publicUrlData.publicUrl,
      };
    });

    return {
      state: 'ok',
      userId: item.owner_id,
      item: {
        id: item.id,
        ownerId: item.owner_id,
        title: item.title,
        description: item.description ?? '',
        categoryId: item.category_id ? String(item.category_id) : '',
        departmentId: item.department_id ? String(item.department_id) : '',
        condition: item.condition,
        pickupSpot: item.pickup_spot,
        status: item.status,
        images: mappedImages,
      },
    };
  } catch {
    return { state: 'error', message: 'Unable to load listing details right now.' };
  }
}

export async function updateItemAction(input: UpdateItemServerInput): Promise<ItemActionResult> {
  const parsed = updateItemServerSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      code: 'VALIDATION',
      error: 'Please check the highlighted fields and try again.',
      fieldErrors: {
        title: flat.title?.[0],
        categoryId: flat.categoryId?.[0],
        departmentId: flat.departmentId?.[0],
        condition: flat.condition?.[0],
        pickupSpot: flat.pickupSpot?.[0],
        description: flat.description?.[0],
        photos: flat.orderedImagePaths?.[0],
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error: 'Supabase is not configured yet.',
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };
  }

  const {
    itemId,
    title,
    categoryId,
    departmentId,
    condition,
    pickupSpot,
    description,
    orderedImagePaths,
    newUploadedPaths,
    removedPaths,
  } = parsed.data;

  const [{ data: profile }, { data: existing }] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    supabase.from('items').select('id, owner_id, status').eq('id', itemId).maybeSingle(),
  ]);

  if (!existing) {
    await cleanupStoragePaths(supabase, newUploadedPaths);
    return { ok: false, code: 'NOT_FOUND', error: 'Listing not found.' };
  }

  const isAdmin = profile?.role === 'admin';
  if (existing.owner_id !== user.id && !isAdmin) {
    await cleanupStoragePaths(supabase, newUploadedPaths);
    return { ok: false, code: 'FORBIDDEN', error: 'You do not have permission to edit this item.' };
  }

  for (const path of orderedImagePaths) {
    if (!isValidOwnedItemImagePath(path, existing.owner_id, itemId)) {
      await cleanupStoragePaths(supabase, newUploadedPaths);
      return {
        ok: false,
        code: 'VALIDATION',
        error: 'One or more photo paths are invalid.',
        fieldErrors: { photos: 'Please re-upload invalid photos and try again.' },
      };
    }
  }

  try {
    const { error: updateError } = await supabase
      .from('items')
      .update({
        title,
        description: description && description.length > 0 ? description : null,
        category_id: Number(categoryId),
        department_id: Number(departmentId),
        condition,
        pickup_spot: pickupSpot,
      })
      .eq('id', itemId);

    if (updateError) {
      await cleanupStoragePaths(supabase, newUploadedPaths);
      return { ok: false, code: 'SERVER_ERROR', error: 'Could not save your changes.' };
    }

    // Replace item_images rows cleanly so position 0 is always the cover photo
    const { error: deleteImgsError } = await supabase
      .from('item_images')
      .delete()
      .eq('item_id', itemId);

    if (deleteImgsError) {
      await cleanupStoragePaths(supabase, newUploadedPaths);
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: 'Could not update listing photos. Please try again.',
      };
    }

    if (orderedImagePaths.length > 0) {
      const { error: insertImgsError } = await supabase.from('item_images').insert(
        orderedImagePaths.map((path, index) => ({
          item_id: itemId,
          path,
          position: index,
        })),
      );

      if (insertImgsError) {
        await cleanupStoragePaths(supabase, newUploadedPaths);
        return {
          ok: false,
          code: 'SERVER_ERROR',
          error: 'Could not save new photo order. Please try again.',
        };
      }
    }

    // Only delete removed files that genuinely belong to the owner's item folder
    const safeRemoved = removedPaths.filter((path) =>
      isValidOwnedItemImagePath(path, existing.owner_id, itemId),
    );
    await cleanupStoragePaths(supabase, safeRemoved);

    revalidatePath('/');
    revalidatePath('/browse');
    revalidatePath('/dashboard');
    revalidatePath(`/items/${itemId}`);
    revalidatePath(`/items/${itemId}/edit`);

    return { ok: true, itemId };
  } catch {
    await cleanupStoragePaths(supabase, newUploadedPaths);
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'Failed to update listing. Please try again.',
    };
  }
}

export async function archiveItemAction(itemId: string): Promise<ItemActionResult> {
  if (!isValidUuid(itemId)) {
    return { ok: false, code: 'NOT_FOUND', error: 'Listing not found.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, code: 'UNCONFIGURED', error: 'Supabase is not configured yet.' };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, code: 'UNAUTHORIZED', error: 'Please sign in first.' };
  }

  const [{ data: profile }, { data: existing }] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    supabase.from('items').select('id, owner_id, status').eq('id', itemId).maybeSingle(),
  ]);

  if (!existing) {
    return { ok: false, code: 'NOT_FOUND', error: 'Listing not found.' };
  }

  const isAdmin = profile?.role === 'admin';
  if (existing.owner_id !== user.id && !isAdmin) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'You do not have permission to archive this item.',
    };
  }

  if (existing.status === 'handed_over') {
    return {
      ok: false,
      code: 'CONFLICT',
      error: 'Handed-over items are permanent reuse records and cannot be archived.',
    };
  }

  const { error } = await supabase.from('items').update({ status: 'archived' }).eq('id', itemId);

  if (error) {
    return { ok: false, code: 'SERVER_ERROR', error: 'Could not archive this listing.' };
  }

  revalidatePath('/');
  revalidatePath('/browse');
  revalidatePath('/dashboard');
  revalidatePath(`/items/${itemId}`);
  revalidatePath(`/items/${itemId}/edit`);

  return { ok: true, itemId };
}
