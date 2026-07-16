import { BriefcaseBusiness, CalendarCheck2, CircleDollarSign, ContactRound, ListChecks, UserPlus } from 'lucide-react'
import { DueTasks } from '@/components/dashboard/due-tasks'
import { MetricCard } from '@/components/dashboard/metric-card'
import { OpportunityChart } from '@/components/dashboard/opportunity-chart'
import { RecentActivity } from '@/components/dashboard/recent-activity'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { requireSession } from '@/lib/auth/session'
import { getDashboardSummary } from '@/services/dashboard/dashboard-service'

export default async function DashboardPage() {
  const context = await requireSession(); const summary = await getDashboardSummary(context); const money = (value: number) => new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', notation: 'compact', maximumFractionDigits: 1 }).format(value)
  const cards = [
    { icon: ContactRound, label: '客户总数', value: String(summary.metrics.customerTotal), hint: '当前授权范围内的有效客户' },
    { icon: UserPlus, label: '本月新增', value: String(summary.metrics.monthlyNewCustomers), hint: '本月录入的新客户' },
    { icon: CalendarCheck2, label: '待跟进', value: String(summary.metrics.followUpDue), hint: '计划时间已到的客户' },
    { icon: ListChecks, label: '逾期任务', value: String(summary.metrics.overdueTasks), hint: '仍需处理的逾期任务' },
    { icon: BriefcaseBusiness, label: '在途商机金额', value: money(summary.metrics.activeOpportunityAmount), hint: '未成交与未流失的商机' },
    { icon: CircleDollarSign, label: '本月成交金额', value: money(summary.metrics.monthlyWonAmount), hint: '本月进入成交阶段的商机' },
  ]
  return <div className="space-y-7"><div><p className="text-sm font-semibold text-blue-600">销售总览</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">你好，{context.fullName}</h1><p className="mt-2 text-slate-500">这里是你当前权限范围内的业务进展。</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map((card) => <MetricCard key={card.label} {...card} />)}</div><div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]"><Card><CardHeader><CardTitle>销售阶段分布</CardTitle></CardHeader><CardContent><OpportunityChart data={summary.stageDistribution} /></CardContent></Card><Card><CardHeader><CardTitle>待办任务</CardTitle></CardHeader><CardContent><DueTasks tasks={summary.dueTasks} /></CardContent></Card></div><Card><CardHeader><CardTitle>最近客户动态</CardTitle></CardHeader><CardContent><RecentActivity activities={summary.recentActivities} /></CardContent></Card></div>
}
