export type Section = 'Visão geral' | 'Agenda médica' | 'Fila de atendimento' | 'Pacientes' | 'Profissionais' | 'Encaminhamentos' | 'Relatórios'
export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'WAITING' | 'IN_PROGRESS' | 'FINISHED' | 'CANCELLED'
export type ReferralStatus = 'REQUESTED' | 'IN_REVIEW' | 'AUTHORIZED' | 'SCHEDULED' | 'COMPLETED'
export type Priority = 'NORMAL' | 'PRIORITY'

/** Datas no formato AAAA-MM-DD; instantes em ISO 8601. */
export type Appointment = {
  id: string
  date: string
  time: string
  patientId: string
  patient: string
  professionalId: string
  professional: string
  specialty: string
  status: AppointmentStatus
  priority: Priority
  reason: string | null
  checkedInAt: string | null
  startedAt: string | null
  finishedAt: string | null
  updatedAt: string
}
export type Patient = { id: string; name: string; cpf: string; birthDate: string; phone: string; lastVisit: string | null }
export type Professional = { id: string; name: string; registration: string; specialty: string; unit: string; shiftStart: string; shiftEnd: string; slotsPerDay: number }
export type User = { username: string; name: string; jobTitle: string }
export type DemoAccess = { username: string; password: string }
export type Specialty = { id: string; name: string }
export type Referral = { id: string; patient: string; from: string; to: string; priority: Priority; status: ReferralStatus; reason: string | null; createdAt: string; updatedAt: string }

export type NewAppointment = { patientId: string; professionalId: string; date: string; time: string; priority: Priority; reason: string }
export type NewPatient = { name: string; cpf: string; birthDate: string; phone: string }
export type NewReferral = { patientId: string; fromSpecialtyId: string; toSpecialtyId: string; priority: Priority; reason: string }

export const statusLabel: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Agendado', CONFIRMED: 'Confirmado', WAITING: 'Aguardando', IN_PROGRESS: 'Em atendimento', FINISHED: 'Finalizado', CANCELLED: 'Cancelado',
}
export const statusTone: Record<AppointmentStatus, string> = {
  SCHEDULED: 'blue', CONFIRMED: 'green', WAITING: 'amber', IN_PROGRESS: 'purple', FINISHED: 'neutral', CANCELLED: 'red',
}
export const referralLabel: Record<ReferralStatus, string> = {
  REQUESTED: 'Solicitado', IN_REVIEW: 'Em análise', AUTHORIZED: 'Autorizado', SCHEDULED: 'Agendado', COMPLETED: 'Concluído',
}
export const priorityLabel: Record<Priority, string> = { NORMAL: 'Normal', PRIORITY: 'Prioridade' }
