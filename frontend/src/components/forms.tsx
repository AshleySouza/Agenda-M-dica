import { useEffect, useState, type FormEvent } from 'react'
import { ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../api'
import { useLoad } from '../hooks'
import { addDays, today } from '../lib/dates'
import { maskCpf, maskPhone } from '../lib/format'
import type { Patient, Priority, Professional, Specialty } from '../types'
import { Modal, ModalActions } from './ui'

/** Envia o formulário, bloqueia envio duplo e mostra o erro da API. */
function useSubmit(action: () => Promise<void>) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try { await action() } catch (e) { setError(errorMessage(e)); setSaving(false) }
  }
  return { error, setError, saving, submit }
}

function PriorityField({ value, set }: { value: Priority; set: (p: Priority) => void }) {
  return <label>Prioridade<select value={value} onChange={e => set(e.target.value as Priority)}><option value="NORMAL">Normal</option><option value="PRIORITY">Prioridade</option></select></label>
}

function PatientField({ patients, value, set }: { patients: Patient[]; value: string; set: (id: string) => void }) {
  return <label className="full">Paciente<select required value={value} onChange={e => set(e.target.value)}><option value="">Selecione o paciente</option>{patients.map(p => <option key={p.id} value={p.id}>{p.name} · {p.cpf}</option>)}</select></label>
}

export function AppointmentForm({ patients, professionals, patientId, close, done }: { patients: Patient[]; professionals: Professional[]; patientId?: string; close: () => void; done: (message: string) => void }) {
  const specialties = [...new Set(professionals.map(p => p.specialty))].sort((a, b) => a.localeCompare(b))
  const [patient, setPatient] = useState(patientId ?? '')
  const [specialty, setSpecialty] = useState(specialties[0] ?? '')
  const available = professionals.filter(p => p.specialty === specialty)
  const [chosen, setChosen] = useState('')
  const professional = available.find(p => p.id === chosen)?.id ?? available[0]?.id ?? ''
  const [date, setDate] = useState(today())
  const [time, setTime] = useState('')
  const [priority, setPriority] = useState<Priority>('NORMAL')
  const [reason, setReason] = useState('')
  const [attempt, setAttempt] = useState(0)
  const key = `${professional}|${date}`
  const slots = useLoad(async () => ({ key, list: professional && date ? await api.slots(professional, date) : [] }), [key, attempt])
  const loaded = slots.data?.key === key ? slots.data.list : null

  useEffect(() => { if (loaded) setTime(t => loaded.includes(t) ? t : loaded[0] ?? '') }, [loaded])

  const { error, setError, saving, submit } = useSubmit(async () => {
    try {
      const saved = await api.createAppointment({ patientId: patient, professionalId: professional, date, time, priority, reason })
      done(`Consulta de ${saved.patient} agendada para as ${saved.time}.`)
    } catch (e) { setAttempt(n => n + 1); throw e } // o horário pode ter sido ocupado por outra pessoa
  })

  return <Modal title="Novo agendamento" text="Preencha os dados da consulta" close={close}>
    <form className="form-grid" onSubmit={submit} onChange={() => setError('')}>
      <PatientField patients={patients} value={patient} set={setPatient} />
      <label>Especialidade<select value={specialty} onChange={e => setSpecialty(e.target.value)}>{specialties.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Profissional<select value={professional} onChange={e => setChosen(e.target.value)}>{available.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Data<input type="date" required min={today()} max={addDays(today(), 365)} value={date} onChange={e => setDate(e.target.value)} /></label>
      <label>Horário<select required disabled={!loaded?.length} value={time} onChange={e => setTime(e.target.value)}>{loaded?.length ? loaded.map(t => <option key={t}>{t}</option>) : <option value="">{loaded ? 'Sem horários livres' : slots.error ? 'Indisponível' : 'Carregando…'}</option>}</select></label>
      <PriorityField value={priority} set={setPriority} />
      <label>Motivo (opcional)<input maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="Ex.: consulta de rotina" /></label>
      {loaded?.length === 0 && <p className="form-hint full">Não há horários livres nesta data. Escolha outro dia ou profissional.</p>}
      {(error || slots.error) && <p className="form-error full" role="alert">{error || slots.error}</p>}
      <ModalActions close={close} label={saving ? 'Agendando…' : 'Confirmar agendamento'} disabled={saving || !time || !loaded} />
    </form>
  </Modal>
}

export function PatientForm({ close, done }: { close: () => void; done: (message: string) => void }) {
  const [name, setName] = useState('')
  const [cpf, setCpf] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [phone, setPhone] = useState('')
  const { error, saving, submit } = useSubmit(async () => {
    await api.createPatient({ name, cpf, birthDate, phone })
    done('Paciente cadastrado com sucesso.')
  })
  return <Modal title="Cadastrar paciente" text="Dados básicos do cadastro" close={close}>
    <form className="form-grid" onSubmit={submit}>
      <label className="full">Nome completo<input required maxLength={160} value={name} onChange={e => setName(e.target.value)} placeholder="Digite o nome completo" /></label>
      <label>CPF<input required inputMode="numeric" value={cpf} onChange={e => setCpf(maskCpf(e.target.value))} placeholder="000.000.000-00" /></label>
      <label>Nascimento<input required type="date" min="1900-01-01" max={today()} value={birthDate} onChange={e => setBirthDate(e.target.value)} /></label>
      <label className="full">Telefone<input required type="tel" value={phone} onChange={e => setPhone(maskPhone(e.target.value))} placeholder="(00) 00000-0000" /></label>
      <div className="privacy-note full"><ShieldCheck size={17} /> Use apenas dados fictícios nesta demonstração.</div>
      {error && <p className="form-error full" role="alert">{error}</p>}
      <ModalActions close={close} label={saving ? 'Salvando…' : 'Salvar paciente'} disabled={saving} />
    </form>
  </Modal>
}

export function ReferralForm({ patients, specialties, close, done }: { patients: Patient[]; specialties: Specialty[]; close: () => void; done: (message: string) => void }) {
  const [patient, setPatient] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [priority, setPriority] = useState<Priority>('NORMAL')
  const [reason, setReason] = useState('')
  const { error, saving, submit } = useSubmit(async () => {
    await api.createReferral({ patientId: patient, fromSpecialtyId: from, toSpecialtyId: to, priority, reason })
    done('Encaminhamento criado com sucesso.')
  })
  return <Modal title="Novo encaminhamento" text="Solicite a avaliação de outra especialidade" close={close}>
    <form className="form-grid" onSubmit={submit}>
      <PatientField patients={patients} value={patient} set={setPatient} />
      <label>Origem<select required value={from} onChange={e => { setFrom(e.target.value); if (e.target.value === to) setTo('') }}><option value="">Selecione</option>{specialties.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Destino<select required value={to} onChange={e => setTo(e.target.value)}><option value="">Selecione</option>{specialties.filter(s => s.id !== from).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <PriorityField value={priority} set={setPriority} />
      <label>Motivo (opcional)<input maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="Ex.: avaliação complementar" /></label>
      {error && <p className="form-error full" role="alert">{error}</p>}
      <ModalActions close={close} label={saving ? 'Salvando…' : 'Criar encaminhamento'} disabled={saving} />
    </form>
  </Modal>
}
