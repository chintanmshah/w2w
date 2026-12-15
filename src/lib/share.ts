export type ShareFailure = 'ignore' | 'download' | 'report'

/**
 * What to do when navigator.share rejects. iOS refuses (NotAllowedError) when the tap that
 * started the share is too long ago, and some file types are refused with TypeError: in
 * both cases a plain download still gets the file to the user.
 */
export function shareFailureAction(err: unknown): ShareFailure {
  const name = (err as Error | undefined)?.name
  if (name === 'AbortError') return 'ignore'
  if (name === 'NotAllowedError' || name === 'TypeError') return 'download'
  return 'report'
}

function download(file: File): void {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * Hands a file to the user: the iOS share sheet ("Save to Files") where available,
 * otherwise a normal download. Call it directly from a tap handler, with the blob
 * already prepared, so iOS still counts the tap as the reason for the share.
 */
export async function saveFile(blob: Blob, filename: string): Promise<void> {
  const file = new File([blob], filename, { type: blob.type })
  if (!navigator.canShare?.({ files: [file] })) {
    download(file)
    return
  }
  try {
    await navigator.share({ files: [file] })
  } catch (err) {
    const action = shareFailureAction(err)
    if (action === 'download') download(file)
    else if (action === 'report') throw err
  }
}
