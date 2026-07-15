import Link from 'next/link'
import { ArrowRight, BriefcaseBusiness, ContactRound, ListTodo } from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const modules = [
  { title: '客户管理', description: '集中管理客户资料、联系人与跟进时间线', href: '/customers', icon: ContactRound },
  { title: '销售商机', description: '通过阶段管道推动销售机会持续前进', href: '/opportunities', icon: BriefcaseBusiness },
  { title: '任务协作', description: '安排销售任务并追踪负责人和完成状态', href: '/tasks', icon: ListTodo },
]

export default function DashboardPage() {
  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm font-semibold text-blue-600">销售总览</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">工作台</h1>
        <p className="mt-2 text-slate-500">CRM 核心模块已就绪，业务数据将在后续模块中汇总展示。</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {modules.map(({ title, description, href, icon: Icon }) => (
          <Card key={href} className="transition hover:-translate-y-0.5 hover:shadow-md">
            <CardHeader>
              <span className="mb-2 grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-600"><Icon className="size-5" /></span>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href={href} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700">进入模块 <ArrowRight className="size-4" /></Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
