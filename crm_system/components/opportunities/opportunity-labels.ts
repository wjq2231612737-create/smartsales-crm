import type { OpportunityStage } from '@/types/domain'

export const opportunityStages: OpportunityStage[] = ['initial', 'discovery', 'proposal', 'negotiation', 'won', 'lost']
export const opportunityStageLabels: Record<OpportunityStage, string> = { initial: '初步接洽', discovery: '需求确认', proposal: '方案报价', negotiation: '商务谈判', won: '已成交', lost: '已流失' }
export const opportunityStageStyles: Record<OpportunityStage, string> = { initial: 'bg-slate-100 text-slate-700', discovery: 'bg-blue-50 text-blue-700', proposal: 'bg-violet-50 text-violet-700', negotiation: 'bg-amber-50 text-amber-700', won: 'bg-emerald-50 text-emerald-700', lost: 'bg-red-50 text-red-700' }
