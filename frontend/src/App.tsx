import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Activity, Bell, CalendarDays, CheckCircle2, ClipboardList, FileText, HeartPulse, LayoutDashboard, LogOut, Menu, Plus, ShieldCheck, Stethoscope, UserRound, Users, X } from 'lucide-react'
import { api, DEMO, errorMessage } from './api'
import { resetDemo } from './demo'
import type { ChangeStatus } from './components/AppointmentRow'
import { AppointmentForm, PatientForm, ReferralForm } from './components/forms'
import { Avatar, Dialog } from './components/ui'
import { useEscape } from './hooks'
import { longDate, today, weekday } from './lib/dates'
import { Agenda } from './pages/Agenda'
import { Dashboard } from './pages/Dashboard'
import { PatientDrawer, Patients } from './pages/Patients'
import { Professionals } from './pages/Professionals'
import { Queue } from './pages/Queue'
import { isPending, Referrals } from './pages/Referrals'
import { Reports } from './pages/Reports'
import { statusLabel, type Appointment, type Patient, type Professional, type Referral, type Section, type Specialty, type User } from './types'

const REFRESH_MS = 30_000
const nav: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: 'Visão geral', icon: LayoutDashboard }, { label: 'Agenda médica', icon: CalendarDays },
  { label: 'Fila de atendimento', icon: ClipboardList }, { label: 'Pacientes', icon: Users },
  { label: 'Profissionais', icon: Stethoscope }, { label: 'Encaminhamentos', icon: FileText }, { label: 'Relatórios', icon: Activity },
]
const subtitles: Record<Section, string> = {
  'Visão geral': 'Acompanhe os atendimentos e a operação da unidade.',
  'Agenda médica': 'Organize horários, profissionais e status dos atendimentos.',
  'Fila de atendimento': 'Acompanhe prioridades e tempo de espera.',
  Pacientes: 'Consulte cadastros e históricos com segurança.',
  Profissionais: 'Veja a escala e a disponibilidade da equipe.',
  Encaminhamentos: 'Acompanhe solicitações entre especialidades.',
  Relatórios: 'Analise os indicadores de desempenho da unidade.',
}

type Data = { appointments: Appointment[]; queue: Appointment[]; patients: Patient[]; professionals: Professional[]; specialties: Specialty[]; referrals: Referral[] }
type Open = { type: 'appointment'; patientId?: string } | { type: 'patient' } | { type: 'referral' } | { type: 'drawer'; patient: Patient } | { type: 'cancel'; appointment: Appointment } | null

async function loadAll(): Promise<Data> {
  const day = today()
  const [appointments, queue, patients, professionals, specialties, referrals] = await Promise.all([
    api.appointments(day, day), api.queue(), api.patients(), api.professionals(), api.specialties(), api.referrals(),
  ])
  return { appointments, queue, patients, professionals, specialties, referrals }
}

function greeting() {
  const hour = new Date().getHours()
  return hour < 5 || hour >= 18 ? 'Boa noite' : hour < 12 ? 'Bom dia' : 'Boa tarde'
}

export default function App({ user, loggedOut }: { user: User; loggedOut: () => void }) {
  const [active, setActive] = useState<Section>('Visão geral')
  const [agendaProfessional, setAgendaProfessional] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [open, setOpen] = useState<Open>(null)
  const [data, setData] = useState<Data | null>(null)
  const [loadError, setLoadError] = useState('')
  const [version, setVersion] = useState(0)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)
  const latest = useRef(0)
  const busy = useRef(false)

  const refresh = useCallback(async () => {
    const request = ++latest.current
    try {
      const next = await loadAll()
      if (request !== latest.current) return
      setData(next)
      setLoadError('')
      setVersion(v => v + 1)
    } catch (error) {
      if (request === latest.current) setLoadError(errorMessage(error))
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => { if (!document.hidden) void refresh() }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [refresh])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.error ? 6000 : 3500)
    return () => window.clearTimeout(timer)
  }, [toast])
  const closeMenus = useCallback(() => { setMenuOpen(false); setNoticeOpen(false) }, [])
  useEscape(closeMenus)

  const notify = (text: string) => setToast({ text })
  const close = useCallback(() => setOpen(null), [])
  function go(section: Section) { setAgendaProfessional(''); setActive(section); closeMenus(); window.scrollTo(0, 0) }
  function done(message: string) { setOpen(null); notify(message); void refresh() }

  /** Executa uma ação na API, avisa o resultado e recarrega os dados. */
  async function act(action: () => Promise<string>) {
    if (busy.current) return
    busy.current = true
    try { notify(await action()) } catch (error) { setToast({ text: errorMessage(error), error: true }) } finally { busy.current = false }
    void refresh()
  }
  const change: ChangeStatus = (item, status) => void act(async () => {
    await api.changeStatus(item.id, status)
    return `${item.patient}: ${statusLabel[status].toLowerCase()}.`
  })
  async function logout() {
    try { await api.logout(); loggedOut() } catch (error) { setToast({ text: errorMessage(error), error: true }) }
  }
  const callNext = () => void act(async () => {
    const called = await api.callNext()
    return `Próximo paciente: ${called.patient}, com ${called.professional}.`
  })

  const waiting = data?.queue.filter(a => a.status === 'WAITING').length ?? 0
  const notices: { tone: string; title: string; text: string; section: Section }[] = []
  if (data) {
    const unconfirmed = data.appointments.filter(a => a.status === 'SCHEDULED').length
    const pending = data.referrals.filter(isPending).length
    if (waiting) notices.push({ tone: 'amber', title: 'Pacientes aguardando', text: `${waiting} na fila de atendimento.`, section: 'Fila de atendimento' })
    if (unconfirmed) notices.push({ tone: 'amber', title: 'Consultas sem confirmação', text: `${unconfirmed} na agenda de hoje.`, section: 'Agenda médica' })
    if (pending) notices.push({ tone: 'green', title: 'Encaminhamentos pendentes', text: `${pending} aguardando análise.`, section: 'Encaminhamentos' })
  }

  const navButton = ({ label, icon: Icon }: typeof nav[number]) => <button className={active === label ? 'active' : ''} aria-current={active === label ? 'page' : undefined} key={label} onClick={() => go(label)}><Icon size={19} /><span>{label}</span>{label === 'Fila de atendimento' && waiting > 0 && <em>{waiting}</em>}</button>

  function page(d: Data): ReactNode {
    switch (active) {
      case 'Visão geral': return <Dashboard {...d} go={go} callNext={callNext} change={change} />
      case 'Agenda médica': return <Agenda key={agendaProfessional} version={version} professionals={d.professionals} initialProfessional={agendaProfessional} change={change} cancel={appointment => setOpen({ type: 'cancel', appointment })} />
      case 'Fila de atendimento': return <Queue queue={d.queue} callNext={callNext} change={change} />
      case 'Pacientes': return <Patients patients={d.patients} select={patient => setOpen({ type: 'drawer', patient })} />
      case 'Profissionais': return <Professionals professionals={d.professionals} appointments={d.appointments} openAgenda={id => { go('Agenda médica'); setAgendaProfessional(id) }} />
      case 'Encaminhamentos': return <Referrals referrals={d.referrals} create={() => setOpen({ type: 'referral' })} change={(r, status) => void act(async () => { await api.changeReferral(r.id, status); return 'Status do encaminhamento atualizado.' })} />
      case 'Relatórios': return <Reports version={version} notify={notify} />
    }
  }

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <div className="brand"><span className="brand-mark"><HeartPulse size={22} /></span><div><strong>saúde<span>conecta</span></strong><small>gestão que cuida</small></div><button className="menu-close" onClick={() => setMenuOpen(false)} aria-label="Fechar menu"><X size={20} /></button></div>
      <div className="unit-card"><i /><span><small>Unidade ativa</small><strong>{data?.professionals[0]?.unit ?? '—'}</strong></span></div>
      <nav aria-label="Navegação principal"><p>MENU PRINCIPAL</p>{nav.slice(0, 6).map(navButton)}<p className="nav-group">GESTÃO</p>{nav.slice(6).map(navButton)}</nav>
      <div className="sidebar-footer"><small><ShieldCheck size={14} /> Ambiente de demonstração</small></div>
    </aside>
    {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" />}
    <main>
      <header className="topbar">
        <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Abrir menu"><Menu size={21} /></button>
        <div className="breadcrumb"><span>Unidade</span><b>/</b><strong>{active}</strong></div>
        <div className="top-actions">
          <button className="icon-button notification" onClick={() => setNoticeOpen(v => !v)} aria-label={`Notificações: ${notices.length}`} aria-expanded={noticeOpen}><Bell size={19} />{notices.length > 0 && <i />}</button>
          <div className="top-user"><Avatar name={user.name} tone="teal" /><span><strong>{user.name}</strong><small>{user.jobTitle}</small></span></div>
          <button className="icon-button" onClick={() => void logout()} aria-label="Sair" title="Sair"><LogOut size={18} /></button>
        </div>
        {noticeOpen && <div className="notification-popover">
          <div><strong>Notificações</strong><button onClick={() => setNoticeOpen(false)} aria-label="Fechar notificações"><X size={16} /></button></div>
          {notices.map(n => <button className="notice" key={n.title} onClick={() => go(n.section)}><i className={n.tone} /><span><strong>{n.title}</strong><small>{n.text}</small></span></button>)}
          {notices.length === 0 && <p className="loading">Nenhuma pendência no momento.</p>}
        </div>}
      </header>
      <div className="page">
        <div className="page-heading">
          <div><p className="eyebrow">{`${weekday(today())}, ${longDate(today())}`.toUpperCase()}</p><h1>{active === 'Visão geral' ? `${greeting()}, ${user.name.split(' ')[0]}` : active}</h1><p>{subtitles[active]}</p></div>
          <div className="heading-actions">
            {active === 'Pacientes' && <button className="secondary-button" disabled={!data} onClick={() => setOpen({ type: 'patient' })}><UserRound size={18} /> Novo paciente</button>}
            <button className="primary-button" disabled={!data} onClick={() => setOpen({ type: 'appointment' })}><Plus size={18} /> Novo agendamento</button>
          </div>
        </div>
        {loadError && <div className="connection-error" role="alert"><span>{loadError}{data && ' Os dados exibidos podem estar desatualizados.'}</span><button className="secondary-button" onClick={() => void refresh()}>Tentar novamente</button></div>}
        {data ? page(data) : !loadError && <p className="loading" role="status">Carregando…</p>}
        <footer><span><HeartPulse size={14} /> Saúde Conecta</span><span>Ambiente de demonstração · dados fictícios{DEMO && <> · salvos neste navegador · <button className="link-button inline" onClick={() => { resetDemo(); void refresh(); notify('Dados de demonstração restaurados.') }}>Restaurar dados</button></>}</span></footer>
      </div>
    </main>
    {data && open?.type === 'appointment' && <AppointmentForm patients={data.patients} professionals={data.professionals} patientId={open.patientId} close={close} done={done} />}
    {open?.type === 'patient' && <PatientForm close={close} done={done} />}
    {data && open?.type === 'referral' && <ReferralForm patients={data.patients} specialties={data.specialties} close={close} done={done} />}
    {open?.type === 'drawer' && <PatientDrawer patient={open.patient} close={close} schedule={() => setOpen({ type: 'appointment', patientId: open.patient.id })} />}
    {open?.type === 'cancel' && <Dialog className="confirm" label="cancel-title" close={close}>
      <span><X size={22} /></span><h2 id="cancel-title">Cancelar agendamento?</h2>
      <p>A consulta de <strong>{open.appointment.patient}</strong>, às {open.appointment.time}, será cancelada e o horário ficará livre. Essa ação não pode ser desfeita.</p>
      <div className="modal-actions"><button className="secondary-button" onClick={close}>Voltar</button><button className="danger-button" onClick={() => { close(); change(open.appointment, 'CANCELLED') }}>Cancelar consulta</button></div>
    </Dialog>}
    {toast && <div className={`toast ${toast.error ? 'error' : ''}`} role="status">{toast.error ? <X size={18} /> : <CheckCircle2 size={18} />}{toast.text}</div>}
  </div>
}
