import { notFound } from 'next/navigation'

import { CustomerForm } from '@/components/customers/customer-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { getCustomer } from '@/services/customers/customer-service'
import { listAssignableOwners } from '@/services/customers/owner-options'

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const context = await requireSession()
  const { id } = await params
  let customer
  try { customer = await getCustomer(context, id) } catch (error) { if (error instanceof AppError && error.code === 'NOT_FOUND') notFound(); throw error }
  const owners = await listAssignableOwners(context)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div><p className="text-sm font-semibold text-blue-600">{customer.name}</p><h1 className="mt-1 text-3xl font-bold tracking-tight">编辑客户</h1><p className="mt-2 text-slate-500">更新资料后将自动记录修改时间与审计日志。</p></div>
      <Card><CardHeader><CardTitle>客户资料</CardTitle><CardDescription>负责人转移仅对销售经理和管理员开放。</CardDescription></CardHeader><CardContent><CustomerForm mode="edit" customerId={customer.id} owners={context.role === 'sales' ? [] : owners} initialValues={{ name: customer.name, company: customer.company, email: customer.email, phone: customer.phone, source: customer.source, level: customer.level, status: customer.status, address: customer.address, notes: customer.notes, next_follow_up_at: customer.nextFollowUpAt, owner_id: customer.ownerId }} /></CardContent></Card>
    </div>
  )
}
