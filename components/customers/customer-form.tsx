'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { cloneElement, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { customerCreateSchema, type CustomerCreateInput } from '@/lib/validation/customers'

type OwnerOption = { id: string; fullName: string }

type CustomerFormProps = {
  mode: 'create' | 'edit'
  customerId?: string
  initialValues?: Partial<CustomerCreateInput>
  owners?: OwnerOption[]
}

type ApiError = { error?: { code?: string; message?: string; fields?: Record<string, string> } }
type CustomerFormValues = z.input<typeof customerCreateSchema>

const fieldClass = 'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100'

function toLocalDateTime(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export function CustomerForm({ mode, customerId, initialValues = {}, owners = [] }: CustomerFormProps) {
  const router = useRouter()
  const [formMessage, setFormMessage] = useState<string | null>(null)
  const [duplicateValues, setDuplicateValues] = useState<CustomerCreateInput | null>(null)
  const [confirmPending, setConfirmPending] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues, unknown, CustomerCreateInput>({
    resolver: zodResolver(customerCreateSchema),
    defaultValues: {
      name: initialValues.name ?? '',
      company: initialValues.company ?? '',
      email: initialValues.email ?? '',
      phone: initialValues.phone ?? '',
      source: initialValues.source ?? '',
      level: initialValues.level ?? 'c',
      status: initialValues.status ?? 'lead',
      address: initialValues.address ?? '',
      notes: initialValues.notes ?? '',
      next_follow_up_at: toLocalDateTime(initialValues.next_follow_up_at),
      owner_id: initialValues.owner_id,
    },
  })

  async function submit(values: CustomerCreateInput, allowDuplicate = false) {
    setFormMessage(null)
    const payload = {
      ...values,
      next_follow_up_at: values.next_follow_up_at
        ? new Date(values.next_follow_up_at).toISOString()
        : null,
    }
    const endpoint = mode === 'create'
      ? `/api/customers${allowDuplicate ? '?allow_duplicate_email=true' : ''}`
      : `/api/customers/${customerId}`
    const response = await fetch(endpoint, {
      method: mode === 'create' ? 'POST' : 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const result = (await response.json()) as ApiError & { data?: { id: string } }

    if (!response.ok) {
      if (response.status === 409 && mode === 'create' && !allowDuplicate) {
        setDuplicateValues(values)
        return
      }
      Object.entries(result.error?.fields ?? {}).forEach(([field, message]) => {
        if (field in values) setError(field as keyof CustomerFormValues, { message })
      })
      setFormMessage(result.error?.message ?? '保存失败，请稍后重试')
      return
    }

    setDuplicateValues(null)
    router.push(`/customers/${result.data?.id ?? customerId}`)
    router.refresh()
  }

  async function confirmDuplicate() {
    if (!duplicateValues) return
    setConfirmPending(true)
    try {
      await submit(duplicateValues, true)
    } finally {
      setConfirmPending(false)
    }
  }

  const pending = isSubmitting || confirmPending

  return (
    <>
      <form onSubmit={handleSubmit((values) => submit(values))} className="space-y-6">
        {formMessage ? <Alert className="border-red-200 bg-red-50 text-red-800">{formMessage}</Alert> : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="客户名称" error={errors.name?.message} required><Input {...register('name')} /></Field>
          <Field label="公司名称" error={errors.company?.message}><Input {...register('company')} /></Field>
          <Field label="邮箱" error={errors.email?.message}><Input type="email" {...register('email')} /></Field>
          <Field label="电话" error={errors.phone?.message}><Input {...register('phone')} /></Field>
          <Field label="客户来源" error={errors.source?.message}><Input {...register('source')} placeholder="例如：转介绍、官网" /></Field>
          <Field label="下次跟进时间" error={errors.next_follow_up_at?.message}><Input type="datetime-local" {...register('next_follow_up_at')} /></Field>
          <Field label="客户状态" error={errors.status?.message}><select className={fieldClass} {...register('status')}><option value="lead">潜在客户</option><option value="contacted">已联系</option><option value="qualified">重点跟进</option><option value="won">已成交</option><option value="lost">已流失</option></select></Field>
          <Field label="客户等级" error={errors.level?.message}><select className={fieldClass} {...register('level')}><option value="a">A级</option><option value="b">B级</option><option value="c">C级</option></select></Field>
          {owners.length > 0 ? <Field label="负责人" error={errors.owner_id?.message}><select className={fieldClass} {...register('owner_id')}>{owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.fullName}</option>)}</select></Field> : null}
        </div>
        <Field label="地址" error={errors.address?.message}><Input {...register('address')} /></Field>
        <Field label="备注" error={errors.notes?.message}><textarea className={`${fieldClass} min-h-28 py-3`} {...register('notes')} /></Field>
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Button asChild variant="outline"><Link href={customerId ? `/customers/${customerId}` : '/customers'}>取消</Link></Button>
          <Button type="submit" disabled={pending}>{pending ? '正在保存…' : mode === 'create' ? '创建客户' : '保存修改'}</Button>
        </div>
      </form>

      <Dialog open={Boolean(duplicateValues)} onOpenChange={(open) => { if (!open && !confirmPending) setDuplicateValues(null) }}>
        <DialogContent>
          <DialogTitle>确认重复邮箱</DialogTitle>
          <DialogDescription>该邮箱已关联其他客户。请先确认这并非重复客户，再继续创建。</DialogDescription>
          <div className="mt-6 flex justify-end gap-3">
            <DialogClose asChild><Button variant="outline" disabled={confirmPending}>返回检查</Button></DialogClose>
            <Button onClick={confirmDuplicate} disabled={confirmPending}>{confirmPending ? '正在创建…' : '确认并创建'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Field({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: React.ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }> }) {
  const id = `field-${label}`
  const errorId = `${id}-error`
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}{required ? <span aria-hidden="true" className="ml-1 text-red-500">*</span> : null}</label>
      {cloneElement(children, { id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': error ? errorId : undefined })}
      {error ? <p id={errorId} className="text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  )
}
