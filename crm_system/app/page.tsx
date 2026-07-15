import Link from 'next/link'

import { ArrowRight, BarChart3, ShieldCheck, Sparkles } from 'lucide-react'

const highlights = [
  { icon: BarChart3, text: '客户与商机进度一目了然' },
  { icon: ShieldCheck, text: '组织与角色权限安全隔离' },
  { icon: Sparkles, text: 'AI 摘要辅助高效跟进' },
]

export default function Home() {
  return (
    <main className="min-h-screen bg-[var(--page)] px-6 py-12 text-slate-950">
      <div className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        <section>
          <div className="mb-8 inline-flex items-center gap-3 rounded-2xl bg-[var(--navy)] px-4 py-3 text-white shadow-lg shadow-slate-900/10">
            <span className="grid size-9 place-items-center rounded-xl bg-white/15 text-lg font-bold">智</span>
            <span className="font-semibold tracking-wide">SmartSales</span>
          </div>
          <p className="mb-4 text-sm font-semibold tracking-[0.2em] text-blue-600">轻量销售工作台</p>
          <h1 className="max-w-2xl text-5xl font-bold tracking-tight sm:text-6xl">智销 CRM</h1>
          <p className="mt-5 max-w-xl text-xl leading-8 text-slate-600">让每一次跟进都清晰可见</p>
          <p className="mt-4 max-w-xl leading-7 text-slate-500">
            在一个简洁、安全的工作台中管理客户、联系人、销售商机、任务和团队进度。
          </p>
          <Link
            href="/login"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            进入演示系统
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>

        <section className="rounded-[2rem] border border-slate-200/80 bg-white p-5 shadow-2xl shadow-slate-900/8 sm:p-8">
          <div className="rounded-2xl bg-[var(--navy)] p-6 text-white">
            <p className="text-sm text-slate-300">今日销售概览</p>
            <p className="mt-2 text-3xl font-semibold">稳步推进每个机会</p>
          </div>
          <div className="mt-5 grid gap-3">
            {highlights.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-4 rounded-2xl border border-slate-100 p-4">
                <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-medium text-slate-700">{text}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

