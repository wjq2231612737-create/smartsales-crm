'use client'

import { Check, ClipboardPenLine, Copy } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import type { FollowUpSuggestion } from '@/lib/validation/ai'

export function SuggestionResult({ result, onConfirmUse }: { result: FollowUpSuggestion; onConfirmUse: (result: FollowUpSuggestion) => void }) {
  const [copied, setCopied] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  async function copyResult() {
    const text = [
      `当前情况\n${result.currentSituation}`,
      `主要风险\n${result.mainRisks}`,
      `下一步动作\n${result.nextAction}`,
      `建议话术\n${result.suggestedScript}`,
    ].join('\n\n')
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1_500)
  }

  return (
    <div className="space-y-5 rounded-2xl border border-violet-100 bg-violet-50/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">AI 建议草稿</p>
        <Button type="button" variant="ghost" size="sm" onClick={copyResult}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? '已复制' : '复制'}
        </Button>
      </div>
      <SuggestionField title="当前情况" value={result.currentSituation} />
      <SuggestionField title="主要风险" value={result.mainRisks} />
      <SuggestionField title="下一步动作" value={result.nextAction} />
      <SuggestionField title="建议话术" value={result.suggestedScript} />
      <div className="flex flex-col gap-3 border-t border-violet-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-500">请核对客户事实、时间和承诺内容后再保存。</p>
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger asChild>
            <Button type="button" size="sm"><ClipboardPenLine className="size-4" />填入跟进记录</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>确认使用 AI 草稿</DialogTitle>
            <DialogDescription>系统会把当前建议填入跟进表单。保存前仍可逐项修改，确认内容准确后再提交。</DialogDescription>
            <div className="mt-6 flex justify-end gap-3">
              <DialogClose asChild><Button type="button" variant="outline">取消</Button></DialogClose>
              <Button type="button" onClick={() => { setConfirmOpen(false); onConfirmUse(result) }}>确认并打开表单</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

function SuggestionField({ title, value }: { title: string; value: string }) {
  return <section><h4 className="text-sm font-semibold text-slate-950">{title}</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{value}</p></section>
}
