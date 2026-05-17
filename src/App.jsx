import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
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

  if (loading) return <div className="loading">Laden...</div>

  if (!session) return <Auth />

  return <Main session={session} />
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
          {loading ? 'Bezig...' : 'Inloggen met e-mail'}
        </button>
      </form>
    </div>
  )
}

function Main({ session }) {
  async function handleLogout() {
    await supabase.auth.signOut()
  }

  return (
    <div className="app">
      <header>
        <h1>Mijn Boodschappen</h1>
        <button onClick={handleLogout} className="logout">Uitloggen</button>
      </header>
      <main>
        <p>Ingelogd als {session.user.email}</p>
        <p>App komt hier — werk in uitvoering.</p>
      </main>
    </div>
  )
}
