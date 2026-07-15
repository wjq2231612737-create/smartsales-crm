import type { Metadata } from 'next'
import Link from 'next/link'
import { BarChart3, CheckCircle2, ShieldCheck } from 'lucide-react'

import { LoginForm } from '@/components/auth/login-form'
import { Alert } from '@/components/ui/alert'

export const metadata: Metadata = { title: '登录' }

const demoAccounts = [
  { role: '管理员', email: 'admin@smartsales.demo', password: 'Admin123!' },
  { role: '销售经理', email: 'manager@smartsales.demo', password: 'Manager123!' },
  { role: '销售人员', email: 'sales@smartsales.demo', password: 'Sales123!' },
]

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>
}) {
  const params = await searchParams

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[var(--navy)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 size-96 rounded-full bg-blue-500/20 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/15 text-xl font-bold">智</span>
          <span><strong className="block text-lg">智销 CRM</strong><span className="text-sm text-slate-300">SmartSales</span></span>
        </Link>

        <div className="relative max-w-xl">
          <p className="text-sm font-semibold tracking-[0.2em] text-blue-300">销售协作工作台</p>
          <h1 className="mt-5 text-5xl font-bold leading-tight">每一次跟进，都推动成交更近一步</h1>
          <div className="mt-10 grid gap-4 text-slate-200 sm:grid-cols-2">
            <p className="flex items-center gap-3"><BarChart3 className="size-5 text-blue-300" />销售过程清晰可见</p>
            <p className="flex items-center gap-3"><ShieldCheck className="size-5 text-blue-300" />组织数据安全隔离</p>
          </div>
        </div>

        <p className="relative text-sm text-slate-400">SmartSales CRM MVP</p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-[var(--navy)] font-bold text-white">智</span>
            <strong>智销 CRM</strong>
          </Link>

          <p className="text-sm font-semibold text-blue-600">欢迎回来</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">登录销售工作台</h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">使用组织账户继续管理客户、商机与团队任务。</p>

          {params.reason === 'disabled' ? (
            <Alert className="mt-6 border-red-200 bg-red-50 text-red-800">账户已停用，请联系管理员。</Alert>
          ) : null}

          <div className="mt-8">
            <LoginForm nextPath={params.next} />
          </div>

          <details className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-sm">
            <summary className="cursor-pointer font-semibold text-slate-700">查看演示账户</summary>
            <div className="mt-4 space-y-3">
              {demoAccounts.map((account) => (
                <div key={account.email} className="rounded-xl bg-slate-50 p-3">
                  <p className="flex items-center gap-2 font-semibold text-slate-700"><CheckCircle2 className="size-4 text-emerald-500" />{account.role}</p>
                  <p className="mt-1 break-all text-xs text-slate-500">{account.email}　{account.password}</p>
                </div>
              ))}
            </div>
          </details>
        </div>
      </section>
    </main>
  )
}
