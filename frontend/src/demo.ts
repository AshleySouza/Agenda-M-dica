/**
 * Modo demonstração: reproduz a API no navegador, sem servidor.
 * Usado na versão publicada no GitHub Pages (VITE_DEMO=true).
 * Os dados ficam no localStorage e são recriados a cada novo dia,
 * seguindo as mesmas regras do backend e de backend/src/main/resources/demo/dados.sql.
 */
import type { Appointment, AppointmentStatus, DemoAccess, NewAppointment, NewPatient, NewReferral, Patient, Priority, Professional, Referral, ReferralStatus, Specialty, User } from './types'
import { addDays, toIso, today } from './lib/dates'

type StoredPatient = { id: string; name: string; cpf: string; birthDate: string; phone: string }
type StoredProfessional = { id: string; name: string; registration: string; specialtyId: string; shiftStart: string; shiftEnd: string; minutes: number }
type StoredAppointment = { id: string; patientId: string; professionalId: string; at: string; status: AppointmentStatus; priority: Priority; reason: string | null; checkedInAt: string | null; startedAt: string | null; finishedAt: string | null; updatedAt: string }
type StoredReferral = { id: string; patientId: string; fromId: string; toId: string; priority: Priority; status: ReferralStatus; reason: string | null; createdAt: string; updatedAt: string }
type Db = { seededOn: string; patients: StoredPatient[]; professionals: StoredProfessional[]; specialties: Specialty[]; appointments: StoredAppointment[]; referrals: StoredReferral[] }

const KEY = 'saude-conecta-demo-v1'
const UNIT = 'UBS Jardim Aurora'
const MINUTE = 60_000

const uuid = () => crypto.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`
const iso = (ms: number) => new Date(ms).toISOString()
const pad = (n: number) => String(n).padStart(2, '0')
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const toTime = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
/** Instante local de uma data e horário. */
const at = (date: string, time: string) => new Date(`${date}T${time}:00`).getTime()
const localDate = (instant: string) => toIso(new Date(instant))
const localTime = (instant: string) => { const d = new Date(instant); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }

function slotsOf(p: StoredProfessional) {
  const slots: string[] = []
  for (let m = toMinutes(p.shiftStart); m <= toMinutes(p.shiftEnd) - p.minutes; m += p.minutes) slots.push(toTime(m))
  return slots
}

function seed(): Db {
  const now = Date.now()
  const day = today()
  const specialties: Specialty[] = ['Clínica geral', 'Pediatria', 'Cardiologia', 'Enfermagem', 'Ortopedia', 'Dermatologia']
    .map((name, i) => ({ id: `s${i + 1}`, name }))
  const professionals: StoredProfessional[] = [
    { id: 'p0', name: 'Dra. Helena Costa', registration: 'CRM 184.290', specialtyId: 's1', shiftStart: '08:00', shiftEnd: '16:00', minutes: 40 },
    { id: 'p1', name: 'Dr. Rafael Mendes', registration: 'CRM 205.114', specialtyId: 's2', shiftStart: '08:00', shiftEnd: '14:00', minutes: 40 },
    { id: 'p2', name: 'Dr. André Tavares', registration: 'CRM 197.603', specialtyId: 's3', shiftStart: '08:00', shiftEnd: '14:00', minutes: 40 },
    { id: 'p3', name: 'Camila Nogueira', registration: 'COREN 592.318', specialtyId: 's4', shiftStart: '07:00', shiftEnd: '13:00', minutes: 40 },
  ]
  const patients: StoredPatient[] = [
    ['Mariana Alves', '11148291024', '1989-06-14', '11984521930'],
    ['Carlos Eduardo Lima', '22273165005', '2016-11-02', '11973214480'],
    ['Joana Martins', '33325614051', '1978-03-23', '11966120038'],
    ['Paulo Henrique Souza', '44491732019', '1963-08-09', '11954182274'],
    ['Ana Beatriz Nunes', '55560488003', '1995-01-30', '11989013376'],
    ['José Roberto Silva', '66631847095', '1971-05-17', '11977405512'],
  ].map(([name, cpf, birthDate, phone], i) => ({ id: `pa${i}`, name, cpf, birthDate, phone }))

  const appointments: StoredAppointment[] = []
  // Histórico dos últimos 30 dias úteis e agenda dos próximos 7 dias.
  for (let d = -30; d <= 7; d++) {
    if (d === 0) continue
    const date = addDays(day, d)
    const weekday = new Date(`${date}T12:00:00`).getDay()
    if (weekday === 0 || weekday === 6) continue
    professionals.forEach((p, n) => {
      for (let s = 0; s <= 8; s++) {
        if ((d + s * 2 + n + 60) % (d < 0 ? 3 : 4) !== 0) continue
        const start = at(date, p.shiftStart) + s * 40 * MINUTE
        const status: AppointmentStatus = d < 0
          ? ((d * 7 + s * 3 + n + 330) % 11 === 0 ? 'CANCELLED' : 'FINISHED')
          : ((d + s) % 2 === 0 ? 'CONFIRMED' : 'SCHEDULED')
        const finished = status === 'FINISHED'
        appointments.push({
          id: uuid(), patientId: `pa${(d + n + s + 60) % 6}`, professionalId: p.id, at: iso(start), status,
          priority: (d + s + 60) % 5 === 0 ? 'PRIORITY' : 'NORMAL', reason: null,
          checkedInAt: finished ? iso(start - 10 * MINUTE) : null,
          startedAt: finished ? iso(start + ((d + s + 60) % 15) * MINUTE) : null,
          finishedAt: finished ? iso(start + 35 * MINUTE) : null,
          updatedAt: d < 0 ? iso(start + 35 * MINUTE) : iso(now - 3 * 1440 * MINUTE),
        })
      }
    })
  }
  // Agenda de hoje, com pacientes em cada etapa do atendimento.
  const todayRows: [number, number, string, AppointmentStatus, Priority, string | null, number | null, number | null, number | null][] = [
    [0, 0, '08:00', 'FINISHED', 'NORMAL', 'Consulta de rotina', 75, 60, 32],
    [3, 2, '08:00', 'IN_PROGRESS', 'NORMAL', 'Acompanhamento de pressão arterial', 40, 14, null],
    [1, 1, '08:40', 'WAITING', 'PRIORITY', 'Febre há dois dias', 18, null, null],
    [2, 0, '09:20', 'WAITING', 'NORMAL', null, 26, null, null],
    [5, 0, '10:00', 'CONFIRMED', 'NORMAL', null, null, null, null],
    [4, 2, '10:40', 'SCHEDULED', 'PRIORITY', 'Retorno com exames', null, null, null],
    [0, 3, '11:00', 'SCHEDULED', 'NORMAL', 'Curativo', null, null, null],
  ]
  const ago = (m: number | null) => m === null ? null : iso(now - m * MINUTE)
  for (const [patient, professional, time, status, priority, reason, checkedIn, started, finished] of todayRows) {
    appointments.push({
      id: uuid(), patientId: `pa${patient}`, professionalId: `p${professional}`, at: iso(at(day, time)), status, priority, reason,
      checkedInAt: ago(checkedIn), startedAt: ago(started), finishedAt: ago(finished), updatedAt: ago(finished ?? started ?? checkedIn ?? 180)!,
    })
  }
  const referrals: StoredReferral[] = [
    { id: uuid(), patientId: 'pa4', fromId: 's1', toId: 's3', priority: 'PRIORITY', status: 'IN_REVIEW', reason: 'Palpitações frequentes', createdAt: ago(2 * 1440)!, updatedAt: ago(50)! },
    { id: uuid(), patientId: 'pa3', fromId: 's3', toId: 's5', priority: 'NORMAL', status: 'AUTHORIZED', reason: 'Dor no joelho', createdAt: ago(6 * 1440)!, updatedAt: ago(1440)! },
    { id: uuid(), patientId: 'pa0', fromId: 's1', toId: 's6', priority: 'NORMAL', status: 'REQUESTED', reason: 'Avaliação de manchas na pele', createdAt: ago(1440)!, updatedAt: ago(1440)! },
  ]
  return { seededOn: day, patients, professionals, specialties, appointments, referrals }
}

let memory: Db | null = null

function load(): Db {
  if (memory?.seededOn === today()) return memory
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Db | null
    if (stored?.seededOn === today()) return (memory = stored)
  } catch { /* armazenamento indisponível: segue só em memória */ }
  memory = seed()
  save(memory)
  return memory
}

function save(db: Db) {
  memory = db
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignora */ }
}

/** Apaga as alterações feitas na demonstração e recria os dados fictícios. */
export function resetDemo() {
  try { localStorage.removeItem(KEY) } catch { /* ignora */ }
  memory = null
}

const fail = (message: string): never => { throw new Error(message) }
const reply = <T>(value: T) => new Promise<T>(resolve => setTimeout(() => resolve(structuredClone(value)), 120))
const run = <T>(fn: (db: Db) => T) => { try { return reply(fn(load())) } catch (e) { return Promise.reject(e) } }

function toAppointment(db: Db, a: StoredAppointment): Appointment {
  const patient = db.patients.find(p => p.id === a.patientId)!
  const professional = db.professionals.find(p => p.id === a.professionalId)!
  return {
    id: a.id, date: localDate(a.at), time: localTime(a.at), patientId: patient.id, patient: patient.name,
    professionalId: professional.id, professional: professional.name, specialty: specialtyName(db, professional.specialtyId),
    status: a.status, priority: a.priority, reason: a.reason, checkedInAt: a.checkedInAt, startedAt: a.startedAt, finishedAt: a.finishedAt, updatedAt: a.updatedAt,
  }
}
const specialtyName = (db: Db, id: string) => db.specialties.find(s => s.id === id)?.name ?? '—'
const byTime = (a: StoredAppointment, b: StoredAppointment) => a.at.localeCompare(b.at)
const mask = (cpf: string) => `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`

function toPatient(db: Db, p: StoredPatient): Patient {
  const last = db.appointments.filter(a => a.patientId === p.id && a.status === 'FINISHED').map(a => a.at).sort().pop()
  return { id: p.id, name: p.name, cpf: mask(p.cpf), birthDate: p.birthDate, phone: p.phone, lastVisit: last ? localDate(last) : null }
}

function between(db: Db, from: string, to: string) {
  if (to < from) fail('A data final deve ser igual ou posterior à inicial.')
  const start = at(from, '00:00'), end = at(addDays(to, 1), '00:00')
  return db.appointments.filter(a => { const t = Date.parse(a.at); return t >= start && t < end }).sort(byTime)
}

function queue(db: Db) {
  const day = today()
  return between(db, day, day)
    .filter(a => a.status === 'WAITING' || a.status === 'IN_PROGRESS')
    .sort((a, b) => Number(a.status !== 'IN_PROGRESS') - Number(b.status !== 'IN_PROGRESS')
      || Number(a.priority !== 'PRIORITY') - Number(b.priority !== 'PRIORITY')
      || (a.checkedInAt ?? '').localeCompare(b.checkedInAt ?? ''))
}

const allowed: Record<AppointmentStatus, AppointmentStatus[]> = {
  SCHEDULED: ['CONFIRMED', 'WAITING', 'CANCELLED'], CONFIRMED: ['WAITING', 'CANCELLED'], WAITING: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['FINISHED'], FINISHED: [], CANCELLED: [],
}

function setStatus(a: StoredAppointment, next: AppointmentStatus) {
  if (!allowed[a.status].includes(next)) fail('Essa mudança não é permitida na situação atual da consulta.')
  const now = iso(Date.now())
  a.status = next
  a.updatedAt = now
  if (next === 'WAITING') a.checkedInAt = now
  if (next === 'IN_PROGRESS') a.startedAt = now
  if (next === 'FINISHED') a.finishedAt = now
}

function validCpf(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || new Set(cpf).size === 1) return false
  const digit = (length: number) => {
    let sum = 0
    for (let i = 0; i < length; i++) sum += Number(cpf[i]) * (length + 1 - i)
    const rest = sum * 10 % 11
    return rest === 10 ? 0 : rest
  }
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10])
}

const clean = (text: string | null | undefined) => text?.trim() ? text.trim() : null
const professional = (db: Db, id: string) => db.professionals.find(p => p.id === id) ?? fail('Profissional não encontrado.')
const patient = (db: Db, id: string) => db.patients.find(p => p.id === id) ?? fail('Paciente não encontrado.')
const specialty = (db: Db, id: string) => db.specialties.find(s => s.id === id) ?? fail('Especialidade não encontrada.')

function toReferral(db: Db, r: StoredReferral): Referral {
  return { id: r.id, patient: patient(db, r.patientId).name, from: specialtyName(db, r.fromId), to: specialtyName(db, r.toId), priority: r.priority, status: r.status, reason: r.reason, createdAt: r.createdAt, updatedAt: r.updatedAt }
}

/*
 * Login simulado: só reproduz a tela. Não protege nada, porque tudo aqui roda no navegador
 * e os dados são fictícios. O login de verdade é o do backend.
 */
const SESSION = 'saude-conecta-demo-session'
const access: DemoAccess = { username: 'admin', password: 'saude123' }
const user: User = { username: 'admin', name: 'Marina Costa', jobTitle: 'Administração' }
let loggedIn = false

function setLoggedIn(value: boolean) {
  loggedIn = value
  try { if (value) sessionStorage.setItem(SESSION, '1'); else sessionStorage.removeItem(SESSION) } catch { /* segue só em memória */ }
}
function isLoggedIn() {
  try { return loggedIn || sessionStorage.getItem(SESSION) === '1' } catch { return loggedIn }
}

export const demoApi = {
  me: () => reply<User | null>(isLoggedIn() ? user : null),
  demoAccess: () => reply<DemoAccess | undefined>(access),
  login: (username: string, password: string) => run(() => {
    if (username.trim().toLowerCase() !== access.username || password !== access.password) fail('Usuário ou senha incorretos.')
    setLoggedIn(true)
    return user
  }),
  logout: () => run((): void => setLoggedIn(false)),
  patients: () => run(db => [...db.patients].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map(p => toPatient(db, p))),
  createPatient: (data: NewPatient) => run(db => {
    const cpf = data.cpf.replace(/\D/g, ''), phone = data.phone.replace(/\D/g, '')
    if (!data.name?.trim()) fail('Informe o nome completo.')
    if (data.name.trim().length > 160) fail('O nome deve ter até 160 caracteres.')
    if (!validCpf(cpf)) fail('CPF inválido. Confira os números digitados.')
    if (!data.birthDate || data.birthDate > today() || data.birthDate < '1900-01-01') fail('Data de nascimento inválida.')
    if (phone.length !== 10 && phone.length !== 11) fail('Informe o telefone com DDD.')
    if (db.patients.some(p => p.cpf === cpf)) fail('Já existe um paciente cadastrado com esse CPF.')
    const created = { id: uuid(), name: data.name.trim(), cpf, birthDate: data.birthDate, phone }
    db.patients.push(created)
    save(db)
    return toPatient(db, created)
  }),
  history: (patientId: string) => run(db => db.appointments.filter(a => a.patientId === patientId).sort(byTime).reverse().slice(0, 20).map(a => toAppointment(db, a))),
  professionals: () => run(db => [...db.professionals].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map((p): Professional => ({
    id: p.id, name: p.name, registration: p.registration, specialty: specialtyName(db, p.specialtyId), unit: UNIT, shiftStart: p.shiftStart, shiftEnd: p.shiftEnd, slotsPerDay: slotsOf(p).length,
  }))),
  slots: (professionalId: string, date: string) => run(db => {
    const p = professional(db, professionalId)
    const busy = new Set(between(db, date, date).filter(a => a.professionalId === professionalId && a.status !== 'CANCELLED').map(a => Date.parse(a.at)))
    const now = Date.now()
    return slotsOf(p).filter(time => at(date, time) > now && !busy.has(at(date, time)))
  }),
  specialties: () => run(db => [...db.specialties].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))),
  appointments: (from: string, to: string) => run(db => between(db, from, to).map(a => toAppointment(db, a))),
  createAppointment: (data: NewAppointment) => run(db => {
    if (!data.patientId) fail('Selecione o paciente.')
    if (!data.professionalId) fail('Selecione o profissional.')
    if (!data.date) fail('Informe a data.')
    if (!data.time) fail('Selecione o horário.')
    if ((data.reason ?? '').length > 500) fail('O motivo deve ter até 500 caracteres.')
    patient(db, data.patientId)
    const p = professional(db, data.professionalId)
    const start = at(data.date, data.time)
    if (!(start > Date.now())) fail('Escolha um horário que ainda não passou.')
    if (!slotsOf(p).includes(data.time)) fail('Horário fora da agenda do profissional.')
    const active = db.appointments.filter(a => Date.parse(a.at) === start && a.status !== 'CANCELLED')
    if (active.some(a => a.professionalId === p.id)) fail('Esse profissional já possui uma consulta nesse horário.')
    if (active.some(a => a.patientId === data.patientId)) fail('Esse paciente já possui uma consulta nesse horário.')
    const now = iso(Date.now())
    const created: StoredAppointment = { id: uuid(), patientId: data.patientId, professionalId: p.id, at: iso(start), status: 'SCHEDULED', priority: data.priority, reason: clean(data.reason), checkedInAt: null, startedAt: null, finishedAt: null, updatedAt: now }
    db.appointments.push(created)
    save(db)
    return toAppointment(db, created)
  }),
  changeStatus: (id: string, status: AppointmentStatus) => run(db => {
    const a = db.appointments.find(x => x.id === id) ?? fail('Consulta não encontrada.')
    if (status === 'WAITING' && localDate(a.at) !== today()) fail('A chegada só pode ser registrada no dia da consulta.')
    setStatus(a, status)
    save(db)
    return toAppointment(db, a)
  }),
  queue: () => run(db => queue(db).map(a => toAppointment(db, a))),
  callNext: () => run(db => {
    const next = queue(db).find(a => a.status === 'WAITING') ?? fail('Não há pacientes aguardando.')
    setStatus(next, 'IN_PROGRESS')
    save(db)
    return toAppointment(db, next)
  }),
  referrals: () => run(db => [...db.referrals].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(r => toReferral(db, r))),
  createReferral: (data: NewReferral) => run(db => {
    if (!data.patientId) fail('Selecione o paciente.')
    if (!data.fromSpecialtyId) fail('Selecione a especialidade de origem.')
    if (!data.toSpecialtyId) fail('Selecione a especialidade de destino.')
    if ((data.reason ?? '').length > 500) fail('O motivo deve ter até 500 caracteres.')
    if (data.fromSpecialtyId === data.toSpecialtyId) fail('A especialidade de destino deve ser diferente da origem.')
    patient(db, data.patientId)
    specialty(db, data.fromSpecialtyId)
    specialty(db, data.toSpecialtyId)
    const now = iso(Date.now())
    const created: StoredReferral = { id: uuid(), patientId: data.patientId, fromId: data.fromSpecialtyId, toId: data.toSpecialtyId, priority: data.priority, status: 'REQUESTED', reason: clean(data.reason), createdAt: now, updatedAt: now }
    db.referrals.push(created)
    save(db)
    return toReferral(db, created)
  }),
  changeReferral: (id: string, status: ReferralStatus) => run(db => {
    const r = db.referrals.find(x => x.id === id) ?? fail('Encaminhamento não encontrado.')
    r.status = status
    r.updatedAt = iso(Date.now())
    save(db)
    return toReferral(db, r)
  }),
}
