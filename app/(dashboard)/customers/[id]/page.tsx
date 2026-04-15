import { notFound } from 'next/navigation'
import { BriefcaseBusiness, CalendarClock, Mail, MapPin, Phone, UserRound } from 'lucide-react'

import { CustomerAssistant } from '@/components/ai/customer-assistant'
import { CustomerHeader } from '@/components/customers/customer-header'
import { CustomerTabs, type CustomerTab } from '@/components/customers/customer-tabs'
import { ContactList } from '@/components/contacts/contact-list'
import { FollowUpTimeline } from '@/components/follow-ups/follow-up-timeline'
import { OpportunityCard } from '@/components/opportunities/opportunity-card'
import { TaskList } from '@/components/tasks/task-list'
import { Alert } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { isAiConfigured } from '@/lib/ai/client'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { getCustomer } from '@/services/customers/customer-service'
import { listContacts } from '@/services/customers/contact-service'
import { listFollowUps } from '@/services/customers/follow-up-service'
import { listOpportunities } from '@/services/opportunities/opportunity-service'
import { listTasks } from '@/services/tasks/task-service'
import { taskQuerySchema } from '@/lib/validation/tasks'

const validTabs: CustomerTab[] = ['overview', 'contacts', 'follow-ups', 'opportunities', 'tasks', 'ai']

export default async function CustomerDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const context = await requireSession()
  const { id } = await params
  let customer
  try { customer = await getCustomer(context, id) } catch (error) { if (error instanceof AppError && error.code === 'NOT_FOUND') notFound(); throw error }
  const requestedTab = (await searchParams).tab as CustomerTab | undefined
  const activeTab = requestedTab && validTabs.includes(requestedTab) ? requestedTab : 'overview'
  let contacts: Awaited<ReturnType<typeof listContacts>> = []
  let followUps: Awaited<ReturnType<typeof listFollowUps>> = []
  let opportunities: Awaited<ReturnType<typeof listOpportunities>> = []
  let tasks: Awaited<ReturnType<typeof listTasks>>['items'] = []
  let sectionError: string | null = null
  try {
    if (activeTab === 'contacts') contacts = await listContacts(context, customer.id)
    if (activeTab === 'follow-ups') followUps = await listFollowUps(context, customer.id)
    if (activeTab === 'opportunities') opportunities = (await listOpportunities(context)).filter((opportunity) => opportunity.customerId === customer.id)
    if (activeTab === 'tasks') {
      const query = taskQuerySchema.parse({ view: context.role === 'sales' ? 'mine' : 'team', page_size: 100 })
      tasks = (await listTasks(context, query)).items.filter((task) => task.customerId === customer.id)
    }
  } catch {
    sectionError = '该分区暂时加载失败，请稍后刷新重试。'
  }

  return (
    <div className="space-y-6">
      <CustomerHeader customer={customer} />
      <CustomerTabs customerId={customer.id} active={activeTab} />
      {sectionError ? <Alert className="border-red-200 bg-red-50 text-red-800">{sectionError}</Alert> : null}
      {activeTab === 'overview' ? <Overview customer={customer} /> : null}
      {activeTab === 'contacts' && !sectionError ? <ContactList customerId={customer.id} contacts={contacts} /> : null}
      {activeTab === 'follow-ups' && !sectionError ? <FollowUpTimeline customerId={customer.id} followUps={followUps} currentUserId={context.userId} role={context.role} /> : null}
      {activeTab === 'opportunities' && !sectionError ? (opportunities.length > 0 ? <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{opportunities.map((opportunity) => <OpportunityCard key={opportunity.id} opportunity={opportunity} />)}</div> : <EmptyState icon={BriefcaseBusiness} title="暂无销售商机" description="为客户创建商机后，可在此追踪阶段、金额和成交概率。" />) : null}
      {activeTab === 'tasks' && !sectionError ? <TaskList tasks={tasks} /> : null}
      {activeTab === 'ai' ? <CustomerAssistant customerId={customer.id} enabled={isAiConfigured()} /> : null}
    </div>
  )
}

function Overview({ customer }: { customer: Awaited<ReturnType<typeof getCustomer>> }) {
  const details = [
    { icon: UserRound, label: '负责人', value: customer.owner?.fullName || '当前负责人' },
    { icon: Mail, label: '邮箱', value: customer.email || '未填写' },
    { icon: Phone, label: '电话', value: customer.phone || '未填写' },
    { icon: MapPin, label: '地址', value: customer.address || '未填写' },
    { icon: CalendarClock, label: '下次跟进', value: customer.nextFollowUpAt ? new Date(customer.nextFollowUpAt).toLocaleString('zh-CN') : '暂无安排' },
  ]
  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
      <Card><CardHeader><CardTitle>基础信息</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">{details.map(({ icon: Icon, label, value }) => <div key={label} className="rounded-xl bg-slate-50 p-4"><p className="flex items-center gap-2 text-xs font-semibold text-slate-400"><Icon className="size-4" />{label}</p><p className="mt-2 break-words text-sm font-medium text-slate-700">{value}</p></div>)}</CardContent></Card>
      <Card><CardHeader><CardTitle>销售备注</CardTitle></CardHeader><CardContent><p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{customer.notes || '暂无备注，可通过编辑客户补充销售背景与关键事项。'}</p></CardContent></Card>
    </div>
  )
}
