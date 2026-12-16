const pad = (n: number) => String(n).padStart(2, '0')

export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => toIso(new Date())
/** Meio-dia evita que o fuso mude o dia. */
const parse = (iso: string) => new Date(`${iso}T12:00:00`)

export function addDays(iso: string, days: number) {
  const date = parse(iso)
  date.setDate(date.getDate() + days)
  return toIso(date)
}

export function addMonths(iso: string, months: number) {
  const date = parse(iso)
  date.setDate(1)
  date.setMonth(date.getMonth() + months)
  return toIso(date)
}

export type View = 'Dia' | 'Semana' | 'Mês'

/** Primeiro e último dia da visão. A semana começa na segunda-feira. */
export function rangeOf(view: View, iso: string): [string, string] {
  if (view === 'Dia') return [iso, iso]
  if (view === 'Semana') {
    const start = addDays(iso, -((parse(iso).getDay() + 6) % 7))
    return [start, addDays(start, 6)]
  }
  const first = `${iso.slice(0, 7)}-01`
  return [first, addDays(addMonths(first, 1), -1)]
}

const format = (options: Intl.DateTimeFormatOptions) => (iso: string) => new Intl.DateTimeFormat('pt-BR', options).format(parse(iso))
export const shortDate = format({ day: '2-digit', month: '2-digit', year: 'numeric' })
export const longDate = format({ day: 'numeric', month: 'long', year: 'numeric' })
export const weekday = format({ weekday: 'long' })
export const monthName = format({ month: 'long', year: 'numeric' })

export const clock = (instant: string) => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(instant))
export const minutesBetween = (from: string, to: string | number) => Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000))

export function ago(instant: string, now = Date.now()) {
  const minutes = minutesBetween(instant, now)
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  if (minutes < 1440) return `há ${Math.floor(minutes / 60)} h`
  const days = Math.floor(minutes / 1440)
  return `há ${days} ${days === 1 ? 'dia' : 'dias'}`
}
