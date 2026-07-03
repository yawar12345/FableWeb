import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import Login from './pages/Login'
import Contacts from './pages/Contacts'
import Deals from './pages/Deals'

function Nav({ session }) {
  const navigate = useNavigate()

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <header className="nav" data-testid="nav">
      <span className="nav-brand">FableCRM</span>
      <NavLink to="/contacts">Contacts</NavLink>
      <NavLink to="/deals">Deals</NavLink>
      <span className="nav-spacer" />
      <span className="nav-user" data-testid="nav-user">{session.user.email}</span>
      <button onClick={signOut} data-testid="signout">Sign out</button>
    </header>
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
    <>
      <Nav session={session} />
      <Routes>
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/deals" element={<Deals />} />
        <Route path="*" element={<Navigate to="/contacts" replace />} />
      </Routes>
    </>
  )
}
