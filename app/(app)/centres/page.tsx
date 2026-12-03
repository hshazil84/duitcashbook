import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/PageHeader'
import { signOut } from '@/app/login/actions'
import { addCentre, updateCentre } from './actions'
import { centrePillStyle, initialOf } from '@/lib/centres'
import { formatNumber, monthBounds } from '@/lib/format'
import type { Centre } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function CentresPage() {
  const supabase = createClient()
  const { start, next, label } = monthBounds()

  const [{ data: centreRows }, { data: expenseRows }] = await Promise.all([
    supabase
      .from('cost_centres')
      .select('id, name, color, monthly_budget, sort_order, archived')
      .eq('archived', false)
      .order('sort_order'),
    supabase
      .from('expenses')
      .select('centre_id, amount, currency, category')
      .gte('spent_on', start)
      .lt('spent_on', next),
  ])

  const centres = (centreRows ?? []) as Centre[]
  const expenses = expenseRows ?? []
  const mvr = expenses.filter((e) => e.currency === 'MVR')
  const unfiled = expenses.filter((e) => e.centre_id === null).length

  const stats = centres.map((centre) => {
    const rows = mvr.filter((e) => e.centre_id === centre.id)
    const spent = rows.reduce((sum, e) => sum + Number(e.amount), 0)
    const byCategory = new Map<string, number>()
    rows.forEach((e) =>
      byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + Number(e.amount))
    )
    const top = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    return { centre, spent, count: rows.length, top }
  })
  const total = stats.reduce((sum, s) => sum + s.spent, 0)

  return (
    <>
      <PageHeader
        title="Cost centres"
        right={
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-[44px] rounded-full border border-edge bg-white px-4 text-[13px] font-medium"
            >
              Sign out
            </button>
          </form>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 pt-1">
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
          <p className="text-[13px] font-medium text-muted">Spent in {label}, all centres</p>
          <p className="text-[32px] font-extrabold tracking-tight">MVR {formatNumber(total)}</p>
          {total > 0 && (
            <div
              role="img"
              aria-label={`Split by centre: ${stats
                .filter((s) => s.spent > 0)
                .map((s) => `${s.centre.name} ${Math.round((s.spent / total) * 100)} percent`)
                .join(', ')}`}
              className="flex h-3 gap-[3px]"
            >
              {stats
                .filter((s) => s.spent > 0)
                .map((s) => (
                  <div
                    key={s.centre.id}
                    style={{ flex: s.spent, backgroundColor: s.centre.color }}
                    className="rounded-sm first:rounded-l-md last:rounded-r-md"
                  />
                ))}
            </div>
          )}
          <p className="flex justify-between text-xs text-muted">
            <span>{expenses.length} receipts filed</span>
            {unfiled > 0 && <span>{unfiled} waiting for a centre</span>}
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3">
          {stats.map(({ centre, spent, count, top }) => {
            const pct = centre.monthly_budget
              ? Math.min(100, Math.round((spent / Number(centre.monthly_budget)) * 100))
              : null
            return (
              <article
                key={centre.id}
                className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-3.5"
              >
                <span
                  style={centrePillStyle(centre.color)}
                  className="inline-flex items-center gap-1.5 self-start rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold"
                >
                  <span
                    style={{ backgroundColor: centre.color }}
                    className="flex h-[18px] w-[18px] items-center justify-center rounded-full text-[10px] text-white"
                  >
                    {initialOf(centre.name)}
                  </span>
                  {centre.name}
                </span>
                <p className="text-[19px] font-extrabold">MVR {formatNumber(spent, 0)}</p>
                {pct !== null && (
                  <div className="flex h-2 rounded-r-[4px] bg-[#EBEBEB]">
                    <div
                      style={{ width: `${pct}%`, backgroundColor: centre.color }}
                      className="rounded-r-[4px]"
                    />
                  </div>
                )}
                <p className="text-xs leading-snug text-muted">
                  {pct !== null
                    ? `${pct}% of MVR ${formatNumber(Number(centre.monthly_budget), 0)}`
                    : 'No budget set'}
                  <br />
                  {count} receipts{top ? ` · ${top}` : ''}
                </p>

                <details className="text-xs">
                  <summary className="flex min-h-[32px] cursor-pointer items-center font-semibold text-navy">
                    Edit
                  </summary>
                  <form action={updateCentre} className="mt-1 flex flex-col gap-2">
                    <input type="hidden" name="id" value={centre.id} />
                    <label className="flex flex-col gap-1">
                      Name
                      <input
                        name="name"
                        defaultValue={centre.name}
                        required
                        maxLength={40}
                        className="h-10 rounded-lg border border-edge px-2 text-[13px]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      Monthly budget (MVR)
                      <input
                        name="budget"
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        defaultValue={centre.monthly_budget ?? ''}
                        className="h-10 rounded-lg border border-edge px-2 text-[13px]"
                      />
                    </label>
                    <button
                      type="submit"
                      className="h-10 rounded-lg bg-navy text-[13px] font-semibold text-white"
                    >
                      Save
                    </button>
                  </form>
                </details>
              </article>
            )
          })}
        </section>

        <details className="rounded-2xl border-[1.5px] border-dashed border-[#8A8A8A] p-3">
          <summary className="flex min-h-[32px] cursor-pointer items-center justify-center text-sm font-semibold">
            Add a cost centre
          </summary>
          <form action={addCentre} className="mt-3 flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-xs">
              Name
              <input
                name="name"
                required
                maxLength={40}
                className="h-11 rounded-lg border border-edge bg-white px-3 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              Monthly budget (MVR), optional
              <input
                name="budget"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className="h-11 rounded-lg border border-edge bg-white px-3 text-sm"
              />
            </label>
            <button
              type="submit"
              className="h-11 rounded-lg bg-navy text-sm font-semibold text-white"
            >
              Add centre
            </button>
          </form>
        </details>
      </div>
    </>
  )
}
