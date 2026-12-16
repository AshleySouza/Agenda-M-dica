import { demoApi } from './demo'
import type { Appointment, AppointmentStatus, NewAppointment, NewPatient, NewReferral, Patient, Professional, Referral, ReferralStatus, Specialty } from './types'

const BASE = import.meta.env.VITE_API_URL || '/api'

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Não foi possível conectar ao servidor.')
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => null) as { detail?: string } | null
    // Mensagens de regra de negócio (4xx) já vêm prontas para exibição.
    const message = response.status < 500 ? problem?.detail : undefined
    throw new Error(message || 'O servidor não está disponível no momento. Tente novamente.')
  }
  return response.json() as Promise<T>
}

/** Com VITE_DEMO=true (GitHub Pages), a API é simulada no navegador. */
export const DEMO = import.meta.env.VITE_DEMO === 'true'

const serverApi = {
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
