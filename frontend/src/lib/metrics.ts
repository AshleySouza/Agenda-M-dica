import type { Appointment, Professional } from '../types'
import { minutesBetween } from './dates'

export const isActive = (a: Appointment) => a.status !== 'CANCELLED'
export const percent = (part: number, total: number) => total ? Math.min(100, Math.round(part / total * 100)) : 0

/** Média, em minutos, entre a chegada e o início do atendimento. */
export function averageWait(list: Appointment[]) {
  const waits = list.flatMap(a => a.checkedInAt && a.startedAt ? [minutesBetween(a.checkedInAt, a.startedAt)] : [])
  return waits.length ? Math.round(waits.reduce((sum, n) => sum + n, 0) / waits.length) : null
}

export function bySpecialty(list: Appointment[]) {
  const totals = new Map<string, number>()
  for (const a of list) totals.set(a.specialty, (totals.get(a.specialty) ?? 0) + 1)
  return [...totals].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)
}

/** Ocupação de um dia por especialidade, sobre os horários da jornada. */
export function occupancy(list: Appointment[], professionals: Professional[]) {
  const slots = new Map<string, number>()
  for (const p of professionals) slots.set(p.specialty, (slots.get(p.specialty) ?? 0) + p.slotsPerDay)
  const active = list.filter(isActive)
  const total = [...slots.values()].reduce((sum, n) => sum + n, 0)
  return {
    booked: active.length,
    total,
    percent: percent(active.length, total),
    specialties: [...slots].map(([name, count]) => ({ name, value: percent(active.filter(a => a.specialty === name).length, count) })),
  }
}
