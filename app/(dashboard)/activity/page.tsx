import { ActivityTable } from '@/components/activity/activity-table'
import { requireSession } from '@/lib/auth/session'
import { listActivity } from '@/services/activity/activity-service'
export default async function ActivityPage() { const context = await requireSession(); const result = await listActivity(context); return <div className="space-y-6"><div><p className="text-sm font-semibold text-blue-600">安全审计</p><h1 className="mt-1 text-3xl font-bold tracking-tight">活动日志</h1><p className="mt-2 text-slate-500">查看组织内关键业务写入、角色变更和账户状态变更。</p></div><ActivityTable activities={result.items} /></div> }
