'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Attachment01Icon,
  Sent02Icon,
  Pdf01Icon,
  Image01Icon,
  Tick02Icon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons'
import { setExpenseCentre } from '@/app/actions'
import { centrePillStyle, initialOf } from '@/lib/centres'
import { formatAmount, formatDay } from '@/lib/format'
import { shrinkImage } from '@/lib/image'
import type { Centre, ChatMessage } from '@/lib/types'

export function ChatClient({
  initialMessages,
  centres,
}: {
  initialMessages: ChatMessage[]
  centres: Centre[]
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const endRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, busy])

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0]
    if (!picked) return
    setError(null)
    const ready = await shrinkImage(picked)
    if (ready.size > 4 * 1024 * 1024) {
      setError('That file is over 4 MB. Use a smaller PDF or a photo.')
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    setFile(ready)
  }

  function clearFile() {
    setFile(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const sentText = text.trim()
    const sentFile = file
    if (busy || (!sentText && !sentFile)) return

    setBusy(true)
    setError(null)
    const tempId = `tmp-${Date.now()}`
    setMessages((m) => [
      ...m,
      {
        id: tempId,
        role: 'user',
        content: sentText,
        created_at: new Date().toISOString(),
        receipt: sentFile ? { original_name: sentFile.name, mime_type: sentFile.type } : null,
        expense: null,
      },
    ])
    setText('')
    clearFile()

    const body = new FormData()
    body.set('message', sentText)
    if (sentFile) body.set('file', sentFile)

    try {
      const res = await fetch('/api/chat', { method: 'POST', body })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Something went wrong')
      setMessages((m) => [...m.filter((x) => x.id !== tempId), ...(json.messages as ChatMessage[])])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setMessages((m) => m.filter((x) => x.id !== tempId))
      setText(sentText)
      setFile(sentFile)
    } finally {
      setBusy(false)
    }
  }

  function pickCentre(expenseId: string, centreId: string) {
    setMessages((m) =>
      m.map((x) =>
        x.expense?.id === expenseId ? { ...x, expense: { ...x.expense, centre_id: centreId } } : x
      )
    )
    startTransition(async () => {
      const result = await setExpenseCentre(expenseId, centreId)
      if (!result.ok) setError(result.error ?? 'Could not save the change')
    })
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-3 pt-1">
        {messages.length === 0 && (
          <p className="m-auto max-w-[260px] text-center text-sm text-muted">
            Attach a receipt or bill and say what it is.
          </p>
        )}

        {messages.map((m) =>
          m.role === 'user' ? (
            <div
              key={m.id}
              className="flex max-w-[85%] flex-col gap-2 self-end rounded-[18px_18px_4px_18px] bg-navy p-2.5 text-white"
            >
              {m.receipt && (
                <div className="flex items-center gap-2.5 text-xs opacity-90">
                  <HugeiconsIcon
                    icon={m.receipt.mime_type === 'application/pdf' ? Pdf01Icon : Image01Icon}
                    size={28}
                  />
                  <span className="break-all">{m.receipt.original_name ?? 'Attachment'}</span>
                </div>
              )}
              {m.content && <p className="text-[15px] leading-snug">{m.content}</p>}
            </div>
          ) : (
            <div
              key={m.id}
              className="flex max-w-[92%] flex-col gap-2.5 self-start rounded-[18px_18px_18px_4px] border border-line bg-white p-3"
            >
              {m.content && <p className="text-[15px] leading-snug">{m.content}</p>}

              {m.expense && (
                <>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-[10px] bg-paper px-3 py-2.5 text-[13px]">
                    <dt className="text-muted">Vendor</dt>
                    <dd className="text-right font-medium">{m.expense.vendor}</dd>
                    <dt className="text-muted">Date</dt>
                    <dd className="text-right font-medium">{formatDay(m.expense.spent_on)}</dd>
                    <dt className="text-muted">Category</dt>
                    <dd className="text-right font-medium">{m.expense.category}</dd>
                    <dt className="text-muted">Total</dt>
                    <dd className="text-right font-semibold">
                      {formatAmount(m.expense.amount, m.expense.currency)}
                    </dd>
                  </dl>

                  <div className="flex flex-wrap gap-2">
                    {centres.map((c) => {
                      const selected = m.expense?.centre_id === c.id
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => pickCentre(m.expense!.id, c.id)}
                          style={{
                            ...centrePillStyle(c.color),
                            borderColor: selected ? c.color : 'transparent',
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 pl-2 pr-3.5 text-[13px] font-semibold"
                        >
                          <span
                            style={{ backgroundColor: c.color }}
                            className="flex h-[22px] w-[22px] items-center justify-center rounded-full text-[11px] text-white"
                          >
                            {initialOf(c.name)}
                          </span>
                          {c.name}
                        </button>
                      )
                    })}
                  </div>

                  {m.expense.centre_id ? (
                    <p className="flex items-center gap-1.5 text-[13px] font-semibold text-navy">
                      <HugeiconsIcon icon={Tick02Icon} size={18} />
                      Saved to {centres.find((c) => c.id === m.expense?.centre_id)?.name ?? 'a centre'}
                    </p>
                  ) : (
                    <p className="text-[13px] text-muted">Pick a centre to file it.</p>
                  )}
                </>
              )}
            </div>
          )
        )}

        {busy && (
          <div className="self-start rounded-[18px_18px_18px_4px] border border-line bg-white px-3 py-2.5 text-sm text-muted">
            Reading it…
          </div>
        )}
        {error && (
          <p role="alert" className="self-center text-center text-[13px] text-[#A4262C]">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="border-t border-line bg-white px-3 py-2.5">
        {file && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <HugeiconsIcon icon={file.type === 'application/pdf' ? Pdf01Icon : Image01Icon} size={20} />
              <span className="truncate">{file.name}</span>
            </span>
            <button
              type="button"
              onClick={clearFile}
              aria-label="Remove attachment"
              className="flex h-8 w-8 items-center justify-center rounded-full"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={18} />
            </button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={onPickFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Attach receipt or bill"
            className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-edge bg-paper"
          >
            <HugeiconsIcon icon={Attachment01Icon} size={20} />
          </button>
          <label htmlFor="msg" className="sr-only">
            Message
          </label>
          <input
            id="msg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Say what it is, e.g. Centre 2 fuel"
            autoComplete="off"
            className="h-11 min-w-0 flex-1 rounded-full border border-edge bg-paper px-4 text-sm outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={busy || (!text.trim() && !file)}
            aria-label="Send"
            className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-navy text-white disabled:opacity-40"
          >
            <HugeiconsIcon icon={Sent02Icon} size={20} />
          </button>
        </div>
      </form>
    </>
  )
}
