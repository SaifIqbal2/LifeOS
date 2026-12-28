import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Eye, EyeOff } from 'lucide-react'

export function Login({ onDemo }: { onDemo: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const signIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!supabase) { setError('Supabase is not configured. Use Demo Mode or add .env values.'); return }
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) setError(authError.message)
  }
  return (
    <main className="grid min-h-screen place-items-center bg-[#09090b] px-4">
      <form onSubmit={signIn} className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        <div className="mb-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-violet-600 text-lg font-bold">L</div><h1 className="mt-4 text-xl font-semibold">LifeOS</h1><p className="mt-1 text-sm text-zinc-500">Sign in to your workspace</p></div>
        {error && <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>}
        <label className="mb-2 block text-xs text-zinc-400">Email</label>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mb-4 h-11 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm outline-none focus:border-violet-500"/>
        <label className="mb-2 block text-xs text-zinc-400">Password</label>
        <div className="relative"><input type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required className="mb-5 h-11 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 pr-10 text-sm outline-none focus:border-violet-500"/><button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-zinc-500">{show ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>
        <button className="h-11 w-full rounded-lg bg-violet-600 text-sm font-medium hover:bg-violet-500">Sign in</button>
        <button type="button" onClick={onDemo} className="mt-3 h-11 w-full rounded-lg border border-zinc-800 text-sm text-zinc-400 hover:bg-zinc-900">Explore demo mode</button>
      </form>
    </main>
  )
}
