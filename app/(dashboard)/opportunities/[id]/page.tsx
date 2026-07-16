import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Building2, CalendarDays, CircleDollarSign, UserRound } from 'lucide-react'

import { OpportunityForm } from '@/components/opportunities/opportunity-form'
import { opportunityStageLabels, opportunityStageStyles } from '@/components/opportunities/opportunity-labels'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { loadOpportunityOptions } from '@/services/opportunities/opportunity-options'
import { getOpportunity } from '@/services/opportunities/opportunity-service'

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const context = await requireSession(); const { id } = await params; let opportunity
  try { opportunity = await getOpportunity(context, id) } catch (error) { if (error instanceof AppError && error.code === 'NOT_FOUND') notFound(); throw error }
  const options = await loadOpportunityOptions(context)
  return <div className="space-y-6"><Link href="/opportunities" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />返回销售管道</Link><div className="flex flex-col justify-between gap-4 sm:flex-row"><div><div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold tracking-tight">{opportunity.name}</h1><Badge className={opportunityStageStyles[opportunity.stage]}>{opportunityStageLabels[opportunity.stage]}</Badge></div><p className="mt-2 text-slate-500">成交概率 {opportunity.probability}%</p></div><OpportunityForm customers={options.customers} owners={context.role === 'sales' ? [{ id: context.userId, fullName: context.fullName }] : options.owners} currentUserId={context.userId} opportunity={opportunity} /></div><div className="grid gap-5 lg:grid-cols-[1fr_0.45fr]"><Card><CardHeader><CardTitle>商机概览</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><Detail icon={Building2} label="关联客户" value={opportunity.customer?.name || '客户'} /><Detail icon={UserRound} label="负责人" value={opportunity.owner?.fullName || '当前负责人'} /><Detail icon={CircleDollarSign} label="预计金额" value={new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(opportunity.amount)} /><Detail icon={CalendarDays} label="预计成交" value={opportunity.expectedCloseDate || '暂未确定'} /></CardContent></Card><Card><CardHeader><CardTitle>销售备注</CardTitle></CardHeader><CardContent><p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{opportunity.notes || '暂无备注'}</p></CardContent></Card></div></div>
}
function Detail({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: string }) { return <div className="rounded-xl bg-slate-50 p-4"><p className="flex items-center gap-2 text-xs font-semibold text-slate-400"><Icon className="size-4" />{label}</p><p className="mt-2 font-medium text-slate-800">{value}</p></div> }
