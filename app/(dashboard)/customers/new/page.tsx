import { CustomerForm } from '@/components/customers/customer-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { requireSession } from '@/lib/auth/session'
import { listAssignableOwners } from '@/services/customers/owner-options'

export default async function NewCustomerPage() {
  const context = await requireSession()
  const owners = await listAssignableOwners(context)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div><p className="text-sm font-semibold text-blue-600">客户资产</p><h1 className="mt-1 text-3xl font-bold tracking-tight">新建客户</h1><p className="mt-2 text-slate-500">录入基础资料，后续可继续添加联系人、跟进与商机。</p></div>
      <Card><CardHeader><CardTitle>客户资料</CardTitle><CardDescription>客户名称为必填项，其他资料可以后续完善。</CardDescription></CardHeader><CardContent><CustomerForm mode="create" owners={context.role === 'sales' ? [] : owners} initialValues={{ owner_id: context.userId }} /></CardContent></Card>
    </div>
  )
}
