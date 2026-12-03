'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function setExpenseCentre(
  expenseId: string,
  centreId: string | null
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient()
  const { error } = await supabase
    .from('expenses')
    .update({ centre_id: centreId })
    .eq('id', expenseId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/centres')
  revalidatePath('/ledger')
  revalidatePath('/reports')
  return { ok: true }
}
