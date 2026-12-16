import { FileText, Plus } from 'lucide-react'
import { Avatar, Empty, PriorityBadge } from '../components/ui'
import { ago } from '../lib/dates'
import { referralLabel, type Referral, type ReferralStatus } from '../types'

export const isPending = (r: Referral) => r.status === 'REQUESTED' || r.status === 'IN_REVIEW'

export function Referrals({ referrals, create, change }: { referrals: Referral[]; create: () => void; change: (r: Referral, status: ReferralStatus) => void }) {
  const pending = referrals.filter(isPending)
  const urgent = pending.filter(r => r.priority === 'PRIORITY').length
  return <section className="panel workspace">
    <div className="referral-head">
      <div><FileText size={21} /><span><strong>{pending.length} {pending.length === 1 ? 'solicitação pendente' : 'solicitações pendentes'}</strong><small>{urgent} com prioridade</small></span></div>
      <button className="secondary-button" onClick={create}><Plus size={17} /> Novo encaminhamento</button>
    </div>
    <div className="referral-list">{referrals.map(item => <article key={item.id}>
      <Avatar name={item.patient} tone="purple" />
      <span><strong>{item.patient}</strong><small>{item.from} → {item.to} · criado {ago(item.createdAt)}{item.reason ? ` · ${item.reason}` : ''}</small></span>
      <PriorityBadge priority={item.priority} />
      <select aria-label={`Status do encaminhamento de ${item.patient}`} value={item.status} onChange={e => change(item, e.target.value as ReferralStatus)}>{(Object.keys(referralLabel) as ReferralStatus[]).map(s => <option key={s} value={s}>{referralLabel[s]}</option>)}</select>
    </article>)}</div>
    {referrals.length === 0 && <Empty icon={<FileText />} title="Nenhum encaminhamento" text="Crie o primeiro encaminhamento entre especialidades." />}
  </section>
}
