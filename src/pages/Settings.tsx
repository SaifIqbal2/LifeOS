import { useState } from 'react'
import { Save } from 'lucide-react'

export function Settings() {
  const [saved,setSaved]=useState(false)
  const [prompt,setPrompt]=useState('Use the owner pricing rules. Estimate realistic working hours, state only the final time and budget to clients, and never reveal internal notes.')
  const save=()=>{setSaved(true);setTimeout(()=>setSaved(false),2000)}
  return (
    <div className="max-w-4xl space-y-5"><header className="flex items-center justify-between"><div><h1 className="text-xl font-semibold">AI Brain & Settings</h1><p className="mt-1 text-sm text-zinc-500">Control estimation, negotiation, schedule, and integrations.</p></div><button onClick={save} className="flex h-9 items-center gap-2 rounded-lg bg-violet-600 px-3 text-xs"><Save size={14}/>{saved?'Saved':'Save changes'}</button></header>
      <section className="rounded-xl border border-zinc-800 p-4"><h2 className="text-sm font-medium">Estimator system prompt</h2><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} rows={7} className="mt-3 w-full resize-y rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm leading-6 outline-none focus:border-violet-500"/>
      </section>
      <section className="grid gap-4 md:grid-cols-2"><div className="rounded-xl border border-zinc-800 p-4"><h2 className="mb-4 text-sm font-medium">Negotiation guardrails</h2><label className="block text-xs text-zinc-500">Maximum discount (%)</label><input type="number" defaultValue={15} className="mt-2 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm"/><label className="mt-4 block text-xs text-zinc-500">Default extension (days)</label><input type="number" defaultValue={2} className="mt-2 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm"/></div>
      <div className="rounded-xl border border-zinc-800 p-4"><h2 className="mb-4 text-sm font-medium">Working hours</h2>{['Monday','Tuesday','Wednesday','Thursday','Friday'].map(day=><div key={day} className="mb-2 flex items-center gap-2 text-xs"><span className="w-20 text-zinc-500">{day}</span><input defaultValue="09:00" type="time" className="h-9 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2"/><input defaultValue="19:00" type="time" className="h-9 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2"/></div>)}</div></section>
      <section className="rounded-xl border border-zinc-800 p-4"><div className="flex items-center justify-between"><div><h2 className="text-sm font-medium">BudgetPro integration</h2><p className="mt-1 text-xs text-zinc-500">Sync tasks and status changes to the separate BudgetPro project.</p></div><input type="checkbox" className="accent-violet-600"/></div><label className="mt-4 block text-xs text-zinc-500">API endpoint</label><input placeholder="https://api.budgetpro.example/tasks" className="mt-2 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm"/><p className="mt-3 text-[10px] text-amber-400/80">Store the API key only as a Supabase Edge Function secret (BUDGETPRO_API_KEY).</p></section>
    </div>
  )
}
