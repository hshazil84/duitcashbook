'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? '').trim()
}

export async function signIn(formData: FormData) {
  const supabase = createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: field(formData, 'email'),
    password: String(formData.get('password') ?? ''),
  })
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`)
  await supabase.rpc('ensure_default_centres')
  redirect('/')
}

export async function signUp(formData: FormData) {
  const supabase = createClient()
  const { data, error } = await supabase.auth.signUp({
    email: field(formData, 'email'),
    password: String(formData.get('password') ?? ''),
  })
  if (error) redirect(`/login?mode=signup&error=${encodeURIComponent(error.message)}`)
  if (!data.session) {
    redirect(`/login?notice=${encodeURIComponent('Check your email to confirm your account.')}`)
  }
  await supabase.rpc('ensure_default_centres')
  redirect('/')
}

export async function signOut() {
  const supabase = createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
