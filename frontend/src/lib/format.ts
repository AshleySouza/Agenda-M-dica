export const digits = (value: string) => value.replace(/\D/g, '')

export function maskCpf(value: string) {
  return digits(value).slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

export function maskPhone(value: string) {
  const d = digits(value).slice(0, 11)
  if (d.length <= 2) return d
  const split = d.length > 10 ? 7 : 6
  return `(${d.slice(0, 2)}) ${d.slice(2, split)}${d.length > split ? `-${d.slice(split)}` : ''}`
}

export const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** O CPF chega mascarado (***.456.789-**): um CPF completo é comparado pelos seis dígitos visíveis. */
export function matchesPatient(patient: { name: string; cpf: string }, search: string) {
  if (!search.trim()) return true
  if (/^[\d.\-\s]+$/.test(search)) {
    const typed = digits(search)
    return digits(patient.cpf).includes(typed.length === 11 ? typed.slice(3, 9) : typed)
  }
  return normalize(patient.name).includes(normalize(search))
}

/** Aspas, separador ";" (Excel em português) e proteção contra fórmulas. */
export function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}
