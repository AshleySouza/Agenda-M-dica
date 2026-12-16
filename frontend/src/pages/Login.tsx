import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, ClipboardList, Eye, EyeOff, HeartPulse, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../api'
import type { DemoAccess, User } from '../types'

export function Login({ notice, entered }: { notice: string; entered: (user: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [demo, setDemo] = useState<DemoAccess>()
  // Sem o aviso, o login continua funcionando; por isso a falha é ignorada.
  useEffect(() => { api.demoAccess().then(setDemo, () => undefined) }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    setError('')
    try {
      entered(await api.login(username, password))
    } catch (problem) {
      setError(errorMessage(problem))
      setPassword('')
      setSending(false)
    }
  }

  return <div className="login">
    <aside className="login-side">
      <div className="brand"><span className="brand-mark"><HeartPulse size={22} /></span><div><strong>saúde<span>conecta</span></strong><small>gestão que cuida</small></div></div>
      <div className="login-pitch">
        <h2>A rotina da unidade em um só lugar.</h2>
        <ul>
          <li><CalendarDays size={18} /> Agenda por dia, semana e mês</li>
          <li><ClipboardList size={18} /> Fila por prioridade e chegada</li>
          <li><ShieldCheck size={18} /> CPF sempre mascarado na tela</li>
        </ul>
      </div>
      <small>Ambiente de demonstração · dados fictícios</small>
    </aside>
    <main className="login-main">
      <form className="login-form" onSubmit={submit}>
        <h1>Entrar</h1>
        <p>Use seu usuário e senha da unidade.</p>
        {notice && !error && <p className="privacy-note" role="status">{notice}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <label htmlFor="username">Usuário</label>
        <input id="username" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={60} required autoFocus />
        <label htmlFor="password">Senha</label>
        <div className="password-field">
          <input id="password" type={visible ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
          <button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        <button className="primary-button" disabled={sending}>{sending ? 'Entrando…' : 'Entrar'}</button>
        {demo && <section className="demo-access" aria-label="Acesso de demonstração">
          <strong>Acesso de demonstração</strong>
          <dl><dt>Usuário</dt><dd>{demo.username}</dd><dt>Senha</dt><dd>{demo.password}</dd></dl>
          <button type="button" className="secondary-button" onClick={() => { setUsername(demo.username); setPassword(demo.password); setError('') }}>Preencher</button>
        </section>}
      </form>
    </main>
  </div>
}
