'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Building2, CalendarDays, CircleDollarSign, UserRound } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import type { OpportunityView } from '@/services/opportunities/opportunity-service'
import type { OpportunityStage } from '@/types/domain'

import { opportunityStageLabels, opportunityStageStyles, opportunityStages } from './opportunity-labels'

export function OpportunityCard({ opportunity }: { opportunity: OpportunityView }) {
  const router = useRouter(); const [pending, setPending] = useState(false)
  async function move(stage: OpportunityStage) { if (stage === opportunity.stage) return; setPending(true); try { const response = await fetch(`/api/opportunities/${opportunity.id}/stage`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ stage }) }); if (response.ok) router.refresh() } finally { setPending(false) } }
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-2"><Link href={`/opportunities/${opportunity.id}`} className="font-semibold text-slate-950 hover:text-blue-600">{opportunity.name}</Link><Badge className={opportunityStageStyles[opportunity.stage]}>{opportunity.probability}%</Badge></div><div className="mt-3 space-y-2 text-xs text-slate-500"><p className="flex items-center gap-2"><Building2 className="size-3.5" />{opportunity.customer?.name || '关联客户'}</p><p className="flex items-center gap-2"><UserRound className="size-3.5" />{opportunity.owner?.fullName || '当前负责人'}</p><p className="flex items-center gap-2 font-semibold text-slate-700"><CircleDollarSign className="size-3.5 text-emerald-600" />{new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(opportunity.amount)}</p>{opportunity.expectedCloseDate ? <p className="flex items-center gap-2"><CalendarDays className="size-3.5" />预计 {opportunity.expectedCloseDate}</p> : null}</div><select aria-label={`移动商机 ${opportunity.name}`} disabled={pending} value={opportunity.stage} onChange={(event) => move(event.target.value as OpportunityStage)} className="mt-4 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-medium outline-none focus:border-blue-500">{opportunityStages.map((stage) => <option key={stage} value={stage}>{opportunityStageLabels[stage]}</option>)}</select></article>
}
