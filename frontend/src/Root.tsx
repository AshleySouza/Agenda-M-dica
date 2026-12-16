import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage, SESSION_EXPIRED } from './api'
import App from './App'
import { Login } from './pages/Login'
import type { User } from './types'

type Session = { status: 'loading' } | { status: 'error'; message: string } | { status: 'out'; notice: string } | { status: 'in'; user: User }

/** Decide entre a tela de login e o sistema. */
export function Root() {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const check = useCallback(() => {
    setSession({ status: 'loading' })
    api.me().then(
      user => setSession(user ? { status: 'in', user } : { status: 'out', notice: '' }),
      error => setSession({ status: 'error', message: errorMessage(error) }),
    )
  }, [])
  useEffect(check, [check])
  useEffect(() => {
    const expired = () => setSession(s => s.status === 'in' ? { status: 'out', notice: 'Sua sessão terminou. Entre novamente.' } : s)
    window.addEventListener(SESSION_EXPIRED, expired)
    return () => window.removeEventListener(SESSION_EXPIRED, expired)
  }, [])

  switch (session.status) {
    case 'loading': return <p className="loading" role="status">Carregando…</p>
    case 'error': return <div className="page"><div className="connection-error" role="alert"><span>{session.message}</span><button className="secondary-button" onClick={check}>Tentar novamente</button></div></div>
    case 'out': return <Login notice={session.notice} entered={user => setSession({ status: 'in', user })} />
    case 'in': return <App user={session.user} loggedOut={() => setSession({ status: 'out', notice: 'Você saiu do sistema.' })} />
  }
}
