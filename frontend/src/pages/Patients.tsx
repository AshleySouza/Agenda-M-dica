import { useState } from 'react'
import { ArrowRight, Plus, Stethoscope, Users, X } from 'lucide-react'
import { api } from '../api'
import { Avatar, Badge, Dialog, Empty, LoadState, SearchBox } from '../components/ui'
import { useLoad } from '../hooks'
import { shortDate } from '../lib/dates'
import { maskPhone, matchesPatient } from '../lib/format'
import { statusLabel, statusTone, type Patient } from '../types'

const lastVisit = (p: Patient) => p.lastVisit ? shortDate(p.lastVisit) : 'Sem atendimentos'

export function Patients({ patients, select }: { patients: Patient[]; select: (p: Patient) => void }) {
  const [search, setSearch] = useState('')
  const visible = patients.filter(p => matchesPatient(p, search))
  return <section className="panel workspace">
    <div className="workspace-toolbar"><SearchBox value={search} set={setSearch} placeholder="Buscar por nome ou CPF..." /><span className="result-count">{visible.length} {visible.length === 1 ? 'paciente encontrado' : 'pacientes encontrados'}</span></div>
    {visible.length === 0 ? <Empty icon={<Users />} title="Nenhum paciente encontrado" text="Confira a busca ou cadastre um novo paciente." /> : <div className="patient-table">
      <div className="table-head"><span>Paciente</span><span>CPF</span><span>Nascimento</span><span>Telefone</span><span>Último atendimento</span><span /></div>
      {visible.map(p => <button className="patient-row" key={p.id} onClick={() => select(p)}>
        <span className="patient-name"><Avatar name={p.name} tone="blue" /><strong>{p.name}</strong></span>
        <span>{p.cpf}</span><span>{shortDate(p.birthDate)}</span><span>{maskPhone(p.phone)}</span><span>{lastVisit(p)}</span><ArrowRight size={17} />
      </button>)}
    </div>}
  </section>
}

export function PatientDrawer({ patient, close, schedule }: { patient: Patient; close: () => void; schedule: () => void }) {
  const { data, error } = useLoad(() => api.history(patient.id), [patient.id])
  return <Dialog className="drawer" label="patient-name" close={close}>
    <button className="icon-button drawer-close" onClick={close} aria-label="Fechar"><X size={20} /></button>
    <div className="patient-hero"><Avatar name={patient.name} tone="blue" large /><h2 id="patient-name">{patient.name}</h2><p>Cadastro ativo</p></div>
    <div className="patient-data"><span><small>CPF</small><strong>{patient.cpf}</strong></span><span><small>Nascimento</small><strong>{shortDate(patient.birthDate)}</strong></span><span><small>Telefone</small><strong>{maskPhone(patient.phone)}</strong></span><span><small>Último atendimento</small><strong>{lastVisit(patient)}</strong></span></div>
    <button className="primary-button drawer-action" onClick={schedule}><Plus size={17} /> Agendar nova consulta</button>
    <h3>Histórico de consultas</h3>
    {!data ? <LoadState error={error} /> : data.length === 0 ? <p className="loading">Nenhuma consulta registrada.</p>
      : data.map(a => <div className="history" key={a.id}><Stethoscope size={18} /><span><strong>{a.specialty}</strong><small>{shortDate(a.date)}, {a.time} · {a.professional}</small></span><Badge text={statusLabel[a.status]} tone={statusTone[a.status]} /></div>)}
  </Dialog>
}
