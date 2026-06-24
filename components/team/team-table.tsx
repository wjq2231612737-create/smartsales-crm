import { UsersRound } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Profile } from '@/types/domain'

import { MemberActions } from './member-actions'

const labels = { admin: '管理员', manager: '销售经理', sales: '销售人员' }

export function TeamTable({
  members,
  canManage,
  currentUserId,
}: {
  members: Profile[]
  canManage: boolean
  currentUserId: string
}) {
  if (members.length === 0) {
    return <EmptyState icon={UsersRound} title="暂无团队成员" description="创建成员账号后，可以在这里维护角色和账号状态。" />
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <Table className="min-w-[680px]">
        <TableHeader>
          <TableRow>
            <TableHead>成员</TableHead>
            <TableHead>角色</TableHead>
            <TableHead>状态</TableHead>
            <TableHead>加入时间</TableHead>
            {canManage ? <TableHead className="text-right">管理</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => (
            <TableRow key={member.id}>
              <TableCell>
                <p className="font-semibold text-slate-900">{member.fullName}</p>
                <p className="text-xs text-slate-400">{member.email}</p>
              </TableCell>
              <TableCell>{labels[member.role]}</TableCell>
              <TableCell>
                <Badge className={member.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}>
                  {member.isActive ? '正常' : '已停用'}
                </Badge>
              </TableCell>
              <TableCell>{new Date(member.createdAt).toLocaleDateString('zh-CN')}</TableCell>
              {canManage ? <TableCell><MemberActions member={member} currentUserId={currentUserId} /></TableCell> : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
