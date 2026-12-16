import { ArrowUpRight, CalendarDays, Clock3 } from 'lucide-react'
import { Avatar } from '../components/ui'
import { isActive } from '../lib/metrics'
import type { Appointment, Professional } from '../types'

const tones = ['teal', 'blue', 'purple', 'sand']

export function Professionals({ professionals, appointments, openAgenda }: { professionals: Professional[]; appointments: Appointment[]; openAgenda: (professionalId: string) => void }) {
  return <div className="professional-grid">{professionals.map((p, i) => {
    const booked = appointments.filter(a => a.professionalId === p.id && isActive(a))
    const free = Math.max(0, p.slotsPerDay - booked.length)
    const attending = booked.some(a => a.status === 'IN_PROGRESS')
    return <article className="professional-card" key={p.id}>
      <div><Avatar name={p.name} tone={tones[i % tones.length]} large />{attending && <span className="available"><i /> Em atendimento</span>}</div>
      <h2>{p.name}</h2><p>{p.specialty} · {p.registration}</p>
      <section><span><Clock3 size={16} /><small>Jornada</small><strong>{p.shiftStart} — {p.shiftEnd}</strong></span><span><CalendarDays size={16} /><small>Hoje</small><strong>{booked.length} {booked.length === 1 ? 'consulta' : 'consultas'}</strong></span></section>
      <footer><span>{free ? `${free} de ${p.slotsPerDay} horários sem consulta` : 'Agenda completa'}</span><button onClick={() => openAgenda(p.id)}>Ver agenda <ArrowUpRight size={14} /></button></footer>
    </article>
  })}</div>
}
