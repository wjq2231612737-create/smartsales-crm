import { notFound } from 'next/navigation'
import { Bot, BriefcaseBusiness, CalendarClock, ContactRound, ListTodo, Mail, MapPin, MessageSquareText, Phone, UserRound } from 'lucide-react'

import { CustomerHeader } from '@/components/customers/customer-header'
import { CustomerTabs, type CustomerTab } from '@/components/customers/customer-tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { getCustomer } from '@/services/customers/customer-service'

const validTabs: CustomerTab[] = ['overview', 'contacts', 'follow-ups', 'opportunities', 'tasks', 'ai']

export default async function CustomerDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const context = await requireSession()
  const { id } = await params
  let customer
  try { customer = await getCustomer(context, id) } catch (error) { if (error instanceof AppError && error.code === 'NOT_FOUND') notFound(); throw error }
  const requestedTab = (await searchParams).tab as CustomerTab | undefined
  const activeTab = requestedTab && validTabs.includes(requestedTab) ? requestedTab : 'overview'

  return (
    <div className="space-y-6">
      <CustomerHeader customer={customer} />
      <CustomerTabs customerId={customer.id} active={activeTab} />
      {activeTab === 'overview' ? <Overview customer={customer} /> : null}
      {activeTab === 'contacts' ? <EmptyState icon={ContactRound} title="暂无联系人" description="联系人模块将在此展示客户的主要决策人和其他联系人。" /> : null}
      {activeTab === 'follow-ups' ? <EmptyState icon={MessageSquareText} title="暂无跟进记录" description="后续跟进会按时间倒序形成完整销售时间线。" /> : null}
      {activeTab === 'opportunities' ? <EmptyState icon={BriefcaseBusiness} title="暂无销售商机" description="为客户创建商机后，可在此追踪阶段、金额和成交概率。" /> : null}
      {activeTab === 'tasks' ? <EmptyState icon={ListTodo} title="暂无关联任务" description="客户相关的待办与协作任务会集中显示在这里。" /> : null}
      {activeTab === 'ai' ? <EmptyState icon={Bot} title="AI 销售助手" description="AI 将基于授权范围内的客户资料生成跟进建议和销售摘要。" /> : null}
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
