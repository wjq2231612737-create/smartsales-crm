import { deriveOpportunityStatus, normalizeOpportunityProbability } from '@/lib/business/opportunities'
import { isTaskOverdue } from '@/lib/business/tasks'

describe('opportunity rules', () => {
  it('sets won opportunities to 100 percent', () => {
    expect(normalizeOpportunityProbability('won', 20)).toBe(100)
  })

  it('sets lost opportunities to zero percent', () => {
    expect(normalizeOpportunityProbability('lost', 80)).toBe(0)
  })

  it('keeps an open opportunity probability within range', () => {
    expect(normalizeOpportunityProbability('proposal', 65)).toBe(65)
    expect(normalizeOpportunityProbability('initial', 140)).toBe(100)
  })

  it('derives business status from the stage', () => {
    expect(deriveOpportunityStatus('discovery')).toBe('open')
    expect(deriveOpportunityStatus('won')).toBe('won')
    expect(deriveOpportunityStatus('lost')).toBe('lost')
  })
})

describe('task overdue rule', () => {
  const now = new Date('2026-07-15T00:00:00.000Z')

  it('marks an unfinished past task as overdue', () => {
    expect(isTaskOverdue({ dueAt: '2026-07-14T23:59:59.000Z', status: 'todo' }, now)).toBe(true)
  })

  it('does not mark completed or cancelled tasks as overdue', () => {
    expect(isTaskOverdue({ dueAt: '2026-07-14T00:00:00.000Z', status: 'done' }, now)).toBe(false)
    expect(isTaskOverdue({ dueAt: '2026-07-14T00:00:00.000Z', status: 'cancelled' }, now)).toBe(false)
  })

  it('does not mark a task without a due time as overdue', () => {
    expect(isTaskOverdue({ dueAt: null, status: 'todo' }, now)).toBe(false)
  })
})

