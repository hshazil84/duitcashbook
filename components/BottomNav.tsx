'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Message01Icon,
  DashboardSquare01Icon,
  Analytics01Icon,
  Invoice01Icon,
} from '@hugeicons/core-free-icons'

const items = [
  { href: '/', label: 'Chat', icon: Message01Icon },
  { href: '/centres', label: 'Centres', icon: DashboardSquare01Icon },
  { href: '/reports', label: 'Reports', icon: Analytics01Icon },
  { href: '/ledger', label: 'Ledger', icon: Invoice01Icon },
]

export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Main"
      className="flex border-t border-line bg-white px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1"
    >
      {items.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={
              'flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ' +
              (active
                ? 'rounded-b-[10px] font-semibold text-navy shadow-[inset_0_3px_0_#7F5BBD]'
                : 'font-medium text-muted')
            }
          >
            <HugeiconsIcon icon={item.icon} size={24} />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
