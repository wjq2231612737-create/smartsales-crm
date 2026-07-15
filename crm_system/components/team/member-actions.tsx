'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Profile } from '@/types/domain'
export function MemberActions({ member, currentUserId }: { member: Profile; currentUserId: string }) {
  const router = useRouter(); const [pending, setPending] = useState(false)
  async function patch(values: Record<string, unknown>) { const reason = window.prompt('请输入变更原因，便于审计追踪') ?? ''; if (!reason) return; setPending(true); try { const response = await fetch(`/api/team/${member.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...values, reason }) }); if (response.ok) router.refresh() } finally { setPending(false) } }
  const self = member.id === currentUserId
  return <div className="flex flex-wrap items-center justify-end gap-2"><select aria-label={`修改 ${member.fullName} 的角色`} value={member.role} disabled={pending || self} onChange={(event) => patch({ role: event.target.value })} className="h-8 rounded-lg border border-slate-200 px-2 text-xs"><option value="sales">销售人员</option><option value="manager">销售经理</option><option value="admin">管理员</option></select><Button size="sm" variant={member.isActive ? 'outline' : 'default'} disabled={pending || self} onClick={() => patch({ is_active: !member.isActive })}>{member.isActive ? '停用' : '启用'}</Button></div>
}
