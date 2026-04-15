import type { CustomerLevel, CustomerStatus } from '@/types/domain'

export const customerStatusLabels: Record<CustomerStatus, string> = {
  lead: '潜在客户',
  contacted: '已联系',
  qualified: '重点跟进',
  won: '已成交',
  lost: '已流失',
}

export const customerLevelLabels: Record<CustomerLevel, string> = {
  a: 'A级',
  b: 'B级',
  c: 'C级',
}

export const customerStatusStyles: Record<CustomerStatus, string> = {
  lead: 'bg-slate-100 text-slate-700',
  contacted: 'bg-blue-50 text-blue-700',
  qualified: 'bg-amber-50 text-amber-700',
  won: 'bg-emerald-50 text-emerald-700',
  lost: 'bg-red-50 text-red-700',
}

export const customerLevelStyles: Record<CustomerLevel, string> = {
  a: 'bg-violet-50 text-violet-700',
  b: 'bg-cyan-50 text-cyan-700',
  c: 'bg-slate-100 text-slate-600',
}
