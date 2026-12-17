import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { listItems } from '../db/items'
import { itemsNeedingDetails, nextToReview, parsePlace } from '../lib/bulk'

/** Sends you to the next bulk-added item that needs details, or says you're done. */
export function ReviewScreen() {
  const [params] = useSearchParams()
  const after = parsePlace(params.get('after'))
  const items = useLiveQuery(() => listItems())
  const navigate = useNavigate()
  const next = items && nextToReview(items, after)

  useEffect(() => {
    if (next) navigate(`/items/${next.id}/edit?review=1`, { replace: true })
  }, [next, navigate])

  if (!items || next) return null
  const skipped = itemsNeedingDetails(items).length
  return (
    <>
      <h1>{skipped ? 'End of the list' : 'All done'}</h1>
      <p className="muted">
        {skipped
          ? `You skipped ${skipped === 1 ? '1 item' : `${skipped} items`}. They stay marked until you add their details.`
          : 'Every item has its details.'}
      </p>
      <div className="btn-row">
        {skipped > 0 && (
          <button type="button" className="btn" onClick={() => navigate('/items/review', { replace: true })}>
            Go through skipped
          </button>
        )}
        <Link to="/" className="btn primary">Back to Closet</Link>
      </div>
    </>
  )
}
