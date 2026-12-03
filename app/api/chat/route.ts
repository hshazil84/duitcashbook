import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { todayISO } from '@/lib/format'

export const runtime = 'nodejs'
export const maxDuration = 60

const MAX_BYTES = 4 * 1024 * 1024
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
}

const SYSTEM = `You are the ledger assistant in Duit Cash Book, a cash book used in the Maldives.
The user uploads receipts and bills and says what they are for.
Read the document, take the vendor, date, total and a short category from it, and file it under the cost centre the user names.
Amounts are MVR (rufiyaa) unless the document shows another currency.
Never invent a figure. If the total cannot be read, use reply_only and say what you could not read.
Keep replies short and plain.`

const tools: Anthropic.Tool[] = [
  {
    name: 'record_expense',
    description:
      'File an expense in the cash book. Use when the user shares a receipt, bill or invoice, or states an expense with an amount.',
    input_schema: {
      type: 'object',
      properties: {
        vendor: { type: 'string', description: 'Shop, supplier or biller name' },
        spent_on: {
          type: 'string',
          description: 'Date of the expense as YYYY-MM-DD. Use today if the document shows none.',
        },
        amount: { type: 'number', description: 'Total paid, as printed. Number only.' },
        currency: { type: 'string', description: 'ISO code. MVR unless the document says otherwise.' },
        category: {
          type: 'string',
          description:
            'Short category, for example Groceries, Utilities, Fuel, Repairs, Supplies, Rent, Transport, Software, Other',
        },
        centre_name: {
          type: ['string', 'null'],
          description:
            'Exact name of one of the listed cost centres, or null if the user did not make it clear',
        },
        note: { type: ['string', 'null'], description: 'What was bought, in a few words' },
        reply: {
          type: 'string',
          description:
            'One or two plain sentences confirming what was filed. If centre_name is null, ask which centre it belongs to.',
        },
      },
      required: ['vendor', 'spent_on', 'amount', 'currency', 'category', 'centre_name', 'note', 'reply'],
    },
  },
  {
    name: 'reply_only',
    description: 'Answer a question, or ask for what is missing, when there is nothing to file yet.',
    input_schema: {
      type: 'object',
      properties: { reply: { type: 'string' } },
      required: ['reply'],
    },
  },
]

type RecordInput = {
  vendor: string
  spent_on: string
  amount: number
  currency: string
  category: string
  centre_name: string | null
  note: string | null
  reply: string
}

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime())
}

export async function POST(request: Request) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const form = await request.formData()
  const message = String(form.get('message') ?? '').trim()
  const upload = form.get('file')
  const file = upload instanceof File && upload.size > 0 ? upload : null

  if (!message && !file) {
    return NextResponse.json({ error: 'Add a message or a file' }, { status: 400 })
  }
  if (file && !EXT[file.type]) {
    return NextResponse.json({ error: 'Use a photo (JPEG, PNG, WebP) or a PDF' }, { status: 400 })
  }
  if (file && file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'That file is over 4 MB' }, { status: 400 })
  }

  const { data: centreRows } = await supabase
    .from('cost_centres')
    .select('id, name')
    .eq('archived', false)
    .order('sort_order')
  const centres = centreRows ?? []

  const content: Anthropic.ContentBlockParam[] = []
  let receipt: { id: string; original_name: string | null; mime_type: string } | null = null

  if (file) {
    const buffer = Buffer.from(await file.arrayBuffer())
    const path = `${user.id}/${crypto.randomUUID()}.${EXT[file.type]}`

    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(path, buffer, { contentType: file.type })
    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 })

    const { data, error } = await supabase
      .from('receipts')
      .insert({ user_id: user.id, storage_path: path, mime_type: file.type, original_name: file.name })
      .select('id, original_name, mime_type')
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    receipt = data

    const base64 = buffer.toString('base64')
    if (file.type === 'application/pdf') {
      content.push({
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: base64 },
      })
    } else {
      content.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: file.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
          data: base64,
        },
      })
    }
  }

  content.push({
    type: 'text',
    text: `Today is ${todayISO()}.\nCost centres: ${
      centres.map((c) => c.name).join(', ') || 'none yet'
    }.\n\nUser: ${message || '(attachment only)'}`,
  })

  let toolUse: Anthropic.ToolUseBlock | undefined
  try {
    const anthropic = new Anthropic()
    const response = await anthropic.messages.create({
      model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5',
      max_tokens: 1024,
      system: SYSTEM,
      tools,
      tool_choice: { type: 'any' },
      messages: [{ role: 'user', content }],
    })
    toolUse = response.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'unknown error'
    return NextResponse.json({ error: `Could not read the document: ${detail}` }, { status: 502 })
  }
  if (!toolUse) {
    return NextResponse.json({ error: 'No answer came back. Try again.' }, { status: 502 })
  }

  let expense: {
    id: string
    vendor: string
    spent_on: string
    amount: number
    currency: string
    category: string
    note: string | null
    centre_id: string | null
  } | null = null
  let reply = ''

  if (toolUse.name === 'record_expense') {
    const input = toolUse.input as RecordInput
    reply = input.reply
    const amount = Number(input.amount)
    if (!Number.isFinite(amount) || amount < 0) {
      return NextResponse.json({ error: 'The total could not be read. Try a clearer photo.' }, { status: 422 })
    }
    const centre = input.centre_name
      ? centres.find((c) => c.name.toLowerCase() === input.centre_name!.toLowerCase())
      : undefined

    const { data, error } = await supabase
      .from('expenses')
      .insert({
        user_id: user.id,
        centre_id: centre?.id ?? null,
        receipt_id: receipt?.id ?? null,
        vendor: input.vendor.slice(0, 120),
        spent_on: validDate(input.spent_on) ? input.spent_on : todayISO(),
        amount,
        currency: (input.currency || 'MVR').toUpperCase().slice(0, 3),
        category: input.category.slice(0, 60) || 'Other',
        note: input.note,
      })
      .select('id, vendor, spent_on, amount, currency, category, note, centre_id')
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    expense = data
  } else {
    reply = String((toolUse.input as { reply?: string }).reply ?? '')
  }

  const { data: userRow, error: userErr } = await supabase
    .from('chat_messages')
    .insert({ user_id: user.id, role: 'user', content: message, receipt_id: receipt?.id ?? null })
    .select('id, created_at')
    .single()
  if (userErr) return NextResponse.json({ error: userErr.message }, { status: 500 })

  const { data: botRow, error: botErr } = await supabase
    .from('chat_messages')
    .insert({ user_id: user.id, role: 'assistant', content: reply, expense_id: expense?.id ?? null })
    .select('id, created_at')
    .single()
  if (botErr) return NextResponse.json({ error: botErr.message }, { status: 500 })

  return NextResponse.json({
    messages: [
      {
        id: userRow.id,
        role: 'user',
        content: message,
        created_at: userRow.created_at,
        receipt: receipt ? { original_name: receipt.original_name, mime_type: receipt.mime_type } : null,
        expense: null,
      },
      {
        id: botRow.id,
        role: 'assistant',
        content: reply,
        created_at: botRow.created_at,
        receipt: null,
        expense,
      },
    ],
  })
}
