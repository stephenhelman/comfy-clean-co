import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { hasPermission, type Role } from '@/lib/permissions'
import GalleryManager from '@/components/admin/gallery/GalleryManager'
import type { GalleryType } from '@/lib/galleryTypes'

export const metadata = { title: 'Gallery' }

export default async function AdminGalleryPage() {
  const session = await auth()
  if (!session || !hasPermission(session.user.role as Role, 'gallery.view')) redirect('/dashboard')

  const items = await db.galleryItem.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  })

  return (
    <GalleryManager
      items={items.map((i) => ({
        id: i.id,
        type: i.type as GalleryType,
        imageUrl: i.imageUrl,
        afterImageUrl: i.afterImageUrl,
        description: i.description,
        descriptionEs: i.descriptionEs,
        published: i.published,
      }))}
    />
  )
}
