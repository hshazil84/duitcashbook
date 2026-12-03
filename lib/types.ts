export type Centre = {
  id: string
  name: string
  color: string
  monthly_budget: number | null
  sort_order: number
  archived: boolean
}

export type Expense = {
  id: string
  vendor: string
  spent_on: string
  amount: number
  currency: string
  category: string
  note: string | null
  centre_id: string | null
}

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
  receipt: { original_name: string | null; mime_type: string } | null
  expense: Expense | null
}
