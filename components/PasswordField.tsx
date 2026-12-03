'use client'

import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { LockPasswordIcon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'

export function PasswordField({
  autoComplete,
  minLength,
}: {
  autoComplete: string
  minLength?: number
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="flex h-[52px] items-center gap-2.5 rounded-2xl border border-edge bg-white pl-3.5 pr-1">
      <HugeiconsIcon icon={LockPasswordIcon} size={20} className="text-muted" />
      <input
        id="password"
        name="password"
        type={show ? 'text' : 'password'}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder="Password"
        className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="flex h-11 w-11 items-center justify-center rounded-xl"
      >
        <HugeiconsIcon icon={show ? ViewOffSlashIcon : ViewIcon} size={20} />
      </button>
    </div>
  )
}
