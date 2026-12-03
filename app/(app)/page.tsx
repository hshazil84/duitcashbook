import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/PageHeader'
import { ChatClient } from '@/components/ChatClient'
import type { Centre, ChatMessage } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function ChatPage() {
  const supabase = createClient()
  const [{ data: centres }, { data: rows }] = await Promise.all([
    supabase
      .from('cost_centres')
      .select('id, name, color, monthly_budget, sort_order, archived')
      .eq('archived', false)
      .order('sort_order'),
    supabase
      .from('chat_messages')
      .select(
        'id, role, content, created_at, receipt:receipts(original_name, mime_type), expense:expenses(id, vendor, spent_on, amount, currency, category, note, centre_id)'
      )
      .order('created_at', { ascending: false })
      .limit(40),
  ])

  const messages = ((rows ?? []) as unknown as ChatMessage[]).reverse()

  return (
    <>
      <PageHeader title="Ledger chat" />
      <ChatClient initialMessages={messages} centres={(centres ?? []) as Centre[]} />
    </>
  )
}
