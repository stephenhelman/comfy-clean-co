'use server'

import { revalidatePath } from 'next/cache'
import { del } from '@vercel/blob'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { logActivity, ACTIVITY_EVENTS, type ActivityEventType } from '@/lib/activityLog'
import { hasPermission, type Role } from '@/lib/permissions'
import { GALLERY_BLOB_PREFIX, GALLERY_TYPES } from '@/lib/galleryTypes'

async function requireManager() {
  const session = await auth()
  if (!session?.user?.active || !hasPermission(session.user.role as Role, 'gallery.manage')) {
    throw new Error('Unauthorized')
  }
  return session
}

/** Only accept URLs that point at our gallery prefix in a public Blob store. */
const blobUrl = z.string().url().refine((value) => {
  const url = new URL(value)
  return (
    url.protocol === 'https:' &&
    url.hostname.endsWith('.public.blob.vercel-storage.com') &&
    url.pathname.startsWith(`/${GALLERY_BLOB_PREFIX}`)
  )
}, 'Not a gallery upload')

const textSchema = z.object({
  description: z.string().trim().min(1, 'Description is required').max(300),
  descriptionEs: z.string().trim().max(300).optional(),
  published: z.boolean(),
})

const createSchema = textSchema
  .extend({
    type: z.enum(GALLERY_TYPES),
    imageUrl: blobUrl,
    afterImageUrl: blobUrl.optional(),
  })
  .refine((d) => (d.type === 'before_after') === Boolean(d.afterImageUrl), {
    message: 'Before / after needs two photos; other types take one',
  })

async function record(
  session: Awaited<ReturnType<typeof requireManager>>,
  eventType: ActivityEventType,
  description: string,
) {
  await logActivity({
    eventType,
    description,
    linkPath: '/gallery',
    actorName: session.user.name ?? undefined,
    actorId: session.user.id,
  })
  revalidatePath('/gallery')
}

export async function createGalleryItem(input: z.input<typeof createSchema>) {
  const session = await requireManager()
  const data = createSchema.parse(input)

  const last = await db.galleryItem.aggregate({ _min: { sortOrder: true } })

  await db.galleryItem.create({
    data: {
      ...data,
      descriptionEs: data.descriptionEs || null,
      // New photos go to the front.
      sortOrder: (last._min.sortOrder ?? 0) - 1,
    },
  })

  await record(session, ACTIVITY_EVENTS.GALLERY_ITEM_ADDED, `Gallery photo added: ${data.description}`)
}

export async function updateGalleryItem(id: string, input: z.input<typeof textSchema>) {
  const session = await requireManager()
  const data = textSchema.parse(input)

  await db.galleryItem.update({
    where: { id },
    data: { ...data, descriptionEs: data.descriptionEs || null },
  })

  await record(session, ACTIVITY_EVENTS.GALLERY_ITEM_UPDATED, `Gallery photo updated: ${data.description}`)
}

/** Swap an item with its neighbor, then renumber so the order stays gap-free. */
export async function moveGalleryItem(id: string, direction: -1 | 1) {
  await requireManager()

  const items = await db.galleryItem.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    select: { id: true },
  })
  const from = items.findIndex((i) => i.id === id)
  const to = from + direction
  if (from < 0 || to < 0 || to >= items.length) return
  ;[items[from], items[to]] = [items[to], items[from]]

  await db.$transaction(
    items.map((item, index) => db.galleryItem.update({ where: { id: item.id }, data: { sortOrder: index } })),
  )
  revalidatePath('/gallery')
}

export async function deleteGalleryItem(id: string) {
  const session = await requireManager()
  const item = await db.galleryItem.delete({ where: { id } })

  try {
    await del([item.imageUrl, item.afterImageUrl].filter((u): u is string => Boolean(u)))
  } catch (err) {
    // The row is gone, so the site no longer shows it; log the leftover files.
    console.error('Gallery blob delete failed:', item.imageUrl, item.afterImageUrl, err)
  }

  await record(session, ACTIVITY_EVENTS.GALLERY_ITEM_DELETED, `Gallery photo deleted: ${item.description}`)
}

/** Remove files that were uploaded for an item that then failed to save. */
export async function discardGalleryUploads(urls: string[]) {
  await requireManager()
  const valid = urls.filter((u) => blobUrl.safeParse(u).success)
  if (valid.length === 0) return

  const used = await db.galleryItem.findMany({
    where: { OR: [{ imageUrl: { in: valid } }, { afterImageUrl: { in: valid } }] },
    select: { imageUrl: true, afterImageUrl: true },
  })
  const inUse = new Set(used.flatMap((i) => [i.imageUrl, i.afterImageUrl]))
  const orphaned = valid.filter((u) => !inUse.has(u))
  if (orphaned.length > 0) await del(orphaned)
}
