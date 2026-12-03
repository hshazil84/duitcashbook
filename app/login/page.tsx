import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { Mail01Icon } from '@hugeicons/core-free-icons'
import { PasswordField } from '@/components/PasswordField'
import { signIn, signUp } from './actions'

export default function LoginPage({
  searchParams,
}: {
  searchParams: { mode?: string; error?: string; notice?: string }
}) {
  const signup = searchParams.mode === 'signup'

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-7 px-6 pb-8 pt-[72px]">
      <div className="flex items-center gap-3.5">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-[28px] font-extrabold text-white shadow-[inset_-7px_0_0_#7F5BBD]"
        >
          D
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[26px] font-extrabold leading-[1.1] tracking-tight">Duit</span>
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-accent">Cash Book</span>
        </div>
      </div>

      <h1 className="text-[28px] font-extrabold tracking-tight">
        {signup ? 'Create an account' : 'Sign in'}
      </h1>

      {searchParams.error && (
        <p role="alert" className="text-sm text-[#A4262C]">
          {searchParams.error}
        </p>
      )}
      {searchParams.notice && <p className="text-sm text-navy">{searchParams.notice}</p>}

      <form action={signup ? signUp : signIn} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-[13px] font-semibold">
            Email
          </label>
          <div className="flex h-[52px] items-center gap-2.5 rounded-2xl border border-edge bg-white px-3.5">
            <HugeiconsIcon icon={Mail01Icon} size={20} className="text-muted" />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-[13px] font-semibold">
            Password
          </label>
          <PasswordField
            autoComplete={signup ? 'new-password' : 'current-password'}
            minLength={signup ? 8 : undefined}
          />
        </div>

        <button
          type="submit"
          className="mt-2 h-[52px] rounded-2xl bg-navy text-[15px] font-bold text-white"
        >
          {signup ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <p className="mt-auto flex justify-center gap-1.5 text-sm text-muted">
        {signup ? 'Already have an account?' : 'New here?'}
        <Link
          href={signup ? '/login' : '/login?mode=signup'}
          className="font-bold text-accent underline"
        >
          {signup ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
      <p className="-mt-3 text-center text-xs font-medium text-muted">Version 1.0</p>
    </main>
  )
}
