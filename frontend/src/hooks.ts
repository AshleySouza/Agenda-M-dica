import { useEffect, useState } from 'react'
import { errorMessage } from './api'

/** Carrega dados e ignora respostas antigas quando as dependências mudam. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; error: string }>({ data: null, error: '' })
  useEffect(() => {
    let current = true
    load().then(
      data => { if (current) setState({ data, error: '' }) },
      error => { if (current) setState({ data: null, error: errorMessage(error) }) },
    )
    return () => { current = false }
  }, deps)
  return state
}

export function useEscape(close: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])
}
