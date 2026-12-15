import { Link } from 'react-router'

export function NotFound({ what }: { what: string }) {
  return (
    <>
      <h1>Not found</h1>
      <p className="muted">This {what} no longer exists.</p>
      <Link className="btn" to="/">Back to closet</Link>
    </>
  )
}
