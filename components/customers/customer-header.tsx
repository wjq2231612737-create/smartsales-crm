'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Building2, Pencil, Trash2 } from 'lucide-react'

import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import type { Customer } from '@/types/domain'

import { customerLevelLabels, customerLevelStyles, customerStatusLabels, customerStatusStyles } from './customer-labels'

export function CustomerHeader({ customer }: { customer: Customer }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function deleteCustomer() {
    setPending(true)
    setMessage(null)
    try {
      const response = await fetch(`/api/customers/${customer.id}`, { method: 'DELETE' })
      if (!response.ok) {
        setMessage('删除失败，请稍后重试')
        return
      }
      setOpen(false)
      router.push('/customers')
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      <Link href="/customers" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" />返回客户列表</Link>
      {message ? <Alert className="mb-4 border-red-200 bg-red-50 text-red-800">{message}</Alert> : null}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-3xl font-bold tracking-tight text-slate-950">{customer.name}</h1><Badge className={customerStatusStyles[customer.status]}>{customerStatusLabels[customer.status]}</Badge><Badge className={customerLevelStyles[customer.level]}>{customerLevelLabels[customer.level]}</Badge></div>
          <p className="mt-2 flex items-center gap-2 text-slate-500"><Building2 className="size-4" />{customer.company || '未填写公司'}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link href={`/customers/${customer.id}/edit`}><Pencil className="size-4" />编辑</Link></Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button variant="danger" aria-label="删除客户"><Trash2 className="size-4" />删除</Button></DialogTrigger>
            <DialogContent>
              <DialogTitle>确认删除客户</DialogTitle>
              <DialogDescription>删除后，客户将从工作台和统计数据中隐藏。此操作会保留审计记录。</DialogDescription>
              <div className="mt-6 flex justify-end gap-3"><DialogClose asChild><Button variant="outline" disabled={pending}>取消</Button></DialogClose><Button variant="danger" onClick={deleteCustomer} disabled={pending}>{pending ? '正在删除…' : '确认删除'}</Button></div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}
