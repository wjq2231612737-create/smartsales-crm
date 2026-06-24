import { MemberForm } from '@/components/team/member-form'
import { TeamTable } from '@/components/team/team-table'
import { requireSession } from '@/lib/auth/session'
import { listMembers } from '@/services/team/team-service'
export default async function TeamPage() { const context = await requireSession(); const members = await listMembers(context); return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-blue-600">组织协作</p><h1 className="mt-1 text-3xl font-bold tracking-tight">团队管理</h1><p className="mt-2 text-slate-500">查看成员、角色与账户状态。角色和启停控制仅向管理员开放。</p></div>{context.role === 'admin' ? <MemberForm /> : null}</div><TeamTable members={members} canManage={context.role === 'admin'} currentUserId={context.userId} /></div> }
