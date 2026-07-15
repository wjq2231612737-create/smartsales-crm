'use client'

import { Bot, FileText, Sparkles } from 'lucide-react'
import { useState } from 'react'

import { SuggestionResult } from '@/components/ai/suggestion-result'
import { SummaryResult } from '@/components/ai/summary-result'
import { FollowUpForm, type FollowUpDraft } from '@/components/follow-ups/follow-up-form'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  customerSummarySchema,
  followUpSuggestionSchema,
  type CustomerSummary,
  type FollowUpSuggestion,
} from '@/lib/validation/ai'

type AiEnvelope = { data?: unknown; error?: { code?: string; message?: string } }

export function CustomerAssistant({ customerId, enabled }: { customerId: string; enabled: boolean }) {
  const [summary, setSummary] = useState<CustomerSummary | null>(null)
  const [suggestion, setSuggestion] = useState<FollowUpSuggestion | null>(null)
  const [pending, setPending] = useState<'summary' | 'suggestion' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [draft, setDraft] = useState<{ key: number; value: FollowUpDraft } | null>(null)

  async function generate(kind: 'summary' | 'suggestion') {
    setPending(kind)
    setMessage(null)
    try {
      const endpoint = kind === 'summary' ? 'customer_summary' : 'follow_up_suggestion'
      const response = await fetch(`/api/ai/${endpoint}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ customer_id: customerId }),
      })
      const result = await response.json() as AiEnvelope
      if (!response.ok || !result.data) {
        setMessage(result.error?.message ?? 'AI 内容生成失败，请稍后重试')
        return
      }
      const parsed = kind === 'summary'
        ? customerSummarySchema.safeParse(result.data)
        : followUpSuggestionSchema.safeParse(result.data)
      if (!parsed.success) {
        setMessage('AI 返回内容格式异常，请稍后重试')
        return
      }
      if (kind === 'summary') setSummary(parsed.data as CustomerSummary)
      else setSuggestion(parsed.data as FollowUpSuggestion)
    } catch {
      setMessage('网络连接异常，请检查后重试')
    } finally {
      setPending(null)
    }
  }

  function useSuggestion(result: FollowUpSuggestion) {
    setDraft({
      key: Date.now(),
      value: {
        content: `当前情况：${result.currentSituation}\n\n建议话术：${result.suggestedScript}`,
        result: null,
        nextAction: result.nextAction,
      },
    })
  }

  if (!enabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Bot className="size-5 text-blue-600" />AI 销售助理</CardTitle>
          <CardDescription>基于已授权的客户业务记录生成销售草稿。</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="border-slate-200 bg-slate-50 text-slate-700">AI 功能尚未配置。管理员设置服务密钥后，生成入口会自动启用。</Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      {message ? <Alert className="border-red-200 bg-red-50 text-red-800">{message}</Alert> : null}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="size-5 text-blue-600" />客户销售摘要</CardTitle><CardDescription>提炼最近跟进、开放商机、待办任务和关键风险。</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <Button type="button" onClick={() => generate('summary')} disabled={pending !== null}><Sparkles className="size-4" />{pending === 'summary' ? '正在生成摘要…' : summary ? '重新生成摘要' : '生成客户摘要'}</Button>
            {summary ? <SummaryResult result={summary} /> : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Bot className="size-5 text-violet-600" />下一步跟进建议</CardTitle><CardDescription>生成行动建议和可修改的沟通话术草稿。</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <Button type="button" onClick={() => generate('suggestion')} disabled={pending !== null}><Sparkles className="size-4" />{pending === 'suggestion' ? '正在生成建议…' : suggestion ? '重新生成建议' : '生成跟进建议'}</Button>
            {suggestion ? <SuggestionResult result={suggestion} onConfirmUse={useSuggestion} /> : null}
          </CardContent>
        </Card>
      </div>
      {draft ? <FollowUpForm key={draft.key} customerId={customerId} prefill={draft.value} openInitially triggerLabel="打开 AI 跟进草稿" /> : null}
    </div>
  )
}
