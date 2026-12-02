'use client'

/* eslint-disable @next/next/no-img-element */
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { upload } from '@vercel/blob/client'
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import {
  createGalleryItem,
  deleteGalleryItem,
  discardGalleryUploads,
  moveGalleryItem,
  updateGalleryItem,
} from '@/app/(admin)/gallery/actions'
import { GALLERY_BLOB_PREFIX, GALLERY_TYPES, GALLERY_TYPE_LABELS, type GalleryType } from '@/lib/galleryTypes'
import { prepareImage } from './prepareImage'

export interface GalleryRow {
  id: string
  type: GalleryType
  imageUrl: string
  afterImageUrl: string | null
  description: string
  descriptionEs: string | null
  published: boolean
}

const inputClass = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white'
const labelClass = 'block text-xs text-gray-500 mb-1'
const buttonClass =
  'px-4 py-2 text-sm bg-brand-navy text-white rounded-lg hover:bg-brand-navy/90 disabled:opacity-50'
const iconButtonClass = 'p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30'

async function uploadPhoto(file: File): Promise<string> {
  const image = await prepareImage(file)
  const blob = await upload(`${GALLERY_BLOB_PREFIX}photo.jpg`, image, {
    access: 'public',
    contentType: 'image/jpeg',
    handleUploadUrl: '/api/gallery/upload',
  })
  return blob.url
}

function AddForm() {
  const router = useRouter()
  const [type, setType] = useState<GalleryType>('solo')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pair = type === 'before_after'

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const first = data.get('image') as File
    const after = data.get('afterImage') as File | null
    const description = String(data.get('description')).trim()
    if (!description) { setError('Description is required'); return }

    setError('')
    setBusy(true)
    const uploaded: string[] = []
    try {
      uploaded.push(await uploadPhoto(first))
      if (pair && after) uploaded.push(await uploadPhoto(after))
      await createGalleryItem({
        type,
        imageUrl: uploaded[0],
        afterImageUrl: uploaded[1],
        description,
        descriptionEs: String(data.get('descriptionEs')),
        published: data.get('published') === 'on',
      })
      form.reset()
      setType('solo')
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed')
      if (uploaded.length > 0) void discardGalleryUploads(uploaded).catch(console.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      <h2 className="text-sm font-semibold text-gray-900">Add photos</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <label>
          <span className={labelClass}>Type</span>
          <select value={type} onChange={(e) => setType(e.target.value as GalleryType)} className={inputClass}>
            {GALLERY_TYPES.map((t) => <option key={t} value={t}>{GALLERY_TYPE_LABELS[t]}</option>)}
          </select>
        </label>
        <label>
          <span className={labelClass}>{pair ? 'Before photo' : 'Photo'}</span>
          <input name="image" type="file" accept="image/*" required className={inputClass} />
        </label>
        {pair && (
          <label>
            <span className={labelClass}>After photo</span>
            <input name="afterImage" type="file" accept="image/*" required className={inputClass} />
          </label>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className={labelClass}>Description</span>
          <input name="description" required maxLength={300} className={inputClass} />
        </label>
        <label>
          <span className={labelClass}>Spanish description (optional)</span>
          <input name="descriptionEs" maxLength={300} className={inputClass} />
        </label>
      </div>
      <p className="text-xs text-gray-500">
        These photos are public. Check for faces, family pictures, mail and house numbers before uploading.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input name="published" type="checkbox" defaultChecked /> Show on website
        </label>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? 'Uploading…' : 'Add to gallery'}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  )
}

function ItemCard({ item, isFirst, isLast }: { item: GalleryRow; isFirst: boolean; isLast: boolean }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const [draft, setDraft] = useState({
    description: item.description,
    descriptionEs: item.descriptionEs ?? '',
    published: item.published,
  })

  function run(action: () => Promise<unknown>, after?: () => void) {
    setError('')
    startTransition(async () => {
      try {
        await action()
        after?.()
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong')
      }
    })
  }

  const photos = [item.imageUrl, item.afterImageUrl].filter((u): u is string => Boolean(u))

  return (
    <li className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className={`grid ${photos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {photos.map((url, i) => (
          <img key={url} src={url} alt={`${item.description} (${i + 1})`} loading="lazy"
            className="aspect-[4/3] w-full object-cover bg-gray-100" />
        ))}
      </div>
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{GALLERY_TYPE_LABELS[item.type]}</span>
          {!item.published && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-700">Hidden</span>}
        </div>

        {editing ? (
          <div className="space-y-2">
            <input aria-label="Description" value={draft.description} maxLength={300} className={inputClass}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} />
            <input aria-label="Spanish description" placeholder="Spanish (optional)" value={draft.descriptionEs}
              maxLength={300} className={inputClass}
              onChange={(e) => setDraft((d) => ({ ...d, descriptionEs: e.target.value }))} />
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={draft.published}
                onChange={(e) => setDraft((d) => ({ ...d, published: e.target.checked }))} />
              Show on website
            </label>
            <div className="flex gap-2">
              <button type="button" disabled={pending || !draft.description.trim()} className={buttonClass}
                onClick={() => run(() => updateGalleryItem(item.id, draft), () => setEditing(false))}>
                Save
              </button>
              <button type="button" className="px-3 py-2 text-sm text-gray-500" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-800">{item.description}</p>
        )}

        <div className="flex items-center justify-end gap-1">
          <button type="button" aria-label="Move earlier" disabled={pending || isFirst} className={iconButtonClass}
            onClick={() => run(() => moveGalleryItem(item.id, -1))}>
            <ArrowUp className="w-4 h-4" />
          </button>
          <button type="button" aria-label="Move later" disabled={pending || isLast} className={iconButtonClass}
            onClick={() => run(() => moveGalleryItem(item.id, 1))}>
            <ArrowDown className="w-4 h-4" />
          </button>
          <button type="button" aria-label="Edit" disabled={pending} className={iconButtonClass}
            onClick={() => setEditing((v) => !v)}>
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" aria-label="Delete" disabled={pending} className={iconButtonClass}
            onClick={() => {
              if (window.confirm('Delete this gallery item and its photos?')) run(() => deleteGalleryItem(item.id))
            }}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </div>
    </li>
  )
}

export default function GalleryManager({ items }: { items: GalleryRow[] }) {
  return (
    <div className="p-6 max-w-screen-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Gallery</h1>
        <p className="text-sm text-gray-500">Photos shown on the website&apos;s Gallery page, in this order.</p>
      </div>
      <AddForm />
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No photos yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            // Keyed on content so the edit draft resets after a save.
            <ItemCard key={`${item.id}:${item.description}:${item.descriptionEs}:${item.published}`}
              item={item} isFirst={i === 0} isLast={i === items.length - 1} />
          ))}
        </ul>
      )}
    </div>
  )
}
