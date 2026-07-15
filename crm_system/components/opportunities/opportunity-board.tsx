'use client'

import { useState } from 'react'

import type { OpportunityView } from '@/services/opportunities/opportunity-service'
import type { OpportunityStage } from '@/types/domain'

import { OpportunityCard } from './opportunity-card'
import { OpportunityColumn } from './opportunity-column'
import { opportunityStageLabels, opportunityStages } from './opportunity-labels'

export function OpportunityBoard({ opportunities }: { opportunities: OpportunityView[] }) {
  const [mobileStage, setMobileStage] = useState<OpportunityStage>('initial')
  const byStage = (stage: OpportunityStage) => opportunities.filter((item) => item.stage === stage)
  return <><div className="lg:hidden"><select aria-label="选择商机阶段" value={mobileStage} onChange={(event) => setMobileStage(event.target.value as OpportunityStage)} className="mb-4 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">{opportunityStages.map((stage) => <option key={stage} value={stage}>{opportunityStageLabels[stage]}（{byStage(stage).length}）</option>)}</select><div className="space-y-3">{byStage(mobileStage).map((item) => <OpportunityCard key={item.id} opportunity={item} />)}</div></div><div className="hidden grid-cols-6 gap-3 overflow-x-auto lg:grid">{opportunityStages.map((stage) => <OpportunityColumn key={stage} stage={stage} opportunities={byStage(stage)} />)}</div></>
}
