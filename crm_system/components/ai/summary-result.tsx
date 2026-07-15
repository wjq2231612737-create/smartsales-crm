'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import type { CustomerSummary } from '@/lib/validation/ai'

export function SummaryResult({ result }: { result: CustomerSummary }) {
  const [copied, setCopied] = useState(false)

  async function copyResult() {
    const text = [
      `客户概况\n${result.overview}`,
      `积极信号\n${result.highlights.map((item) => `• ${item}`).join('\n') || '暂无'}`,
      `风险关注\n${result.risks.map((item) => `• ${item}`).join('\n') || '暂无'}`,
    ].join('\n\n')
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1_500)
  }

  return (
    <div className="space-y-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">AI 建议草稿</p>
        <Button type="button" variant="ghost" size="sm" onClick={copyResult}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? '已复制' : '复制'}
        </Button>
      </div>
      <section>
        <h4 className="text-sm font-semibold text-slate-950">客户概况</h4>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{result.overview}</p>
      </section>
      <ResultList title="积极信号" items={result.highlights} tone="positive" />
      <ResultList title="风险关注" items={result.risks} tone="risk" />
      <p className="text-xs leading-5 text-slate-500">内容由 AI 生成，请结合真实沟通记录核对后使用。</p>
    </div>
  )
}

function ResultList({ title, items, tone }: { title: string; items: string[]; tone: 'positive' | 'risk' }) {
  return (
    <section>
      <h4 className="text-sm font-semibold text-slate-950">{title}</h4>
      {items.length > 0 ? (
        <ul className="mt-2 space-y-2">
          {items.map((item, index) => (
            <li
              key={`${index}-${item}`}
              className={tone === 'positive' ? 'rounded-xl bg-emerald-50 px-3 py-2 text-sm leading-6 text-emerald-800' : 'rounded-xl bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-900'}
            >
              {item}
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-slate-500">暂无可提取内容</p>}
    </section>
  )
}
