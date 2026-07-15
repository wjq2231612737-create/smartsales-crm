'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { followUpCreateSchema } from '@/lib/validation/follow-ups'
import type { FollowUp } from '@/types/domain'

const controlClass = 'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100'

function localDateTime(value?: string | null) {
  const date = value ? new Date(value) : new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export type FollowUpDraft = {
  content: string
  result?: string | null
  nextAction?: string | null
}

export function FollowUpForm({
  customerId,
  followUp,
  prefill,
  openInitially = false,
  triggerLabel,
}: {
  customerId: string
  followUp?: FollowUp
  prefill?: FollowUpDraft
  openInitially?: boolean
  triggerLabel?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(openInitially)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const raw = {
      follow_up_type: form.get('follow_up_type'),
      occurred_at: form.get('occurred_at') ? new Date(String(form.get('occurred_at'))).toISOString() : '',
      content: form.get('content'),
      result: form.get('result'),
      next_action: form.get('next_action'),
      next_follow_up_at: form.get('next_follow_up_at') ? new Date(String(form.get('next_follow_up_at'))).toISOString() : null,
      sync_customer_next_follow_up: form.get('sync_customer_next_follow_up') === 'on',
    }
    const parsed = followUpCreateSchema.safeParse(raw)
    if (!parsed.success) {
      setFields(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0] ?? '_form'), issue.message])))
      return
    }
    setPending(true); setMessage(null); setFields({})
    try {
      const response = await fetch(followUp ? `/api/follow_ups/${followUp.id}` : `/api/customers/${customerId}/follow_ups`, { method: followUp ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(parsed.data) })
      const result = await response.json() as { error?: { message?: string; fields?: Record<string, string> } }
      if (!response.ok) { setMessage(result.error?.message ?? '跟进记录保存失败'); setFields(result.error?.fields ?? {}); return }
      setOpen(false); router.refresh()
    } finally { setPending(false) }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size={followUp ? 'sm' : 'default'} variant={followUp ? 'ghost' : 'default'}>{followUp ? <Pencil className="size-4" /> : <Plus className="size-4" />}{triggerLabel ?? (followUp ? '编辑' : '记录跟进')}</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogTitle>{followUp ? '编辑跟进记录' : '记录客户跟进'}</DialogTitle><DialogDescription>记录沟通过程和下一步计划，形成可追溯的销售时间线。</DialogDescription>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {message ? <Alert className="border-red-200 bg-red-50 text-red-800">{message}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-2"><FollowField label="跟进方式" error={fields.follow_up_type}><select id="follow-follow_up_type" name="follow_up_type" defaultValue={followUp?.followUpType ?? 'phone'} className={controlClass}><option value="phone">电话</option><option value="email">邮件</option><option value="meeting">会议</option><option value="wechat">微信</option><option value="other">其他</option></select></FollowField><FollowField label="跟进时间" error={fields.occurred_at}><Input id="follow-occurred_at" name="occurred_at" type="datetime-local" defaultValue={localDateTime(followUp?.occurredAt)} required /></FollowField></div>
          <FollowArea label="跟进内容" name="content" defaultValue={followUp?.content ?? prefill?.content} error={fields.content} required />
          <FollowArea label="跟进结果" name="result" defaultValue={followUp?.result ?? prefill?.result} error={fields.result} />
          <FollowArea label="下一步计划" name="next_action" defaultValue={followUp?.nextAction ?? prefill?.nextAction} error={fields.next_action} />
          <FollowField label="下次跟进时间" error={fields.next_follow_up_at}><Input id="follow-next_follow_up_at" name="next_follow_up_at" type="datetime-local" defaultValue={followUp?.nextFollowUpAt ? localDateTime(followUp.nextFollowUpAt) : ''} /></FollowField>
          <label className="flex items-center gap-3 rounded-xl bg-blue-50 p-3 text-sm font-medium text-blue-800"><input type="checkbox" name="sync_customer_next_follow_up" defaultChecked className="size-4 rounded border-blue-300" />同步到客户的下次跟进时间</label>
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><DialogClose asChild><Button type="button" variant="outline">取消</Button></DialogClose><Button type="submit" disabled={pending}>{pending ? '正在保存…' : '保存跟进'}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function FollowField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) { const id = `follow-${label === '跟进方式' ? 'follow_up_type' : label === '跟进时间' ? 'occurred_at' : 'next_follow_up_at'}`; return <div className="space-y-2"><label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}</label>{children}{error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}</div> }
function FollowArea({ label, name, defaultValue, error, required }: { label: string; name: string; defaultValue?: string | null; error?: string; required?: boolean }) { const id = `follow-${name}`; return <div className="space-y-2"><label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}</label><textarea id={id} name={name} defaultValue={defaultValue ?? ''} required={required} className={`${controlClass} min-h-24 py-3`} />{error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}</div> }
