import { describe, expect, it } from 'vitest'
import type { Appointment } from '../types'
import { addMonths, ago, rangeOf } from './dates'
import { csvCell, maskCpf, maskPhone, matchesPatient } from './format'
import { averageWait } from './metrics'

describe('datas', () => {
  it('calcula a semana de segunda a domingo', () => {
    expect(rangeOf('Semana', '2026-12-15')).toEqual(['2026-12-14', '2026-12-20'])
    expect(rangeOf('Semana', '2026-12-20')).toEqual(['2026-12-14', '2026-12-20'])
  })
  it('calcula o mês, inclusive fevereiro bissexto e a virada do ano', () => {
    expect(rangeOf('Mês', '2028-02-10')).toEqual(['2028-02-01', '2028-02-29'])
    expect(rangeOf('Mês', '2026-12-31')).toEqual(['2026-12-01', '2026-12-31'])
  })
  it('não pula meses curtos ao navegar', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-01')
  })
  it('descreve o tempo decorrido', () => {
    const now = Date.parse('2026-12-15T12:00:00Z')
    expect(ago('2026-12-15T11:30:00Z', now)).toBe('há 30 min')
    expect(ago('2026-12-14T11:30:00Z', now)).toBe('há 1 dia')
  })
})

describe('formatos', () => {
  it('aplica a máscara de CPF durante a digitação', () => {
    expect(maskCpf('5299')).toBe('529.9')
    expect(maskCpf('529982247')).toBe('529.982.247')
    expect(maskCpf('5299822472')).toBe('529.982.247-2')
    expect(maskCpf('52998224725999')).toBe('529.982.247-25')
  })
  it('aplica a máscara de telefone fixo e celular', () => {
    expect(maskPhone('1133334444')).toBe('(11) 3333-4444')
    expect(maskPhone('11999998888')).toBe('(11) 99999-8888')
  })
  it('busca sem acento e por CPF completo', () => {
    const patient = { name: 'José Roberto', cpf: '***.982.247-**' }
    expect(matchesPatient(patient, 'jose')).toBe(true)
    expect(matchesPatient(patient, '529.982.247-25')).toBe(true)
    expect(matchesPatient(patient, '111.111.111-11')).toBe(false)
  })
  it('protege o CSV contra fórmulas e aspas', () => {
    expect(csvCell('=1+1')).toBe('"\'=1+1"')
    expect(csvCell('a"b')).toBe('"a""b"')
  })
})

it('calcula a espera média só com quem já foi atendido', () => {
  const base = { checkedInAt: '2026-12-15T11:00:00Z' } as Appointment
  expect(averageWait([{ ...base, startedAt: '2026-12-15T11:20:00Z' }, { ...base, startedAt: null }])).toBe(20)
  expect(averageWait([])).toBeNull()
})
