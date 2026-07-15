import type { OpportunityView } from '@/services/opportunities/opportunity-service'
import type { OpportunityStage } from '@/types/domain'

import { OpportunityCard } from './opportunity-card'
import { opportunityStageLabels } from './opportunity-labels'

export function OpportunityColumn({ stage, opportunities }: { stage: OpportunityStage; opportunities: OpportunityView[] }) {
  const amount = opportunities.reduce((sum, item) => sum + item.amount, 0)
  return <section className="w-[280px] shrink-0 rounded-2xl bg-slate-100/70 p-3 lg:w-auto"><div className="mb-3 flex items-start justify-between"><div><h2 className="text-sm font-semibold text-slate-800">{opportunityStageLabels[stage]}</h2><p className="mt-1 text-xs text-slate-400">¥{new Intl.NumberFormat('zh-CN', { notation: 'compact' }).format(amount)}</p></div><span className="grid size-7 place-items-center rounded-full bg-white text-xs font-bold text-slate-600 shadow-sm">{opportunities.length}</span></div><div className="space-y-3">{opportunities.map((item) => <OpportunityCard key={item.id} opportunity={item} />)}{opportunities.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-400">暂无商机</div> : null}</div></section>
}
