import { Suspense, lazy } from 'react'
import { AlertTriangle, ArrowUpRight, CalendarCheck, CalendarDays, Laptop, MonitorCheck, Smartphone, WalletCards, Watch } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCard } from '../components/AlertCard'
import { ChannelCards } from '../components/ChannelCards'
import { LifeHealthCard } from '../components/LifeHealthCard'
import { groupConversations, getChannelKey, getConversationKey, getMessageTime, getReplyStatus, getSenderName } from '../lib/messages'
import { getDeviceName, getDeviceType } from '../lib/devices'
import { useRealtimeDevices, useRealtimeMessages, useRealtimeSchedule, useRealtimeTasks } from '../hooks/useRealtime'
import type { Message } from '../types/database'

const FinanceOverview = lazy(() => import('../components/FinanceOverview').then(module => ({ default: module.FinanceOverview })))

const demoTasks = [
  { id: '1', task_number: 456, budgetpro_task_id: 'b456', title: 'E-commerce landing page', client_name: 'Ayesha Studio', status: 'in_progress' as const, brief: 'Complete responsive landing page with booking flow.', due_date: '2026-12-29', estimated_hours: 8, budget_amount: 45000, advance_paid: 15000, date_received: '2026-12-28', negotiation_count: 1, local_folder_created: true, local_folder_path: 'Desktop/work/456', budgetpro_sync_status: 'synced' as const, contact_id: null, created_at: '', updated_at: '' },
]

const demoMessages: Message[] = [
  { id: 'm1', sender_name: 'Ayesha Studio', channel_key: 'whatsapp', direction: 'in', message_type: 'text', content: 'Could you share the project timeline?', media_url: null, handled_by: 'system', confidence_score: null, needs_attention: false, timestamp: new Date().toISOString(), created_at: new Date().toISOString() },
  { id: 'm2', sender_name: 'Ayesha Studio', channel_key: 'whatsapp', direction: 'out', message_type: 'text', content: 'I can have the first version ready by Wednesday afternoon.', media_url: null, handled_by: 'ai', confidence_score: 0.94, needs_attention: false, timestamp: new Date(Date.now() + 1000).toISOString(), created_at: new Date(Date.now() + 1000).toISOString() },
  { id: 'm3', sender_name: 'Hamza', channel_key: 'whatsapp', direction: 'in', message_type: 'text', content: 'Can you make a small change after delivery?', media_url: null, handled_by: 'system', confidence_score: 0.42, needs_attention: true, timestamp: new Date().toISOString(), created_at: new Date().toISOString() },
]

const demoSchedule = [
  { id: '1', task_id: null, title: 'Morning routine', block_date: getDashboardDate().today, start_time: '09:00', end_time: '09:45', block_type: 'routine' as const, status: 'planned' as const, notes: null },
  { id: '2', task_id: '1', title: 'Task #456 · E-commerce landing page', block_date: getDashboardDate().today, start_time: '10:30', end_time: '12:30', block_type: 'work' as const, status: 'planned' as const, notes: null },
  { id: '3', task_id: null, title: 'Lunch break', block_date: getDashboardDate().today, start_time: '13:00', end_time: '14:00', block_type: 'personal' as const, status: 'planned' as const, notes: null },
  { id: '4', task_id: null, title: 'Deep work', block_date: getDashboardDate().today, start_time: '14:30', end_time: '16:30', block_type: 'work' as const, status: 'planned' as const, notes: null },
  { id: '5', task_id: null, title: 'Gym', block_date: getDashboardDate().today, start_time: '18:30', end_time: '19:30', block_type: 'routine' as const, status: 'planned' as const, notes: null },
]

const demoDevices = [
  { id: 'phone', name: 'Saif’s Phone', device_type: 'phone', status: 'online' },
  { id: 'laptop', name: 'Work Laptop', device_type: 'laptop', status: 'online' },
]

const deviceSlots = [
  { type: 'phone', label: 'Phone', icon: Smartphone },
  { type: 'laptop', label: 'Laptop', icon: Laptop },
  { type: 'watch', label: 'Watch', icon: Watch },
  { type: 'iot', label: 'IoT device', icon: MonitorCheck },
]

function messageNeedsReply(message: Message): boolean {
  return message.needs_attention === true
}

function formatTime(message: Message) {
  const timestamp = getMessageTime(message)
  if (!timestamp) return 'Time unavailable'
  const parsed = new Date(timestamp)
  return Number.isNaN(parsed.getTime()) ? timestamp : parsed.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function getDashboardDate() {
  const date = new Date()
  return {
    label: new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(date),
    today: date.toLocaleDateString('en-CA'),
  }
}

export function Dashboard({ demo }: { demo: boolean }) {
  const liveTasks = useRealtimeTasks()
  const liveMessages = useRealtimeMessages()
  const liveDevices = useRealtimeDevices()
  const liveSchedule = useRealtimeSchedule()
  const tasks = demo ? demoTasks : liveTasks.data
  const messages = demo ? demoMessages : liveMessages.data
  const replyTrackingMissing = !demo && messages.some(message =>
    !Object.prototype.hasOwnProperty.call(message, 'handled_by')
    || !Object.prototype.hasOwnProperty.call(message, 'needs_attention'),
  )
  const devices = demo ? demoDevices : liveDevices.data
  const conversations = groupConversations(messages)
  const alerts = conversations
    .map(conversation => conversation[conversation.length - 1])
    .filter(messageNeedsReply)
  const navigate = useNavigate()
  const { label: dateLabel, today } = getDashboardDate()
  const cards = [
    { label: 'Needs reply', value: alerts.length, icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10', error: demo ? null : liveMessages.error, loading: !demo && liveMessages.loading },
    { label: "Today's tasks", value: tasks.filter(task => task.status !== 'paid').length, icon: CalendarCheck, color: 'text-violet-400', bg: 'bg-violet-500/10', error: demo ? null : liveTasks.error, loading: !demo && liveTasks.loading },
    { label: 'Devices online', value: devices.filter(device => device.status === 'online').length, icon: MonitorCheck, color: 'text-emerald-400', bg: 'bg-emerald-500/10', error: demo ? null : liveDevices.error, loading: !demo && liveDevices.loading },
    { label: 'Pending unpaid', value: tasks.filter(task => task.status !== 'paid').length, icon: WalletCards, color: 'text-sky-400', bg: 'bg-sky-500/10', error: demo ? null : liveTasks.error, loading: !demo && liveTasks.loading },
  ]
  const todayBlocks = demo ? demoSchedule : liveSchedule.data.filter(block => block.block_date === today)

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-violet-400">Your overview</p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Good afternoon, Saif</h1>
          <p className="mt-1.5 text-sm text-zinc-500">A clear view of what needs your attention today.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 text-sm text-zinc-300"><CalendarDays size={16} className="text-violet-400" />{dateLabel}</div>
      </header>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color, bg, error, loading }) => (
          <div key={label} className="rounded-2xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900/90 to-zinc-900/35 p-5 shadow-lg shadow-black/10">
            <div className="flex items-center justify-between"><span className="text-sm font-medium text-zinc-400">{label}</span><div className={`grid h-10 w-10 place-items-center rounded-xl ${bg} ${color}`}><Icon size={19} /></div></div>
            <div className={`mt-4 font-semibold tracking-tight ${error ? 'text-lg text-red-300' : 'text-3xl text-zinc-100'}`}>{error ?? (loading ? '…' : value)}</div>
            {!error && <div className="mt-1 text-xs text-zinc-600">{loading ? 'Loading data' : 'Across your workspace'}</div>}
          </div>
        ))}
      </section>

      <ChannelCards messages={messages}/>
      <Suspense fallback={<div className="grid min-h-32 place-items-center rounded-2xl border border-zinc-800 text-sm text-zinc-500">Loading finance charts…</div>}>
        <FinanceOverview demo={demo}/>
      </Suspense>
      <LifeHealthCard demo={demo} tasks={tasks} schedule={todayBlocks} today={today}/>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.85fr)]">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-5">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="text-base font-semibold text-zinc-100">Today’s timeline</h2><p className="mt-1 text-xs text-zinc-500">Your planned focus and routines</p></div><Link to="/schedule" className="flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200">View schedule <ArrowUpRight size={14} /></Link></div>
          {!demo && liveSchedule.error ? <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{liveSchedule.error}</p> : todayBlocks.length > 0 ? (
            <div className="space-y-1">{todayBlocks.map(block => <div key={block.id} className="flex items-center gap-4 rounded-xl px-2 py-3 transition hover:bg-zinc-800/40"><span className="w-12 shrink-0 text-xs font-medium tabular-nums text-zinc-500">{block.start_time.slice(0, 5)}</span><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${block.block_type === 'work' ? 'bg-violet-400 shadow-[0_0_10px_#a78bfa55]' : 'bg-zinc-600'}`} /><span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-200">{block.title}</span><span className="hidden text-xs tabular-nums text-zinc-600 sm:block">{block.end_time.slice(0, 5)}</span></div>)}</div>
          ) : !demo && liveSchedule.loading ? <p className="py-8 text-center text-sm text-zinc-500">Loading schedule…</p> : <div className="rounded-xl border border-dashed border-zinc-800 px-4 py-8 text-center"><CalendarDays size={22} className="mx-auto text-zinc-600" /><p className="mt-3 text-sm font-medium text-zinc-300">Nothing planned for today</p><p className="mt-1 text-xs text-zinc-500">Add a schedule block to see your day at a glance.</p><Link to="/schedule" className="mt-4 inline-flex rounded-lg bg-violet-600/15 px-3 py-2 text-xs font-medium text-violet-300 hover:bg-violet-600/25">Open schedule</Link></div>}
        </div>
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-5">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="text-base font-semibold text-zinc-100">Action alerts</h2><p className="mt-1 text-xs text-zinc-500">Messages that need your reply</p></div><span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">{demo ? alerts.length : liveMessages.error ? '!' : alerts.length}</span></div>
          {!demo && liveMessages.error ? <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{liveMessages.error}</p> : !demo && liveMessages.loading ? <p className="grid min-h-40 place-items-center text-sm text-zinc-500">Loading message alerts…</p> : alerts.length > 0 ? <div className="space-y-2">{alerts.map(message => <AlertCard key={message.id} message={message} onReply={() => navigate(`/inbox?conversation=${encodeURIComponent(getConversationKey(message))}`)} />)}</div> : <div className="grid min-h-40 place-items-center rounded-xl border border-dashed border-zinc-800 px-4 text-center"><div><div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-emerald-500/10 text-emerald-400"><MonitorCheck size={18} /></div><p className="mt-3 text-sm font-medium text-zinc-300">You’re all caught up</p><p className="mt-1 text-xs text-zinc-500">No messages need your attention.</p></div></div>}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-base font-semibold text-zinc-100">Recent AI replies & chats</h2><p className="mt-1 text-xs text-zinc-500">Your 10 latest conversations · updates live</p></div><Link to="/inbox" className="flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200">Open inbox <ArrowUpRight size={14} /></Link></div>
        {replyTrackingMissing && <p className="mb-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">To identify AI vs manual replies and track attention, run <code className="text-amber-200">supabase/migrations/20261228_add_message_reply_tracking.sql</code> in Supabase SQL Editor.</p>}
        {!demo && liveMessages.error ? <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{liveMessages.error}</p> : conversations.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {conversations.slice(0, 10).map(conversation => {
              const latest = conversation[conversation.length - 1]
              const status = getReplyStatus(latest)
              const statusClass = status === 'AI Replied' ? 'bg-emerald-500/10 text-emerald-400' : status === 'Needs Reply' ? 'bg-amber-500/10 text-amber-400' : 'bg-sky-500/10 text-sky-400'
              return <article key={getConversationKey(latest)} className="flex min-w-0 flex-col gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/45 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="truncate text-sm font-semibold text-zinc-200">{getSenderName(latest)}</span><span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium capitalize text-emerald-400">{getChannelKey(latest)}</span><span className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${statusClass}`}>{status}</span></div>
                  <p className="mt-2 truncate text-sm text-zinc-400">{latest.content || 'Attachment'}</p><p className="mt-1 text-[11px] text-zinc-600">{formatTime(latest)}</p>
                </div>
                <button onClick={() => navigate(`/inbox?conversation=${encodeURIComponent(getConversationKey(latest))}`)} className="shrink-0 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-violet-500/50 hover:bg-violet-500/10 hover:text-violet-200">Reply / Open Chat</button>
              </article>
            })}
          </div>
        ) : !demo && liveMessages.loading ? <p className="py-8 text-center text-sm text-zinc-500">Loading messages…</p> : <div className="rounded-xl border border-dashed border-zinc-800 px-4 py-8 text-center text-sm text-zinc-500">No conversations yet. New chats will appear here.</div>}
      </section>

      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-5">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="text-base font-semibold text-zinc-100">Connected devices</h2><p className="mt-1 text-xs text-zinc-500">Your device network at a glance</p></div><Link to="/devices" className="flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200">Manage devices <ArrowUpRight size={14} /></Link></div>
        {!demo && liveDevices.error ? <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{liveDevices.error}</p> : !demo && liveDevices.loading ? <p className="py-4 text-sm text-zinc-500">Loading devices…</p> : <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{deviceSlots.map(slot => {
          const device = devices.find(item => getDeviceType(item) === slot.type)
          const online = device?.status === 'online'
          return <div key={slot.type} className="flex items-center gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-zinc-800/80 text-zinc-400"><slot.icon size={18} /></div><div className="min-w-0"><div className="truncate text-sm font-medium text-zinc-200">{device ? getDeviceName(device) : slot.label}</div><div className={`mt-1 flex items-center gap-1.5 text-xs ${online ? 'text-emerald-400' : 'text-zinc-600'}`}><span className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-zinc-600'}`} />{online ? 'Online' : device ? 'Offline' : 'Not connected'}</div></div></div>
        })}</div>}
      </section>
    </div>
  )
}
