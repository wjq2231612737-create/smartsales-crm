export type AppRole = 'admin' | 'manager' | 'sales'
export type CustomerStatus = 'lead' | 'contacted' | 'qualified' | 'won' | 'lost'
export type CustomerLevel = 'a' | 'b' | 'c'
export type OpportunityStage = 'initial' | 'discovery' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type OpportunityStatus = 'open' | 'won' | 'lost'
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled'
export type TaskPriority = 'low' | 'normal' | 'high'
export type FollowUpType = 'phone' | 'email' | 'meeting' | 'wechat' | 'other'

export type AuthContext = {
  userId: string
  organizationId: string
  role: AppRole
  fullName: string
  email: string
}

export type Profile = {
  id: string
  organizationId: string
  fullName: string
  email: string
  role: AppRole
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
  updatedAt: string
}

export type Customer = {
  id: string
  organizationId: string
  ownerId: string
  owner?: Pick<Profile, 'id' | 'fullName'>
  name: string
  company: string | null
  email: string | null
  phone: string | null
  source: string | null
  level: CustomerLevel
  status: CustomerStatus
  address: string | null
  notes: string | null
  nextFollowUpAt: string | null
  deletedAt: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type Contact = {
  id: string
  organizationId: string
  customerId: string
  name: string
  title: string | null
  email: string | null
  phone: string | null
  isPrimary: boolean
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type FollowUp = {
  id: string
  organizationId: string
  customerId: string
  createdBy: string
  author?: Pick<Profile, 'id' | 'fullName'>
  followUpType: FollowUpType
  occurredAt: string
  content: string
  result: string | null
  nextAction: string | null
  nextFollowUpAt: string | null
  createdAt: string
  updatedAt: string
}

export type Opportunity = {
  id: string
  organizationId: string
  customerId: string
  ownerId: string
  name: string
  stage: OpportunityStage
  status: OpportunityStatus
  amount: number
  probability: number
  expectedCloseDate: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type CrmTask = {
  id: string
  organizationId: string
  customerId: string | null
  assigneeId: string
  createdBy: string
  title: string
  description: string | null
  dueAt: string | null
  priority: TaskPriority
  status: TaskStatus
  completedAt: string | null
  overdue: boolean
  createdAt: string
  updatedAt: string
}

export type ActivityLog = {
  id: number
  organizationId: string
  actorId: string | null
  entityType: string
  entityId: string | null
  action: string
  metadata: Record<string, unknown>
  createdAt: string
}

