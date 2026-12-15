import { NavLink } from 'react-router'

const TABS = [
  { to: '/', label: 'Closet', icon: '👕', end: true },
  { to: '/log', label: 'Log', icon: '＋', end: false },
  { to: '/history', label: 'History', icon: '📅', end: false },
  { to: '/settings', label: 'Settings', icon: '⚙︎', end: false },
]

export function TabBar() {
  return (
    <nav className="tabbar">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="icon" aria-hidden>{t.icon}</span>
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
