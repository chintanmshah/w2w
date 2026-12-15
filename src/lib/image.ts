export const PHOTO_MAX = 1600
export const THUMB_MAX = 400
const QUALITY = 0.85

export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

function render(bitmap: ImageBitmap, max: number): Promise<Blob> {
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Could not process the photo.'))
  // JPEG has no transparency: paint white first so cut-out (lifted subject) PNGs don't turn black.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not process the photo.'))),
      'image/jpeg',
      QUALITY,
    ),
  )
}

/** Resizes a picked photo into a full-size image and a thumbnail, both JPEG, upright. */
export async function processPhoto(file: Blob): Promise<{ photo: Blob; thumb: Blob }> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error("That file couldn't be read as a photo.")
  }
  try {
    const photo = await render(bitmap, PHOTO_MAX)
    const thumb = await render(bitmap, THUMB_MAX)
    return { photo, thumb }
  } finally {
    bitmap.close()
  }
}
