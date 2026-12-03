import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/PageHeader'
import { CentrePill, NoCentrePill } from '@/components/CentrePill'
import { formatDay, formatNumber, monthBounds } from '@/lib/format'
import type { Centre, Expense } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: { centre?: string }
}) {
  const supabase = createClient()
  const { start, next, monthName } = monthBounds()
  const filter = searchParams.centre ?? 'all'

  let query = supabase
    .from('expenses')
    .select('id, vendor, spent_on, amount, currency, category, note, centre_id')
    .gte('spent_on', start)
    .lt('spent_on', next)
    .order('spent_on', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(200)
  if (filter === 'none') query = query.is('centre_id', null)
  else if (filter !== 'all') query = query.eq('centre_id', filter)

  const [{ data: centreRows }, { data: expenseRows }] = await Promise.all([
    supabase
      .from('cost_centres')
      .select('id, name, color, monthly_budget, sort_order, archived')
      .eq('archived', false)
      .order('sort_order'),
    query,
  ])

  const centres = (centreRows ?? []) as Centre[]
  const expenses = (expenseRows ?? []) as Expense[]
  const byId = new Map(centres.map((c) => [c.id, c]))
  const total = expenses
    .filter((e) => e.currency === 'MVR')
    .reduce((sum, e) => sum + Number(e.amount), 0)

  const chips = [
    { key: 'all', label: 'All' },
    ...centres.map((c) => ({ key: c.id, label: c.name })),
    { key: 'none', label: 'Needs a centre' },
  ]

  return (
    <>
      <PageHeader title="Ledger" />

      <div className="flex gap-2 overflow-x-auto px-4 pb-2 pt-1">
        {chips.map((chip) => {
          const active = filter === chip.key
          return (
            <Link
              key={chip.key}
              href={chip.key === 'all' ? '/ledger' : `/ledger?centre=${chip.key}`}
              aria-current={active ? 'true' : undefined}
              className={
                'flex min-h-[44px] flex-none items-center rounded-full border-2 px-4 text-[13px] font-semibold ' +
                (active
                  ? 'border-ink bg-ink text-white'
                  : 'border-edge bg-white text-ink')
              }
            >
              {chip.label}
            </Link>
          )
        })}
      </div>

      <div className="flex justify-between px-5 pb-2 pt-1 text-xs font-medium text-muted">
        <span>
          {expenses.length} entries · {monthName}
        </span>
        <span>MVR {formatNumber(total)}</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-4">
        {expenses.length === 0 && (
          <p className="m-auto text-sm text-muted">Nothing filed here this month.</p>
        )}
        {expenses.map((e) => {
          const centre = e.centre_id ? byId.get(e.centre_id) : undefined
          return (
            <div
              key={e.id}
              className="flex items-center justify-between gap-3 rounded-[14px] border border-line bg-white px-3.5 py-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold">{e.vendor}</span>
                <span className="text-xs text-muted">
                  {formatDay(e.spent_on)} · {e.category}
                </span>
              </div>
              <div className="flex flex-none flex-col items-end gap-1.5">
                <span className="text-sm font-semibold">
                  {e.currency !== 'MVR' && `${e.currency} `}
                  {formatNumber(e.amount)}
                </span>
                {centre ? (
                  <CentrePill name={centre.name} color={centre.color} />
                ) : (
                  <NoCentrePill />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
