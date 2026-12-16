import { useState } from 'react'
import { Activity, CalendarDays, Download } from 'lucide-react'
import { api } from '../api'
import { Empty, LoadState, PanelHead } from '../components/ui'
import { useLoad } from '../hooks'
import { addDays, shortDate, today } from '../lib/dates'
import { csvCell } from '../lib/format'
import { averageWait, bySpecialty, isActive, percent } from '../lib/metrics'
import { priorityLabel, statusLabel, type Appointment } from '../types'

function exportCsv(list: Appointment[], from: string, to: string) {
  const header = ['Data', 'Horário', 'Paciente', 'Especialidade', 'Profissional', 'Prioridade', 'Status']
  const rows = list.map(a => [shortDate(a.date), a.time, a.patient, a.specialty, a.professional, priorityLabel[a.priority], statusLabel[a.status]])
  const csv = [header, ...rows].map(row => row.map(csvCell).join(';')).join('\r\n')
  // O BOM faz o Excel reconhecer os acentos.
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `consultas-${from}-a-${to}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Reports({ version, notify }: { version: number; notify: (message: string) => void }) {
  const [from, setFrom] = useState(addDays(today(), -29))
  const [to, setTo] = useState(today())
  const { data, error } = useLoad(() => api.appointments(from, to), [from, to, version])
  const list = data ?? []
  const active = list.filter(isActive)
  const finished = list.filter(a => a.status === 'FINISHED').length
  const cancelled = list.length - active.length
  const wait = averageWait(list)
  const specialties = bySpecialty(active)

  return <>
    <div className="report-toolbar">
      <div><CalendarDays size={17} /><label>De<input type="date" value={from} max={to} onChange={e => { if (e.target.value) setFrom(e.target.value) }} /></label><label>Até<input type="date" value={to} min={from} onChange={e => { if (e.target.value) setTo(e.target.value) }} /></label></div>
      <button className="primary-button" disabled={list.length === 0} onClick={() => { exportCsv(list, from, to); notify('Relatório CSV gerado com sucesso.') }}><Download size={17} /> Exportar CSV</button>
    </div>
    {!data ? <LoadState error={error} /> : <section className="report-grid">
      <div className="panel">
        <PanelHead title="Consultas por especialidade" text="Sem as canceladas, no período selecionado" />
        {specialties.length === 0 ? <Empty icon={<Activity />} title="Sem consultas no período" text="Escolha outras datas para ver os indicadores." />
          : <div className="chart-bars">{specialties.map(s => <div className="chart" key={s.name}><span>{s.name}</span><div><i style={{ width: `${s.total / specialties[0].total * 100}%` }} /></div><strong>{s.total}</strong></div>)}</div>}
      </div>
      <div className="panel">
        <PanelHead title="Resumo do período" text="Principais indicadores" />
        <div className="report-numbers">
          <span><small>Consultas</small><strong>{list.length}</strong><em>no total</em></span>
          <span><small>Atendimentos</small><strong>{finished}</strong><em>{percent(finished, list.length)}% do total</em></span>
          <span><small>Cancelamentos</small><strong>{cancelled}</strong><em>{percent(cancelled, list.length)}% do total</em></span>
          <span><small>Espera média</small><strong>{wait === null ? '—' : `${wait} min`}</strong><em>até o atendimento</em></span>
        </div>
      </div>
    </section>}
  </>
}
