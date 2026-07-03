import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Contacts from './pages/Contacts'
import Deals from './pages/Deals'
import { GridIcon, UsersIcon, BriefcaseIcon, LogOutIcon, PanelIcon, SparkleIcon } from './icons'

function Shell({ session, children }) {
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}`}>
      <aside className="sidebar" data-testid="nav">
        <div className="logo">
          <span className="logo-badge"><SparkleIcon width={16} height={16} /></span>
          <span className="logo-text">
            <strong>Fable</strong>
            <small>CRM Suite</small>
          </span>
        </div>
        <p className="side-label">Workspace</p>
        <nav className="side-nav">
          <NavLink to="/dashboard"><GridIcon /> Dashboard</NavLink>
          <NavLink to="/contacts"><UsersIcon /> Contacts</NavLink>
          <NavLink to="/deals"><BriefcaseIcon /> Deals</NavLink>
        </nav>
        <button className="side-logout" onClick={signOut} data-testid="signout">
          <LogOutIcon /> Log out
        </button>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="icon-btn"
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelIcon />
          </button>
          <span className="topbar-dot" />
          <span className="topbar-title">FableCRM</span>
          <span className="topbar-spacer" />
          <span className="topbar-user" data-testid="nav-user">{session.user.email}</span>
        </header>
        {children}
      </div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (loading) return <div className="center-note">Loading…</div>

  if (!session) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Shell session={session}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/deals" element={<Deals />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Shell>
  )
}
