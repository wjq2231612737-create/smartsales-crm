'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { CalendarClock, Mail, MessageCircleMore, Phone, Trash2, UsersRound } from 'lucide-react'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import type { AppRole, FollowUp, FollowUpType } from '@/types/domain'

import { FollowUpForm } from './follow-up-form'

const typeLabels: Record<FollowUpType, string> = { phone: '电话', email: '邮件', meeting: '会议', wechat: '微信', other: '其他' }
const typeIcons = { phone: Phone, email: Mail, meeting: UsersRound, wechat: MessageCircleMore, other: MessageCircleMore }

export function FollowUpTimeline({ customerId, followUps, currentUserId, role }: { customerId: string; followUps: FollowUp[]; currentUserId: string; role: AppRole }) {
  const router = useRouter(); const [deleting, setDeleting] = useState<string | null>(null)
  async function remove(item: FollowUp) { if (!window.confirm('确认删除这条跟进记录吗？')) return; setDeleting(item.id); try { const response = await fetch(`/api/follow_ups/${item.id}`, { method: 'DELETE' }); if (response.ok) router.refresh() } finally { setDeleting(null) } }
  return <div className="space-y-5"><div className="flex justify-end"><FollowUpForm customerId={customerId} /></div>{followUps.length === 0 ? <EmptyState icon={MessageCircleMore} title="暂无跟进记录" description="记录第一次客户沟通，时间线会集中展示内容、结果和下一步计划。" /> : <div className="relative space-y-4 before:absolute before:bottom-5 before:left-5 before:top-5 before:w-px before:bg-slate-200">{followUps.map((item) => { const Icon = typeIcons[item.followUpType]; const editable = role !== 'sales' || item.createdBy === currentUserId; return <article key={item.id} className="relative ml-12 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="absolute -left-12 top-4 grid size-10 place-items-center rounded-full border-4 border-[var(--page)] bg-blue-600 text-white"><Icon className="size-4" /></span><div className="flex flex-col justify-between gap-3 sm:flex-row"><div><div className="flex flex-wrap items-center gap-2"><Badge>{typeLabels[item.followUpType]}</Badge><span className="text-xs text-slate-400">{format(new Date(item.occurredAt), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}</span></div><p className="mt-2 text-xs font-medium text-slate-500">记录人：{item.author?.fullName || '当前用户'}</p></div>{editable ? <div className="flex"><FollowUpForm customerId={customerId} followUp={item} /><Button size="sm" variant="ghost" aria-label="删除跟进记录" disabled={deleting === item.id} onClick={() => remove(item)}><Trash2 className="size-4 text-red-500" /></Button></div> : null}</div><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-800">{item.content}</p>{item.result ? <div className="mt-4 rounded-xl bg-emerald-50 p-3"><p className="text-xs font-semibold text-emerald-700">跟进结果</p><p className="mt-1 text-sm text-emerald-900">{item.result}</p></div> : null}{item.nextAction ? <div className="mt-3 rounded-xl bg-blue-50 p-3"><p className="text-xs font-semibold text-blue-700">下一步计划</p><p className="mt-1 text-sm text-blue-900">{item.nextAction}</p></div> : null}{item.nextFollowUpAt ? <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-amber-700"><CalendarClock className="size-4" />下次跟进：{format(new Date(item.nextFollowUpAt), 'MM月dd日 HH:mm', { locale: zhCN })}</p> : null}</article>})}</div>}</div>
}
