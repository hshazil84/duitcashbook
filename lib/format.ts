const TZ = 'Indian/Maldives'
const pad = (n: number) => String(n).padStart(2, '0')

export function maldivesNow(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: TZ }))
}

export function todayISO(): string {
  const d = maldivesNow()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function monthBounds() {
  const now = maldivesNow()
  const y = now.getFullYear()
  const m = now.getMonth()
  const next = new Date(y, m + 1, 1)
  return {
    start: `${y}-${pad(m + 1)}-01`,
    next: `${next.getFullYear()}-${pad(next.getMonth() + 1)}-01`,
    label: now.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    monthName: now.toLocaleDateString('en-GB', { month: 'long' }),
  }
}

export function formatNumber(n: number | string, digits = 2): string {
  return Number(n).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatAmount(n: number | string, currency = 'MVR'): string {
  return `${currency} ${formatNumber(n)}`
}

export function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
