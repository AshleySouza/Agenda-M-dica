import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Check, Search, X } from 'lucide-react'
import { useEscape } from '../hooks'
import { priorityLabel, type Priority } from '../types'

export function Avatar({ name, tone, large }: { name: string; tone: string; large?: boolean }) {
  const words = name.split(' ').filter(word => word && !/^Dra?\.$/.test(word))
  return <span aria-hidden="true" className={`avatar ${tone} ${large ? 'large' : ''}`}>{words.map(w => w[0]).slice(0, 2).join('').toUpperCase()}</span>
}

export function Badge({ text, tone }: { text: string; tone: string }) {
  return <span className={`badge ${tone}`}><i />{text}</span>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge text={priorityLabel[priority]} tone={priority === 'PRIORITY' ? 'amber' : 'neutral'} />
}

export function Stat({ icon, label, value, text, tone }: { icon: ReactNode; label: string; value: string; text: string; tone: string }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><span>{label}</span><strong>{value}</strong><small>{text}</small></article>
}

export function PanelHead({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="panel-head"><div><h2>{title}</h2><p>{text}</p></div>{action}</div>
}

export function SearchBox({ value, set, placeholder }: { value: string; set: (v: string) => void; placeholder: string }) {
  return <label className="search-box"><Search size={18} /><input type="search" aria-label={placeholder} value={value} onChange={e => set(e.target.value)} placeholder={placeholder} /></label>
}

export function Bar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return <div className="bar"><span><small>{label}</small><strong>{value}%</strong></span><div><i className={tone} style={{ width: `${value}%` }} /></div></div>
}

export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="empty"><span>{icon}</span><strong>{title}</strong><p>{text}</p></div>
}

/** Mensagem de carregamento ou de erro de uma lista. */
export function LoadState({ error }: { error: string }) {
  return error ? <p className="form-error" role="alert">{error}</p> : <p className="loading" role="status">Carregando…</p>
}

/** Foca a janela ao abrir e devolve o foco ao fechar. */
function useDialogFocus() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => previous?.focus()
  }, [])
  return ref
}

export function Dialog({ className, label, close, children }: { className: string; label: string; close: () => void; children: ReactNode }) {
  useEscape(close)
  const ref = useDialogFocus()
  return <div className={className === 'drawer' ? 'drawer-backdrop' : 'modal-backdrop'} onMouseDown={e => { if (e.target === e.currentTarget) close() }}>
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={label} className={className}>{children}</div>
  </div>
}

export function Modal({ title, text, close, children }: { title: string; text: string; close: () => void; children: ReactNode }) {
  const id = useId()
  return <Dialog className="modal" label={id} close={close}>
    <div className="modal-head">
      <div><p className="eyebrow">SAÚDE CONECTA</p><h2 id={id}>{title}</h2><span>{text}</span></div>
      <button className="icon-button" onClick={close} aria-label="Fechar"><X size={19} /></button>
    </div>
    {children}
  </Dialog>
}

export function ModalActions({ close, label, disabled }: { close: () => void; label: string; disabled?: boolean }) {
  return <div className="modal-actions full">
    <button type="button" className="secondary-button" onClick={close}>Cancelar</button>
    <button className="primary-button" type="submit" disabled={disabled}><Check size={17} />{label}</button>
  </div>
}
