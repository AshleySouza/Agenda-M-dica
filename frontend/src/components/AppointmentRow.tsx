import { useEffect, useRef, useState } from 'react'
import { Check, MoreHorizontal, Stethoscope, UserCheck, X } from 'lucide-react'
import { useEscape } from '../hooks'
import { today } from '../lib/dates'
import { priorityLabel, statusLabel, statusTone, type Appointment, type AppointmentStatus } from '../types'
import { Avatar, Badge } from './ui'

export type ChangeStatus = (appointment: Appointment, status: AppointmentStatus) => void

/** Próximo passo do atendimento. As mesmas regras são validadas na API. */
export function nextStep(item: Appointment): { status: AppointmentStatus; label: string; icon: typeof Check } | null {
  const isToday = item.date === today()
  if (item.status === 'WAITING') return { status: 'IN_PROGRESS', label: 'Iniciar atendimento', icon: Stethoscope }
  if (item.status === 'IN_PROGRESS') return { status: 'FINISHED', label: 'Finalizar atendimento', icon: Check }
  if (item.status === 'CONFIRMED' && isToday) return { status: 'WAITING', label: 'Registrar chegada', icon: UserCheck }
  if (item.status === 'SCHEDULED') return { status: 'CONFIRMED', label: 'Confirmar consulta', icon: Check }
  return null
}

export function CompactAppointment({ item, change }: { item: Appointment; change: ChangeStatus }) {
  const step = nextStep(item)
  return <div className="appointment-compact">
    <time>{item.time}</time><i className="timeline-dot" />
    <span><strong>{item.patient}</strong><small>{item.specialty} · {item.professional}</small></span>
    <Badge text={statusLabel[item.status]} tone={statusTone[item.status]} />
    {step && <button className="icon-button" onClick={() => change(item, step.status)} title={step.label} aria-label={`${step.label}: ${item.patient}`}><step.icon size={17} /></button>}
  </div>
}

export function AppointmentRow({ item, change, cancel }: { item: Appointment; change: ChangeStatus; cancel: (a: Appointment) => void }) {
  return <div className="appointment-row">
    <time>{item.time}</time>
    <span><strong>{item.patient}</strong><small>{item.specialty} · {priorityLabel[item.priority]}{item.reason ? ` · ${item.reason}` : ''}</small></span>
    <span className="professional"><Avatar name={item.professional} tone="blue" />{item.professional}</span>
    <Badge text={statusLabel[item.status]} tone={statusTone[item.status]} />
    <ActionMenu item={item} change={change} cancel={cancel} />
  </div>
}

function ActionMenu({ item, change, cancel }: { item: Appointment; change: ChangeStatus; cancel: (a: Appointment) => void }) {
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null)
  const ref = useRef<HTMLSpanElement>(null)
  useEscape(() => setPosition(null))
  useEffect(() => {
    if (!position) return
    const close = (event: Event) => { if (event.type !== 'mousedown' || !ref.current?.contains(event.target as Node)) setPosition(null) }
    document.addEventListener('mousedown', close)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => { document.removeEventListener('mousedown', close); window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close) }
  }, [position])

  const step = nextStep(item)
  const canArrive = item.status === 'SCHEDULED' && item.date === today()
  const canCancel = ['SCHEDULED', 'CONFIRMED', 'WAITING'].includes(item.status)
  if (!step && !canCancel) return <span />

  // Posição fixa: a tabela rola na horizontal em telas pequenas e cortaria o menu.
  function toggle(button: HTMLElement) {
    const box = button.getBoundingClientRect()
    const top = box.bottom + 140 > window.innerHeight ? box.top - 130 : box.bottom + 4
    setPosition(position ? null : { top, right: document.documentElement.clientWidth - box.right })
  }
  const run = (action: () => void) => { setPosition(null); action() }
  return <span className="action-cell" ref={ref}>
    <button className="icon-button" aria-label={`Ações da consulta de ${item.patient}`} aria-expanded={!!position} onClick={e => toggle(e.currentTarget)}><MoreHorizontal size={18} /></button>
    {position && <div className="action-menu" style={position}>
      {step && <button onClick={() => run(() => change(item, step.status))}><step.icon size={15} /> {step.label}</button>}
      {canArrive && <button onClick={() => run(() => change(item, 'WAITING'))}><UserCheck size={15} /> Registrar chegada</button>}
      {canCancel && <button className="danger" onClick={() => run(() => cancel(item))}><X size={15} /> Cancelar</button>}
    </div>}
  </span>
}
