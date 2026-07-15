'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Mail, Phone, Star, Trash2, UserRound } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import type { Contact } from '@/types/domain'

import { ContactForm } from './contact-form'

export function ContactList({ customerId, contacts }: { customerId: string; contacts: Contact[] }) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)

  async function remove(contact: Contact) {
    if (!window.confirm(`确认删除联系人“${contact.name}”吗？删除主联系人后不会自动指定新的主联系人。`)) return
    setDeleting(contact.id)
    try {
      const response = await fetch(`/api/contacts/${contact.id}`, { method: 'DELETE' })
      if (response.ok) router.refresh()
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><ContactForm customerId={customerId} /></div>
      {contacts.length === 0 ? <EmptyState icon={UserRound} title="暂无联系人" description="添加客户的关键联系人，便于销售团队快速找到沟通对象。" /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {contacts.map((contact) => <article key={contact.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h3 className="font-semibold text-slate-950">{contact.name}</h3>{contact.isPrimary ? <Badge className="bg-amber-50 text-amber-700"><Star className="mr-1 size-3" />主联系人</Badge> : null}</div><p className="mt-1 text-sm text-slate-500">{contact.title || '未填写职位'}</p></div><div className="flex"><ContactForm customerId={customerId} contact={contact} /><Button size="sm" variant="ghost" aria-label={`删除联系人 ${contact.name}`} disabled={deleting === contact.id} onClick={() => remove(contact)}><Trash2 className="size-4 text-red-500" /></Button></div></div><div className="mt-4 space-y-2 text-sm text-slate-600"><p className="flex items-center gap-2"><Phone className="size-4 text-slate-400" />{contact.phone || '未填写电话'}</p><p className="flex items-center gap-2"><Mail className="size-4 text-slate-400" />{contact.email || '未填写邮箱'}</p></div>{contact.notes ? <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">{contact.notes}</p> : null}</article>)}
        </div>
      )}
    </div>
  )
}
