'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'

import { cn } from '@/lib/utils'

export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close

export function SheetContent({ className, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50" />
      <DialogPrimitive.Content
        className={cn('fixed inset-y-0 left-0 z-50 w-[min(86vw,320px)] bg-[var(--navy)] p-5 text-white shadow-2xl outline-none', className)}
        {...props}
      >
        <DialogPrimitive.Title className="sr-only">主导航</DialogPrimitive.Title>
        <DialogPrimitive.Description className="sr-only">智销 CRM 业务导航</DialogPrimitive.Description>
        {children}
        <DialogPrimitive.Close className="absolute right-3 top-3 grid size-9 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white" aria-label="关闭导航">
          <X className="size-5" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

