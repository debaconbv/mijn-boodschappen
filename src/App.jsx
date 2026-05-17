import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, NavLink } from 'react-router-dom'
import { supabase } from './lib/supabase'
import ListsPage from './pages/ListsPage'
import ListDetailPage from './pages/ListDetailPage'
import LibraryPage from './pages/LibraryPage'
import './App.css'

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) return <div className="loading">Laden…</div>
  if (!session) return <Auth />

  return (
    <>
      <AppHeader />
      <main className="appMain">
        <Routes>
          <Route path="/" element={<ListsPage session={session} />} />
          <Route path="/lijst/:id" element={<ListDetailPage session={session} />} />
          <Route path="/bibliotheek" element={<LibraryPage session={session} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BottomNav />
    </>
  )
}

function AppHeader() {
  return (
    <header>
      <span className="appTitle">Mijn Boodschappen</span>
      <button className="logout" onClick={() => supabase.auth.signOut()}>
        Uitloggen
      </button>
    </header>
  )
}

function BottomNav() {
  return (
    <nav className="bottomNav">
      <NavLink to="/" end className={({ isActive }) => isActive ? 'navItem active' : 'navItem'}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
        </svg>
        <span>Lijsten</span>
      </NavLink>
      <NavLink to="/bibliotheek" className={({ isActive }) => isActive ? 'navItem active' : 'navItem'}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 016.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
        </svg>
        <span>Bibliotheek</span>
      </NavLink>
    </nav>
  )
}

function Auth() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({ email })
    if (error) alert(error.message)
    else setSent(true)
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="auth">
        <h1>Mijn Boodschappen</h1>
        <p>Check je e-mail voor de inloglink.</p>
      </div>
    )
  }

  return (
    <div className="auth">
      <h1>Mijn Boodschappen</h1>
      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="jouw@email.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Bezig…' : 'Inloggen met e-mail'}
        </button>
      </form>
    </div>
  )
}
