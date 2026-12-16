import { Bell, CheckCircle2 } from 'lucide-react'
import type { ChangeStatus } from '../components/AppointmentRow'
import { Avatar, Empty, PriorityBadge } from '../components/ui'
import { clock, minutesBetween } from '../lib/dates'
import type { Appointment } from '../types'

export function Queue({ queue, callNext, change }: { queue: Appointment[]; callNext: () => void; change: ChangeStatus }) {
  const waiting = queue.filter(a => a.status === 'WAITING').length
  return <section className="panel workspace">
    <div className="queue-head">
      <div><span className="live"><i /> Atualizada automaticamente</span><h2>{queue.length} {queue.length === 1 ? 'paciente' : 'pacientes'} na unidade</h2><p>A ordem considera prioridade clínica e horário de chegada.</p></div>
      <button className="primary-button" onClick={callNext} disabled={waiting === 0}><Bell size={17} /> Chamar próximo</button>
    </div>
    <div className="queue-list">{queue.map((item, i) => {
      const attending = item.status === 'IN_PROGRESS'
      const since = attending ? item.startedAt : item.checkedInAt
      return <article className={attending ? 'attending' : ''} key={item.id}>
        <b>{String(i + 1).padStart(2, '0')}</b><Avatar name={item.patient} tone="sand" large />
        <div><span><strong>{item.patient}</strong><PriorityBadge priority={item.priority} /></span><p>{item.specialty} · {item.professional}</p><small>Chegada {item.checkedInAt && clock(item.checkedInAt)} · Agendado {item.time}</small></div>
        <span className="wait"><small>{attending ? 'Em atendimento há' : 'Tempo de espera'}</small><strong>{since ? minutesBetween(since, Date.now()) : 0} min</strong></span>
        {attending && <button className="secondary-button" onClick={() => change(item, 'FINISHED')}>Finalizar</button>}
      </article>
    })}</div>
    {queue.length === 0 && <Empty icon={<CheckCircle2 />} title="Ninguém na fila" text="Registre a chegada do paciente na Agenda médica para incluí-lo aqui." />}
  </section>
}
