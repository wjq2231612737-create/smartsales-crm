'use client'

import { useState } from 'react'
import { BriefcaseBusiness } from 'lucide-react'

import { EmptyState } from '@/components/ui/empty-state'
import type { OpportunityView } from '@/services/opportunities/opportunity-service'
import type { OpportunityStage } from '@/types/domain'

import { OpportunityCard } from './opportunity-card'
import { OpportunityColumn } from './opportunity-column'
import { opportunityStageLabels, opportunityStages } from './opportunity-labels'

export function OpportunityBoard({ opportunities }: { opportunities: OpportunityView[] }) {
  const [mobileStage, setMobileStage] = useState<OpportunityStage>('initial')
  const byStage = (stage: OpportunityStage) => opportunities.filter((item) => item.stage === stage)
  if (opportunities.length === 0) return <EmptyState icon={BriefcaseBusiness} title="暂无销售商机" description="创建第一条商机后，可以在销售管道中推进阶段、金额和预计成交时间。" />
  return <><div className="lg:hidden"><select aria-label="选择商机阶段" value={mobileStage} onChange={(event) => setMobileStage(event.target.value as OpportunityStage)} className="mb-4 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">{opportunityStages.map((stage) => <option key={stage} value={stage}>{opportunityStageLabels[stage]}（{byStage(stage).length}）</option>)}</select><div className="space-y-3">{byStage(mobileStage).map((item) => <OpportunityCard key={item.id} opportunity={item} />)}{byStage(mobileStage).length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">当前阶段暂无商机，请选择其他阶段查看。</p> : null}</div></div><div className="hidden grid-flow-col auto-cols-[minmax(260px,1fr)] gap-3 overflow-x-auto pb-2 lg:grid">{opportunityStages.map((stage) => <OpportunityColumn key={stage} stage={stage} opportunities={byStage(stage)} />)}</div></>
}
