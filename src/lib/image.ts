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

/** True if any pixel is even slightly see-through. `rgba` is canvas ImageData.data. */
export function hasTransparency(rgba: Uint8ClampedArray): boolean {
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) return true
  return false
}

function drawCanvas(bitmap: ImageBitmap, max: number, background?: string): HTMLCanvasElement {
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not process the photo.')
  if (background) {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)
  }
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  return canvas
}

function toBlob(canvas: HTMLCanvasElement, transparent: boolean): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not process the photo.'))),
      transparent ? 'image/png' : 'image/jpeg',
      transparent ? undefined : QUALITY,
    ),
  )
}

/** Cut-outs (e.g. iPhone "Copy Subject" stickers) keep their transparency as PNG; photos stay JPEG. */
function render(bitmap: ImageBitmap, max: number, transparent: boolean): Promise<Blob> {
  // JPEG has no transparency: paint white first so any see-through edge doesn't turn black.
  return toBlob(drawCanvas(bitmap, max, transparent ? undefined : '#ffffff'), transparent)
}

function detectTransparency(bitmap: ImageBitmap): boolean {
  // The thumbnail size is plenty to spot a cut-out and keeps the pixel scan cheap.
  const canvas = drawCanvas(bitmap, THUMB_MAX)
  const ctx = canvas.getContext('2d')!
  return hasTransparency(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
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

export interface ProcessedPhoto {
  photo: Blob
  thumb: Blob
  /** True for cut-outs: both images are PNG with their transparency kept. */
  transparent: boolean
}

/** Resizes a picked photo into a full-size image and a thumbnail, upright. */
export async function processPhoto(file: Blob): Promise<ProcessedPhoto> {
  let bitmap: ImageBitmap
  try {
    bitmap = await decode(file)
  } catch {
    throw new Error("That file couldn't be read as a photo.")
  }
  try {
    const transparent = detectTransparency(bitmap)
    const photo = await render(bitmap, PHOTO_MAX, transparent)
    const thumb = await render(bitmap, THUMB_MAX, transparent)
    return { photo, thumb, transparent }
  } finally {
    bitmap.close()
  }
}
