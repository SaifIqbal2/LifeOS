import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { supabase } from '../lib/supabase'

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const defaultPrompt = 'Use the owner pricing rules. Estimate realistic working hours, state only the final time and budget to clients, and never reveal internal notes.'
const defaultWorkingHours = Object.fromEntries(weekdays.map(day => [day, { start: '09:00', end: '19:00' }]))

type WorkingHours = Record<string, { start: string; end: string }>

function readWorkingHours(value: unknown): WorkingHours {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return defaultWorkingHours
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  if (Object.keys(value).length === 0) return defaultWorkingHours
  return Object.fromEntries(weekdays.map(day => {
    const hours = (value as Record<string, unknown>)[day]
    if (!hours || typeof hours !== 'object' || Array.isArray(hours)) return [day, { start: '', end: '' }]
    const dayHours = hours as Record<string, unknown>
    return [day, {
      start: typeof dayHours.start === 'string' ? dayHours.start : '',
      end: typeof dayHours.end === 'string' ? dayHours.end : '',
    }]
  }))
}

function readNumericSetting(value: unknown, fallback: string): string {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return fallback
  return String(value)
}

export function Settings() {
  const [profileId, setProfileId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [prompt, setPrompt] = useState(defaultPrompt)
  const [maxDiscount, setMaxDiscount] = useState('15')
  const [extensionDays, setExtensionDays] = useState('2')
  const [workingHours, setWorkingHours] = useState<WorkingHours>(defaultWorkingHours)

  useEffect(() => {
    let active = true
    const loadProfile = async () => {
      if (!supabase) {
        setNotice({ type: 'error', text: 'Supabase is not configured.' })
        setLoading(false)
        return
      }
      try {
        const { data, error } = await supabase.from('profiles').select('*').limit(1).maybeSingle()
        if (error) throw error
        if (!active) return
        if (!data) {
          setProfileId(null)
          return
        }

        const profile = data as {
          id: string
          reply_style_prompt: string | null
          estimator_system_prompt?: string | null
          max_discount_percent: number | null
          default_extension_days: number | null
          working_hours_json: unknown
        }
        setProfileId(profile.id)
        setPrompt(profile.reply_style_prompt?.trim() ? profile.reply_style_prompt : defaultPrompt)
        setMaxDiscount(readNumericSetting(profile.max_discount_percent, '15'))
        setExtensionDays(readNumericSetting(profile.default_extension_days, '2'))
        setWorkingHours(readWorkingHours(profile.working_hours_json))
      } catch (error) {
        if (active) setNotice({ type: 'error', text: error instanceof Error ? error.message : String(error) })
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadProfile()
    return () => { active = false }
  }, [])

  const save = async () => {
    setNotice(null)
    if (!supabase) {
      setNotice({ type: 'error', text: 'Supabase is not configured.' })
      return
    }
    if (!profileId) {
      setNotice({ type: 'error', text: 'Settings cannot be saved because the profile row is not loaded.' })
      return
    }
    const discountValue = Number(maxDiscount)
    const extensionValue = Number(extensionDays)
    if (!Number.isFinite(discountValue) || !Number.isFinite(extensionValue)) {
      setNotice({ type: 'error', text: 'Maximum discount and default extension must be valid numbers.' })
      return
    }

    setSaving(true)
    try {
      const settings = {
        reply_style_prompt: prompt,
        max_discount_percent: discountValue,
        default_extension_days: extensionValue,
        working_hours_json: workingHours,
        updated_at: new Date().toISOString(),
      }
      let savedProfileId = profileId
      if (profileId) {
        const { data, error } = await supabase.from('profiles').update(settings)
          .eq('id', profileId).select('id').maybeSingle()
        if (error) throw error
        if (!data) throw new Error('No profile row was updated. Check that this account can update its profile.')
        savedProfileId = data.id
      } else {
        const { data: userData, error: userError } = await supabase.auth.getUser()
        if (userError) throw userError
        if (!userData.user) throw new Error('Sign in before creating a settings profile.')
        const { data, error } = await supabase.from('profiles')
          .insert({ id: userData.user.id, ...settings }).select('id').single()
        if (error) throw error
        savedProfileId = data.id
      }
      setProfileId(savedProfileId)
      setNotice({ type: 'success', text: 'Settings saved successfully.' })
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      setSaving(false)
    }
  }

  const updateWorkingHour = (day: string, field: 'start' | 'end', value: string) => {
    setWorkingHours(previous => ({
      ...previous,
      [day]: { ...previous[day], [field]: value },
    }))
  }

  return (
    <div className="max-w-4xl space-y-5">
      <header className="flex items-center justify-between">
        <div><h1 className="text-xl font-semibold">AI Brain &amp; Settings</h1><p className="mt-1 text-sm text-zinc-500">Control estimation, negotiation, schedule, and integrations.</p></div>
        <button onClick={() => void save()} disabled={loading || saving || !profileId} className="flex h-9 items-center gap-2 rounded-lg bg-violet-600 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"><Save size={14}/>{saving ? 'Saving…' : 'Save changes'}</button>
      </header>
      {notice && <p role="status" className={`rounded-lg border px-3 py-2 text-xs ${notice.type === 'success' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>{notice.text}</p>}
      {loading && <p className="text-xs text-zinc-500">Loading saved settings…</p>}
      <section className="rounded-xl border border-zinc-800 p-4">
        <h2 className="text-sm font-medium">AI reply system prompt</h2>
        <textarea value={prompt} onChange={event => setPrompt(event.target.value)} rows={7} disabled={loading} className="mt-3 w-full resize-y rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm leading-6 outline-none focus:border-violet-500 disabled:opacity-50"/>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 p-4">
          <h2 className="mb-4 text-sm font-medium">Negotiation guardrails</h2>
          <label className="block text-xs text-zinc-500">Maximum discount (%)</label><input type="number" value={maxDiscount} onChange={event => setMaxDiscount(event.target.value)} disabled={loading} className="mt-2 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm disabled:opacity-50"/>
          <label className="mt-4 block text-xs text-zinc-500">Default extension (days)</label><input type="number" value={extensionDays} onChange={event => setExtensionDays(event.target.value)} disabled={loading} className="mt-2 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm disabled:opacity-50"/>
        </div>
        <div className="rounded-xl border border-zinc-800 p-4">
          <h2 className="mb-4 text-sm font-medium">Working hours</h2>
          {weekdays.map(day => <div key={day} className="mb-2 flex items-center gap-2 text-xs"><span className="w-20 text-zinc-500">{day}</span><input aria-label={`${day} start time`} value={workingHours[day]?.start ?? ''} onChange={event => updateWorkingHour(day, 'start', event.target.value)} disabled={loading} type="time" className="h-9 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2 disabled:opacity-50"/><input aria-label={`${day} end time`} value={workingHours[day]?.end ?? ''} onChange={event => updateWorkingHour(day, 'end', event.target.value)} disabled={loading} type="time" className="h-9 flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2 disabled:opacity-50"/></div>)}
        </div>
      </section>
      <section className="rounded-xl border border-zinc-800 p-4">
        <div className="flex items-center justify-between"><div><h2 className="text-sm font-medium">BudgetPro integration</h2><p className="mt-1 text-xs text-zinc-500">Sync tasks and status changes to the separate BudgetPro project.</p></div><input type="checkbox" className="accent-violet-600"/></div>
        <label className="mt-4 block text-xs text-zinc-500">API endpoint</label><input placeholder="https://api.budgetpro.example/tasks" className="mt-2 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm"/><p className="mt-3 text-[10px] text-amber-400/80">Store the API key only as a Supabase Edge Function secret (BUDGETPRO_API_KEY).</p>
      </section>
    </div>
  )
}
