import { ScrollText } from 'lucide-react'

import { EmptyState } from '@/components/ui/empty-state'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ActivityLog } from '@/types/domain'

const actionLabels: Record<string, string> = {
  insert: '创建',
  update: '更新',
  delete: '删除',
  stage_change: '阶段变更',
}

export function ActivityTable({ activities }: { activities: ActivityLog[] }) {
  if (activities.length === 0) {
    return <EmptyState icon={ScrollText} title="暂无活动日志" description="关键业务写入、阶段变化和账号管理操作会显示在这里。" />
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <Table className="min-w-[780px]">
        <TableHeader>
          <TableRow>
            <TableHead>时间</TableHead>
            <TableHead>操作人</TableHead>
            <TableHead>对象</TableHead>
            <TableHead>动作</TableHead>
            <TableHead>安全详情</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {activities.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="whitespace-nowrap">{new Date(item.createdAt).toLocaleString('zh-CN')}</TableCell>
              <TableCell className="font-mono text-xs">{item.actorId?.slice(0, 8) ?? '系统'}</TableCell>
              <TableCell>{item.entityType}<p className="font-mono text-xs text-slate-400">{item.entityId?.slice(0, 8)}</p></TableCell>
              <TableCell>{actionLabels[item.action] ?? item.action}</TableCell>
              <TableCell><code className="block max-w-sm truncate rounded bg-slate-50 px-2 py-1 text-xs text-slate-500">{JSON.stringify(item.metadata)}</code></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
