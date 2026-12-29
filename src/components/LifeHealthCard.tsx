import { useEffect, useMemo, useState } from 'react'
import { Activity, Check, Circle, Droplets, Dumbbell, Moon, Sparkles } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { DailyHabit, ScheduleBlock, Task } from '../types/database'

type HabitKey = 'workout_done' | 'hydration_done' | 'study_done'

const habits: { key: HabitKey; label: string; detail: string; icon: typeof Dumbbell }[] = [
  { key: 'workout_done', label: 'Workout', detail: 'Move your body', icon: Dumbbell },
  { key: 'hydration_done', label: 'Water & sleep', detail: 'Hit your daily target', icon: Droplets },
  { key: 'study_done', label: 'Study block', detail: 'Learn or code', icon: Sparkles },
]

function getLocalDate() {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function LifeHealthCard({
  demo,
  tasks,
  schedule,
  today,
}: {
  demo: boolean
  tasks: Task[]
  schedule: ScheduleBlock[]
  today: string
}) {
  const [userId, setUserId] = useState<string | null>(null)
  const [habitRecord, setHabitRecord] = useState<Partial<DailyHabit>>(() => ({
    workout_done: demo,
    hydration_done: false,
    study_done: false,
  }))
  const [loading, setLoading] = useState(!demo)
  const [saving, setSaving] = useState<HabitKey | null>(null)
  const [error, setError] = useState<string | null>(null)
  const date = getLocalDate()
  const todaysTasks = useMemo(() => tasks.filter(task =>
    task.due_date === today || task.date_received === today,
  ), [tasks, today])
  const completedTasks = todaysTasks.filter(task => task.status === 'completed' || task.status === 'paid').length
  const progress = todaysTasks.length ? Math.round((completedTasks / todaysTasks.length) * 100) : 0
  const todaysSchedule = schedule.filter(block => block.block_date === today)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))

  useEffect(() => {
    if (demo) return
    let active = true
    const load = async () => {
      if (!supabase) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) {
        if (active) {
          setError(userError?.message ?? 'Sign in to save daily habits.')
          setLoading(false)
        }
        return
      }
      if (!active) return
      setUserId(userData.user.id)
      const { data, error: queryError } = await supabase.from('daily_habits')
        .select('*')
        .eq('user_id', userData.user.id)
        .eq('habit_date', date)
        .maybeSingle()
      if (!active) return
      if (queryError) setError(queryError.message)
      else if (data) setHabitRecord(data as DailyHabit)
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [date, demo])

  const toggleHabit = async (key: HabitKey) => {
    if (demo) {
      setHabitRecord(previous => ({ ...previous, [key]: !previous[key] }))
      return
    }
    if (!supabase || !userId || saving) return
    setError(null)
    setSaving(key)
    const next = !habitRecord[key]
    const updated = { ...habitRecord, [key]: next }
    setHabitRecord(updated)
    const { error: saveError } = await supabase.from('daily_habits').upsert({
      user_id: userId,
      habit_date: date,
      workout_done: Boolean(updated.workout_done),
      hydration_done: Boolean(updated.hydration_done),
      study_done: Boolean(updated.study_done),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,habit_date' })
    if (saveError) {
      setHabitRecord(habitRecord)
      setError(saveError.message)
    }
    setSaving(null)
  }

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-4 sm:p-5">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">Personal operating system</p><h2 className="mt-1 text-base font-semibold text-zinc-100">Life &amp; health controller</h2><p className="mt-1 text-xs text-zinc-500">A small check-in for your focus and routines today</p></div>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-300"><Activity size={17}/></span>
      </header>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <div className="flex items-center justify-between gap-2"><div><h3 className="text-xs font-semibold text-zinc-200">Today’s task focus</h3><p className="mt-1 text-[10px] text-zinc-600">{completedTasks} of {todaysTasks.length} due or received today complete</p></div><span className="text-sm font-semibold text-violet-300">{progress}%</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all" style={{ width: `${progress}%` }}/></div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {habits.map(({ key, label, detail, icon: Icon }) => {
              const checked = Boolean(habitRecord[key])
              return <button key={key} type="button" aria-pressed={checked} onClick={() => void toggleHabit(key)} disabled={loading || saving !== null} className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition disabled:opacity-60 ${checked ? 'border-emerald-500/25 bg-emerald-500/[0.06]' : 'border-zinc-800 bg-zinc-950/30 hover:border-zinc-700'}`}>
                <Icon size={15} className={checked ? 'shrink-0 text-emerald-300' : 'shrink-0 text-zinc-500'}/>
                <span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-medium text-zinc-200">{label}</span><span className="block truncate text-[9px] text-zinc-600">{detail}</span></span>
                {checked ? <Check size={14} className="shrink-0 text-emerald-300"/> : <Circle size={14} className="shrink-0 text-zinc-700"/>}
              </button>
            })}
          </div>
          {error && <p role="alert" className="mt-3 rounded-lg bg-amber-500/5 p-2 text-[10px] text-amber-300">{error}</p>}
        </div>
        <div className="rounded-xl border border-zinc-800/70 bg-zinc-950/30 p-3">
          <div className="mb-2 flex items-center justify-between"><div className="flex items-center gap-2"><Moon size={14} className="text-violet-300"/><h3 className="text-xs font-semibold text-zinc-200">Today’s timeline</h3></div><span className="text-[10px] text-zinc-600">{todaysSchedule.length} blocks</span></div>
          {todaysSchedule.length ? <div className="max-h-36 space-y-1 overflow-y-auto">{todaysSchedule.slice(0, 5).map(block => <div key={block.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5"><span className="w-10 shrink-0 text-[10px] tabular-nums text-zinc-600">{block.start_time.slice(0, 5)}</span><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${block.status === 'done' ? 'bg-emerald-400' : 'bg-violet-400'}`}/><span className="min-w-0 flex-1 truncate text-[11px] text-zinc-300">{block.title}</span><span className="text-[9px] capitalize text-zinc-600">{block.status}</span></div>)}</div>
            : <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-5 text-center text-[11px] text-zinc-600">Nothing scheduled today</p>}
        </div>
      </div>
    </section>
  )
}
