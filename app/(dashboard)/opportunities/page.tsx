import { OpportunityBoard } from '@/components/opportunities/opportunity-board'
import { OpportunityForm } from '@/components/opportunities/opportunity-form'
import { requireSession } from '@/lib/auth/session'
import { loadOpportunityOptions } from '@/services/opportunities/opportunity-options'
import { listOpportunities } from '@/services/opportunities/opportunity-service'

export default async function OpportunitiesPage() {
  const context = await requireSession()
  const [opportunities, options] = await Promise.all([listOpportunities(context), loadOpportunityOptions(context)])
  return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-blue-600">销售管道</p><h1 className="mt-1 text-3xl font-bold tracking-tight">销售商机</h1><p className="mt-2 text-slate-500">按阶段推进机会，集中掌握金额、概率和预计成交时间。</p></div><OpportunityForm customers={options.customers} owners={context.role === 'sales' ? [{ id: context.userId, fullName: context.fullName }] : options.owners} currentUserId={context.userId} /></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Metric label="商机总数" value={String(opportunities.length)} /><Metric label="管道金额" value={new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', notation: 'compact' }).format(opportunities.reduce((sum, item) => sum + item.amount, 0))} /><Metric label="已成交" value={String(opportunities.filter((item) => item.stage === 'won').length)} /><Metric label="平均概率" value={`${opportunities.length ? Math.round(opportunities.reduce((sum, item) => sum + item.probability, 0) / opportunities.length) : 0}%`} /></div><OpportunityBoard opportunities={opportunities} /></div>
}
function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-400">{label}</p><p className="mt-2 text-xl font-bold text-slate-900">{value}</p></div> }
