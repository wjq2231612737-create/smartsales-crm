import { Skeleton } from '@/components/ui/skeleton'

export default function CustomersLoading() {
  return (
    <div className="space-y-6">
      <div><Skeleton className="h-4 w-20" /><Skeleton className="mt-3 h-9 w-44" /><Skeleton className="mt-3 h-5 w-80 max-w-full" /></div>
      <Skeleton className="h-24 rounded-2xl" />
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">{Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-14" />)}</div>
    </div>
  )
}
