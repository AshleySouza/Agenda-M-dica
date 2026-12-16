import { Activity, ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, ClipboardList, Clock3, FileText, Stethoscope, UserCheck, Users, X } from 'lucide-react'
import { CompactAppointment, type ChangeStatus } from '../components/AppointmentRow'
import { Avatar, Bar, Empty, PanelHead, PriorityBadge, Stat } from '../components/ui'
import { ago, clock, longDate, today } from '../lib/dates'
import { averageWait, isActive, occupancy, percent } from '../lib/metrics'
import { referralLabel, type Appointment, type AppointmentStatus, type Professional, type Referral, type Section } from '../types'

const two = (n: number) => String(n).padStart(2, '0')
const activity: Record<AppointmentStatus, { title: string; icon: typeof Activity; tone: string }> = {
  SCHEDULED: { title: 'Consulta agendada', icon: CalendarDays, tone: 'blue' },
  CONFIRMED: { title: 'Consulta confirmada', icon: CheckCircle2, tone: 'green' },
  WAITING: { title: 'Chegada registrada', icon: UserCheck, tone: 'blue' },
  IN_PROGRESS: { title: 'Atendimento iniciado', icon: Stethoscope, tone: 'purple' },
  FINISHED: { title: 'Atendimento finalizado', icon: CheckCircle2, tone: 'green' },
  CANCELLED: { title: 'Consulta cancelada', icon: X, tone: 'purple' },
}

export function Dashboard({ appointments, queue, referrals, professionals, go, callNext, change }: { appointments: Appointment[]; queue: Appointment[]; referrals: Referral[]; professionals: Professional[]; go: (s: Section) => void; callNext: () => void; change: ChangeStatus }) {
  const active = appointments.filter(isActive)
  const finished = active.filter(a => a.status === 'FINISHED').length
  const waiting = queue.filter(a => a.status === 'WAITING')
  const wait = averageWait(active)
  const upcoming = active.filter(a => a.status !== 'FINISHED')
  const day = occupancy(appointments, professionals)
  const recent = [
    ...appointments.map(a => ({ key: a.id, at: a.updatedAt, ...activity[a.status], text: `${a.patient} · ${a.specialty}` })),
    ...referrals.map(r => ({ key: r.id, at: r.updatedAt, title: `Encaminhamento: ${referralLabel[r.status].toLowerCase()}`, icon: FileText, tone: 'purple', text: `${r.patient} · ${r.to}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4)

  return <>
    <section className="stats-grid">
      <Stat icon={<CalendarDays />} label="Consultas hoje" value={two(active.length)} text={`Canceladas: ${appointments.length - active.length}`} tone="blue" />
      <Stat icon={<CheckCircle2 />} label="Concluídas" value={two(finished)} text={`${percent(finished, active.length)}% das consultas do dia`} tone="green" />
      <Stat icon={<Clock3 />} label="Espera média" value={wait === null ? '—' : `${wait} min`} text="da chegada ao atendimento" tone="orange" />
      <Stat icon={<Users />} label="Pacientes na fila" value={two(waiting.length)} text={`${waiting.filter(a => a.priority === 'PRIORITY').length} com prioridade`} tone="purple" />
    </section>
    <section className="dashboard-grid">
      <div className="panel">
        <PanelHead title="Agenda de hoje" text="Próximos atendimentos" action={<button className="link-button" onClick={() => go('Agenda médica')}>Ver agenda <ArrowUpRight size={15} /></button>} />
        <div className="date-row"><span><CalendarDays size={16} /> {longDate(today())}</span><small>{upcoming.length} em aberto</small></div>
        {upcoming.slice(0, 5).map(item => <CompactAppointment key={item.id} item={item} change={change} />)}
        {upcoming.length === 0 && <Empty icon={<CalendarDays />} title="Nenhuma consulta em aberto" text="Os próximos agendamentos de hoje aparecem aqui." />}
      </div>
      <div className="panel">
        <PanelHead title="Fila de atendimento" text="Atualizada automaticamente" action={<button className="link-button" onClick={() => go('Fila de atendimento')}>Ver fila <ArrowUpRight size={15} /></button>} />
        <div className="queue-summary"><strong>{two(waiting.length)}</strong><span><b>{waiting.length === 1 ? 'paciente aguardando' : 'pacientes aguardando'}</b><small>{queue.length - waiting.length} em atendimento</small></span><ClipboardList size={30} /></div>
        <div className="mini-queue">{waiting.slice(0, 3).map((item, i) => <div key={item.id}><b>{i + 1}</b><Avatar name={item.patient} tone="sand" /><span><strong>{item.patient}</strong><small>{item.specialty} · chegada {item.checkedInAt && clock(item.checkedInAt)}</small></span><PriorityBadge priority={item.priority} /></div>)}</div>
        <button className="wide-button" onClick={callNext} disabled={waiting.length === 0}>Chamar próximo paciente <ArrowRight size={16} /></button>
      </div>
    </section>
    <section className="lower-grid">
      <div className="panel">
        <PanelHead title="Atividade recente" text="Últimas movimentações da unidade" />
        {recent.map(item => <article className="activity-row" key={item.key}><span className={item.tone}><item.icon /></span><div><strong>{item.title}</strong><small>{item.text}</small></div><time>{ago(item.at)}</time></article>)}
      </div>
      <div className="panel">
        <PanelHead title="Ocupação da agenda" text="Distribuição de horários hoje" />
        <div className="occupancy">
          <div className="donut" style={{ background: `conic-gradient(#4cac8b 0 ${day.percent}%,#e5ecea ${day.percent}%)` }}><span>{day.percent}<small>%</small></span></div>
          <div><strong>{day.booked} de {day.total} horários ocupados</strong>{day.specialties.map((s, i) => <Bar key={s.name} label={s.name} value={s.value} tone={['green', 'blue', 'orange'][i % 3]} />)}</div>
        </div>
      </div>
    </section>
  </>
}
