'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { nextCentreColor } from '@/lib/centres'

function budgetFrom(formData: FormData): number | null {
  const raw = String(formData.get('budget') ?? '').trim()
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export async function addCentre(formData: FormData): Promise<void> {
  const name = String(formData.get('name') ?? '').trim().slice(0, 40)
  if (!name) return

  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { count } = await supabase
    .from('cost_centres')
    .select('id', { count: 'exact', head: true })
  const existing = count ?? 0

  await supabase.from('cost_centres').insert({
    user_id: user.id,
    name,
    color: nextCentreColor(existing),
    monthly_budget: budgetFrom(formData),
    sort_order: existing + 1,
  })
  revalidatePath('/centres')
  revalidatePath('/')
  revalidatePath('/ledger')
}

export async function updateCentre(formData: FormData): Promise<void> {
  const id = String(formData.get('id') ?? '')
  const name = String(formData.get('name') ?? '').trim().slice(0, 40)
  if (!id || !name) return

  const supabase = createClient()
  await supabase
    .from('cost_centres')
    .update({ name, monthly_budget: budgetFrom(formData) })
    .eq('id', id)
  revalidatePath('/centres')
  revalidatePath('/')
  revalidatePath('/ledger')
}
