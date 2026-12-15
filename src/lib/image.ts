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

/** Above this many pixels (e.g. 48 MP photos) a full-size decode can exhaust memory on a phone. */
export const LARGE_IMAGE_PIXELS = 16_000_000

/** The photo's upright size (EXIF orientation applied), read without drawing it. */
function uprightSize(file: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable'))
    }
    img.src = url
  })
}

async function decode(file: Blob): Promise<ImageBitmap> {
  const size = await uprightSize(file).catch(() => null)
  if (size && size.width * size.height > LARGE_IMAGE_PIXELS) {
    // Ask the browser to decode straight to the target size instead of at full resolution.
    const target = fitWithin(size.width, size.height, PHOTO_MAX)
    try {
      return await createImageBitmap(file, {
        imageOrientation: 'from-image',
        resizeWidth: target.width,
        resizeHeight: target.height,
        resizeQuality: 'high',
      })
    } catch {
      // Fall through to a normal decode where resizing isn't supported.
    }
  }
  return createImageBitmap(file, { imageOrientation: 'from-image' })
}

/** Resizes a picked photo into a full-size image and a thumbnail, both JPEG, upright. */
export async function processPhoto(file: Blob): Promise<{ photo: Blob; thumb: Blob }> {
  let bitmap: ImageBitmap
  try {
    bitmap = await decode(file)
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
