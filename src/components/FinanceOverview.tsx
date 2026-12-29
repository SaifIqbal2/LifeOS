import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Banknote, Landmark, RefreshCw, Wallet } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { supabase } from '../lib/supabase'

interface FinanceSummary {
  total_balance: number
  cash_balance: number
  bank_balance: number
  monthly_income: number
  monthly_expenses: number
  task_status_counts?: { received?: number; in_progress?: number; paid?: number }
  task_counts?: { received?: number; in_progress?: number; paid?: number }
  balance_trend?: { date: string; cash_balance: number; bank_balance: number }[]
}

const demoSummary: FinanceSummary = {
  total_balance: 73540,
  cash_balance: 420,
  bank_balance: 73120,
  monthly_income: 278122,
  monthly_expenses: 241209,
  task_status_counts: { received: 4, in_progress: 3, paid: 12 },
  balance_trend: Array.from({ length: 7 }, (_, index) => ({
    date: new Date(Date.now() - (6 - index) * 86400000).toISOString().slice(0, 10),
    cash_balance: 350 + index * 12,
    bank_balance: 68500 + index * 770,
  })),
}

const statusColors = ['#a78bfa', '#38bdf8', '#34d399']

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function FinanceOverview({ demo }: { demo: boolean }) {
  const [summary, setSummary] = useState<FinanceSummary | null>(() => demo ? demoSummary : null)
  const [loading, setLoading] = useState(!demo)
  const [error, setError] = useState<string | null>(null)
  const [range, setRange] = useState<7 | 30>(7)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (demo) return
    let active = true
    const load = async () => {
      if (!supabase) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }
      setLoading(true)
      const { data, error: invokeError } = await supabase.functions.invoke('budgetpro-summary')
      if (!active) return
      if (invokeError) {
        const response = invokeError.context instanceof Response
          ? await invokeError.context.clone().json().catch(() => null) as { error?: string } | null
          : null
        setError(response?.error ?? invokeError.message)
      } else if (data && typeof data === 'object' && typeof data.total_balance === 'number') {
        setSummary(data as FinanceSummary)
        setError(null)
      } else {
        setError('BudgetPro returned an invalid summary response.')
      }
      setLoading(false)
    }
    void load()
    const interval = window.setInterval(() => { void load() }, 60000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [demo, refreshKey])

  const taskStatusData = useMemo(() => {
    const counts = summary?.task_status_counts ?? summary?.task_counts ?? {}
    return [
      { name: 'Received', value: counts.received ?? 0 },
      { name: 'In progress', value: counts.in_progress ?? 0 },
      { name: 'Paid', value: counts.paid ?? 0 },
    ]
  }, [summary])
  const balanceData = summary?.balance_trend?.slice(-range) ?? []
  const incomeExpenseData = summary ? [
    { name: 'This month', Income: summary.monthly_income, Expenses: summary.monthly_expenses },
  ] : []
  const cards = summary ? [
    { label: 'Total balance', value: summary.total_balance, icon: Wallet, accent: 'text-violet-300' },
    { label: 'Cash balance', value: summary.cash_balance, icon: Banknote, accent: 'text-emerald-300' },
    { label: 'Bank balance', value: summary.bank_balance, icon: Landmark, accent: 'text-sky-300' },
    { label: 'This month · Income / expenses', value: null, icon: RefreshCw, accent: 'text-amber-300' },
  ] : []

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900/70 to-violet-950/10 p-4 sm:p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-400">BudgetPro · live</p><h2 className="mt-1 text-base font-semibold text-zinc-100">Finance overview</h2><p className="mt-1 text-xs text-zinc-500">Personal balances and this month’s cash flow</p></div>
        <button onClick={() => setRefreshKey(value => value + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-400 hover:text-zinc-200"><RefreshCw size={12}/>Refresh</button>
      </header>
      {!demo && error ? <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200"><AlertCircle size={15} className="mt-0.5 shrink-0"/><span>{error}. Configure and deploy the <code>budgetpro-summary</code> Edge Function.</span></div>
        : loading || !summary ? <div className="grid min-h-32 place-items-center text-sm text-zinc-500">Loading BudgetPro summary…</div>
          : <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map(({ label, value, icon: Icon, accent }) => (
                <article key={label} className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
                  <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-medium text-zinc-500">{label}</span><Icon size={15} className={accent}/></div>
                  {value !== null ? <p className="mt-2 text-xl font-semibold tracking-tight text-zinc-100">{formatCurrency(value)}</p>
                    : <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs"><span className="text-emerald-300">+{formatCurrency(summary.monthly_income)}</span><span className="text-rose-300">−{formatCurrency(summary.monthly_expenses)}</span></div>}
                </article>
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr_1fr]">
              <article className="min-w-0 rounded-xl border border-zinc-800/80 bg-zinc-950/35 p-3.5">
                <div className="mb-3 flex items-center justify-between"><div><h3 className="text-xs font-semibold text-zinc-200">Cash vs bank trend</h3><p className="mt-1 text-[10px] text-zinc-600">Daily account balances · PKR</p></div><div className="flex rounded-lg border border-zinc-800 p-0.5">{([7, 30] as const).map(days => <button key={days} onClick={() => setRange(days)} className={`rounded-md px-2 py-1 text-[10px] ${range === days ? 'bg-violet-600/30 text-violet-200' : 'text-zinc-500'}`}>{days}d</button>)}</div></div>
                <div className="h-48"><ResponsiveContainer width="100%" height="100%"><AreaChart data={balanceData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}><defs><linearGradient id="finance-bank-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#a78bfa" stopOpacity={0.28}/><stop offset="100%" stopColor="#a78bfa" stopOpacity={0}/></linearGradient><linearGradient id="finance-cash-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.18}/><stop offset="100%" stopColor="#34d399" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#27272a" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="date" tickFormatter={value => new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} tick={{ fill: '#71717a', fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={20}/><YAxis tickFormatter={value => `${Math.round(value / 1000)}k`} tick={{ fill: '#71717a', fontSize: 9 }} axisLine={false} tickLine={false} width={34}/><Tooltip formatter={value => formatCurrency(Number(value))} contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 10, fontSize: 11 }}/><Legend wrapperStyle={{ fontSize: 10, color: '#a1a1aa' }}/><Area type="monotone" dataKey="bank_balance" name="Bank" stroke="#a78bfa" fill="url(#finance-bank-fill)" strokeWidth={2}/><Area type="monotone" dataKey="cash_balance" name="Cash" stroke="#34d399" fill="url(#finance-cash-fill)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div>
              </article>
              <article className="min-w-0 rounded-xl border border-zinc-800/80 bg-zinc-950/35 p-3.5"><h3 className="text-xs font-semibold text-zinc-200">Task status</h3><p className="mt-1 text-[10px] text-zinc-600">BudgetPro workload</p><div className="h-48"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={taskStatusData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={67} paddingAngle={4}>{taskStatusData.map((item, index) => <Cell key={item.name} fill={statusColors[index]}/>)}</Pie><Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 10, fontSize: 11 }}/><Legend wrapperStyle={{ fontSize: 10 }}/></PieChart></ResponsiveContainer></div></article>
              <article className="min-w-0 rounded-xl border border-zinc-800/80 bg-zinc-950/35 p-3.5"><h3 className="text-xs font-semibold text-zinc-200">Income vs expenses</h3><p className="mt-1 text-[10px] text-zinc-600">Current month · PKR</p><div className="h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={incomeExpenseData} margin={{ top: 14, right: 4, bottom: 0, left: 0 }}><CartesianGrid stroke="#27272a" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 10 }} axisLine={false} tickLine={false}/><YAxis tickFormatter={value => `${Math.round(value / 1000)}k`} tick={{ fill: '#71717a', fontSize: 9 }} axisLine={false} tickLine={false} width={34}/><Tooltip formatter={value => formatCurrency(Number(value))} contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 10, fontSize: 11 }}/><Legend wrapperStyle={{ fontSize: 10 }}/><Bar dataKey="Income" fill="#34d399" radius={[4, 4, 0, 0]}/><Bar dataKey="Expenses" fill="#fb7185" radius={[4, 4, 0, 0]}/></BarChart></ResponsiveContainer></div></article>
            </div>
          </>}
    </section>
  )
}
