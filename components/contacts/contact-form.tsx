'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { contactCreateSchema } from '@/lib/validation/contacts'
import type { Contact } from '@/types/domain'

export function ContactForm({ customerId, contact }: { customerId: string; contact?: Contact }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    setFields({})
    const form = new FormData(event.currentTarget)
    const parsed = contactCreateSchema.safeParse({
      name: form.get('name'),
      title: form.get('title'),
      email: form.get('email'),
      phone: form.get('phone'),
      notes: form.get('notes'),
      is_primary: form.get('is_primary') === 'on',
    })
    if (!parsed.success) {
      setFields(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0] ?? '_form'), issue.message])))
      return
    }

    setPending(true)
    try {
      const response = await fetch(contact ? `/api/contacts/${contact.id}` : `/api/customers/${customerId}/contacts`, {
        method: contact ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      const result = await response.json() as { error?: { message?: string; fields?: Record<string, string> } }
      if (!response.ok) {
        setMessage(result.error?.message ?? '联系人保存失败')
        setFields(result.error?.fields ?? {})
        return
      }
      setOpen(false)
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size={contact ? 'sm' : 'default'} variant={contact ? 'ghost' : 'default'}>{contact ? <Pencil className="size-4" /> : <Plus className="size-4" />}{contact ? '编辑' : '添加联系人'}</Button></DialogTrigger>
      <DialogContent>
        <DialogTitle>{contact ? '编辑联系人' : '添加联系人'}</DialogTitle>
        <DialogDescription>记录联系人身份与沟通方式，每位客户只能设置一位主联系人。</DialogDescription>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {message ? <Alert className="border-red-200 bg-red-50 text-red-800">{message}</Alert> : null}
          <ContactField label="姓名" name="name" defaultValue={contact?.name} error={fields.name} required />
          <div className="grid gap-4 sm:grid-cols-2"><ContactField label="职位" name="title" defaultValue={contact?.title} error={fields.title} /><ContactField label="电话" name="phone" defaultValue={contact?.phone} error={fields.phone} /></div>
          <ContactField label="邮箱" name="email" type="email" defaultValue={contact?.email} error={fields.email} />
          <ContactField label="备注" name="notes" defaultValue={contact?.notes} error={fields.notes} />
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm font-medium text-slate-700"><input type="checkbox" name="is_primary" defaultChecked={contact?.isPrimary} className="size-4 rounded border-slate-300" />设为主联系人</label>
          {fields.is_primary ? <p className="text-xs font-medium text-red-600">{fields.is_primary}</p> : null}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4"><DialogClose asChild><Button type="button" variant="outline">取消</Button></DialogClose><Button type="submit" disabled={pending}>{pending ? '正在保存…' : '保存联系人'}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ContactField({ label, name, type = 'text', defaultValue, error, required }: { label: string; name: string; type?: string; defaultValue?: string | null; error?: string; required?: boolean }) {
  const id = `contact-${name}`
  return <div className="space-y-2"><label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}{required ? <span className="text-red-500"> *</span> : null}</label><Input id={id} name={name} type={type} defaultValue={defaultValue ?? ''} aria-invalid={Boolean(error)} required={required} />{error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}</div>
}
