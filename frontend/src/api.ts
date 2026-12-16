import { demoApi } from './demo'
import type { Appointment, AppointmentStatus, DemoAccess, NewAppointment, NewPatient, NewReferral, Patient, Professional, Referral, ReferralStatus, Specialty, User } from './types'

const BASE = import.meta.env.VITE_API_URL || '/api'
export const SESSION_EXPIRED = 'session-expired'

class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

/** O servidor exige que o valor deste cookie volte no cabeçalho de toda gravação (proteção CSRF). */
const csrfToken = () => document.cookie.split('; ').find(c => c.startsWith('XSRF-TOKEN='))?.slice('XSRF-TOKEN='.length) ?? ''

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = csrfToken()
  const isForm = body instanceof URLSearchParams
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    response = await fetch(BASE + path, {
      method,
      headers,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Não foi possível conectar ao servidor.')
  }
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event(SESSION_EXPIRED))
    const problem = await response.json().catch(() => null) as { detail?: string } | null
    // Mensagens de regra de negócio (4xx) já vêm prontas para exibição.
    const message = response.status < 500 ? problem?.detail : undefined
    throw new ApiError(message || 'O servidor não está disponível no momento. Tente novamente.', response.status)
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}

/** Usuário da sessão atual, ou null quando ninguém entrou. */
async function me(): Promise<User | null> {
  try {
    return await request<User>('/auth/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

async function login(username: string, password: string): Promise<User> {
  if (!csrfToken()) await me() // A primeira resposta do servidor traz o cookie.
  await request<void>('/auth/login', 'POST', new URLSearchParams({ username, password }))
  return request<User>('/auth/me')
}

/** Com VITE_DEMO=true (Vercel), a API é simulada no navegador. */
export const DEMO = import.meta.env.VITE_DEMO === 'true'

const serverApi = {
  me,
  demoAccess: () => request<DemoAccess | undefined>('/auth/demo'),
  login,
  logout: () => request<void>('/auth/logout', 'POST'),
  patients: () => request<Patient[]>('/patients'),
  createPatient: (data: NewPatient) => request<Patient>('/patients', 'POST', data),
  history: (patientId: string) => request<Appointment[]>(`/patients/${patientId}/appointments`),
  professionals: () => request<Professional[]>('/professionals'),
  slots: (professionalId: string, date: string) => request<string[]>(`/professionals/${professionalId}/slots?date=${date}`),
  specialties: () => request<Specialty[]>('/specialties'),
  appointments: (from: string, to: string) => request<Appointment[]>(`/appointments?from=${from}&to=${to}`),
  createAppointment: (data: NewAppointment) => request<Appointment>('/appointments', 'POST', data),
  changeStatus: (id: string, status: AppointmentStatus) => request<Appointment>(`/appointments/${id}/status`, 'PATCH', { status }),
  queue: () => request<Appointment[]>('/queue'),
  callNext: () => request<Appointment>('/queue/next', 'POST'),
  referrals: () => request<Referral[]>('/referrals'),
  createReferral: (data: NewReferral) => request<Referral>('/referrals', 'POST', data),
  changeReferral: (id: string, status: ReferralStatus) => request<Referral>(`/referrals/${id}/status`, 'PATCH', { status }),
}

export const api: typeof serverApi = DEMO ? demoApi : serverApi

export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Algo deu errado. Tente novamente.'
