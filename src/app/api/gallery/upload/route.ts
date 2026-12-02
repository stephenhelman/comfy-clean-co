// Issues short-lived Vercel Blob client tokens so the admin browser can upload
// directly to Blob (Vercel Functions cap request bodies at 4.5 MB).
// The middleware matcher skips /api, so this route must authorize on its own.
import { NextResponse } from 'next/server'
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { auth } from '@/lib/auth'
import { hasPermission, type Role } from '@/lib/permissions'
import { GALLERY_BLOB_PREFIX, GALLERY_MAX_UPLOAD_BYTES } from '@/lib/galleryTypes'

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const session = await auth()
        if (!session?.user?.active || !hasPermission(session.user.role as Role, 'gallery.manage')) {
          throw new Error('Unauthorized')
        }
        if (!pathname.startsWith(GALLERY_BLOB_PREFIX)) throw new Error('Invalid upload path')

        return {
          // The browser re-encodes every photo to JPEG before uploading.
          allowedContentTypes: ['image/jpeg'],
          maximumSizeInBytes: GALLERY_MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
        }
      },
    })
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 })
  }
}
