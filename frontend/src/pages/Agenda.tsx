import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../api'
import { AppointmentRow, type ChangeStatus } from '../components/AppointmentRow'
import { Empty, LoadState, SearchBox } from '../components/ui'
import { useLoad } from '../hooks'
import { addDays, addMonths, longDate, monthName, rangeOf, shortDate, today, weekday, type View } from '../lib/dates'
import { normalize } from '../lib/format'
import { statusLabel, type Appointment, type AppointmentStatus, type Professional } from '../types'

const views: View[] = ['Dia', 'Semana', 'Mês']

export function Agenda({ version, professionals, initialProfessional, change, cancel }: { version: number; professionals: Professional[]; initialProfessional: string; change: ChangeStatus; cancel: (a: Appointment) => void }) {
  const [view, setView] = useState<View>('Dia')
  const [date, setDate] = useState(today())
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<AppointmentStatus | ''>('')
  const [professional, setProfessional] = useState(initialProfessional)
  const [from, to] = rangeOf(view, date)
  const { data, error } = useLoad(() => api.appointments(from, to), [from, to, version])

  const visible = (data ?? []).filter(a => (!status || a.status === status) && (!professional || a.professionalId === professional) && normalize(a.patient).includes(normalize(search)))
  const days = [...new Set(visible.map(a => a.date))]
  const move = (step: number) => setDate(view === 'Mês' ? addMonths(date, step) : addDays(date, step * (view === 'Semana' ? 7 : 1)))

  return <section className="panel workspace">
    <div className="workspace-toolbar">
      <SearchBox value={search} set={setSearch} placeholder="Buscar paciente..." />
      <select className="toolbar-select" aria-label="Profissional" value={professional} onChange={e => setProfessional(e.target.value)}><option value="">Todos os profissionais</option>{professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <div className="segmented">{views.map(v => <button key={v} className={view === v ? 'active' : ''} aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}</div>
    </div>
    <div className="calendar-title">
      <CalendarDays size={19} />
      <span>
        <strong>{view === 'Dia' ? longDate(date) : view === 'Semana' ? `${shortDate(from)} a ${shortDate(to)}` : monthName(date)}</strong>
        <small>{view === 'Dia' ? weekday(date) : `${visible.length} consultas`}</small>
      </span>
      <div className="date-nav">
        <button className="icon-button" onClick={() => move(-1)} aria-label="Período anterior"><ChevronLeft size={18} /></button>
        <button className="secondary-button" onClick={() => setDate(today())}>Hoje</button>
        <button className="icon-button" onClick={() => move(1)} aria-label="Próximo período"><ChevronRight size={18} /></button>
        <input type="date" aria-label="Ir para a data" value={date} onChange={e => { if (e.target.value) setDate(e.target.value) }} />
      </div>
    </div>
    <div className="filters">
      <button className={status === '' ? 'active' : ''} aria-pressed={status === ''} onClick={() => setStatus('')}>Todos</button>
      {(Object.keys(statusLabel) as AppointmentStatus[]).map(s => <button className={status === s ? 'active' : ''} aria-pressed={status === s} onClick={() => setStatus(s)} key={s}>{statusLabel[s]}</button>)}
    </div>
    {!data ? <LoadState error={error} /> : visible.length === 0
      ? <Empty icon={<CalendarDays />} title="Nenhum agendamento encontrado" text="Ajuste os filtros ou escolha outro período." />
      : <div className="appointment-table">
        <div className="table-head"><span>Horário</span><span>Paciente e atendimento</span><span>Profissional</span><span>Status</span><span>Ações</span></div>
        {days.map(day => <div key={day}>
          {view !== 'Dia' && <h3 className="day-heading">{weekday(day)}, {shortDate(day)}</h3>}
          {visible.filter(a => a.date === day).map(item => <AppointmentRow key={item.id} item={item} change={change} cancel={cancel} />)}
        </div>)}
      </div>}
  </section>
}
