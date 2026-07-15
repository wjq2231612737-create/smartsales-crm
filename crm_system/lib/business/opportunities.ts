import type { OpportunityStage, OpportunityStatus } from '@/types/domain'

export function normalizeOpportunityProbability(stage: OpportunityStage, probability: number) {
  if (stage === 'won') return 100
  if (stage === 'lost') return 0
  return Math.min(100, Math.max(0, probability))
}

export function deriveOpportunityStatus(stage: OpportunityStage): OpportunityStatus {
  if (stage === 'won') return 'won'
  if (stage === 'lost') return 'lost'
  return 'open'
}

