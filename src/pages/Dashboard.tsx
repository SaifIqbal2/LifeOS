import { AlertTriangle, ArrowUpRight, CalendarCheck, CalendarDays, Laptop, MonitorCheck, Smartphone, WalletCards, Watch } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCard } from '../components/AlertCard'
import { useRealtimeDevices, useRealtimeMessages, useRealtimeSchedule, useRealtimeTasks } from '../hooks/useRealtime'

const demoTasks = [
  { id: '1', task_number: 456, title: 'E-commerce landing page', client_name: 'Ayesha Studio', status: 'in_progress', brief: 'Complete responsive landing page with booking flow.', due_date: '2026-12-29', estimated_hours: 8, budget_amount: 45000, advance_paid: 15000, date_received: '2026-12-28', negotiation_count: 1, local_folder_created: true, local_folder_path: 'Desktop/work/456', budgetpro_sync_status: 'synced' as const, contact_id: null, created_at: '', updated_at: '' },
]

const demoSchedule = [
  { id: '1', title: 'Morning routine', start_time: '09:00', end_time: '09:45', block_type: 'routine' as const },
  { id: '2', title: 'Task #456 · E-commerce landing page', start_time: '10:30', end_time: '12:30', block_type: 'work' as const },
  { id: '3', title: 'Lunch break', start_time: '13:00', end_time: '14:00', block_type: 'personal' as const },
  { id: '4', title: 'Deep work', start_time: '14:30', end_time: '16:30', block_type: 'work' as const },
  { id: '5', title: 'Gym', start_time: '18:30', end_time: '19:30', block_type: 'routine' as const },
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

export function Dashboard({ demo }: { demo: boolean }) {
  const liveTasks = useRealtimeTasks()
  const liveMessages = useRealtimeMessages()
  const devices = useRealtimeDevices()
  const schedule = useRealtimeSchedule()
  const tasks = demo ? demoTasks : liveTasks
  const alerts = demo
    ? [{ id: 'a', contact_id: 'c', channel_key: 'whatsapp', direction: 'in' as const, message_type: 'text' as const, content: 'Can you make a small change to the dashboard after delivery?', media_url: null, handled_by: 'system' as const, confidence_score: 0.42, needs_attention: true, is_read: false, metadata: {}, created_at: '', contacts: { id: 'c', name: 'Hamza', handle: '+92...', channel_key: 'whatsapp', contact_type: 'client' as const, notes: null, auto_reply_enabled: true, created_at: '' } }]
    : liveMessages.filter(message => message.needs_attention)
  const todayBlocks = demo
    ? demoSchedule
    : schedule.filter(block => block.block_date === new Date().toLocaleDateString('en-CA'))
  const navigate = useNavigate()
  const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  const cards = [
    { label: 'Needs reply', value: alerts.length, icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: "Today's tasks", value: tasks.filter(task => task.status !== 'paid').length, icon: CalendarCheck, color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Devices online', value: demo ? 2 : devices.filter(device => device.status === 'online').length, icon: MonitorCheck, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Pending unpaid', value: tasks.filter(task => task.status !== 'paid').length, icon: WalletCards, color: 'text-sky-400', bg: 'bg-sky-500/10' },
  ]

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-violet-400">Your overview</p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Good afternoon, Saif</h1>
          <p className="mt-1.5 text-sm text-zinc-500">A clear view of what needs your attention today.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 text-sm text-zinc-300">
          <CalendarDays size={16} className="text-violet-400" />{dateLabel}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-2xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900/90 to-zinc-900/35 p-5 shadow-lg shadow-black/10">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-400">{label}</span>
              <div className={`grid h-10 w-10 place-items-center rounded-xl ${bg} ${color}`}><Icon size={19} /></div>
            </div>
            <div className="mt-4 text-3xl font-semibold tracking-tight text-zinc-100">{value}</div>
            <div className="mt-1 text-xs text-zinc-600">Across your workspace</div>
          </div>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.85fr)]">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-5">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="text-base font-semibold text-zinc-100">Today’s timeline</h2><p className="mt-1 text-xs text-zinc-500">Your planned focus and routines</p></div>
            <Link to="/schedule" className="flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200">View schedule <ArrowUpRight size={14} /></Link>
          </div>
          {todayBlocks.length > 0 ? (
            <div className="space-y-1">
              {todayBlocks.map(block => (
                <div key={block.id} className="flex items-center gap-4 rounded-xl px-2 py-3 transition hover:bg-zinc-800/40">
                  <span className="w-12 shrink-0 text-xs font-medium tabular-nums text-zinc-500">{block.start_time.slice(0, 5)}</span>
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${block.block_type === 'work' ? 'bg-violet-400 shadow-[0_0_10px_#a78bfa55]' : 'bg-zinc-600'}`} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-200">{block.title}</span>
                  <span className="hidden text-xs tabular-nums text-zinc-600 sm:block">{block.end_time.slice(0, 5)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-800 px-4 py-8 text-center">
              <CalendarDays size={22} className="mx-auto text-zinc-600" />
              <p className="mt-3 text-sm font-medium text-zinc-300">Nothing planned for today</p>
              <p className="mt-1 text-xs text-zinc-500">Add a schedule block to see your day at a glance.</p>
              <Link to="/schedule" className="mt-4 inline-flex rounded-lg bg-violet-600/15 px-3 py-2 text-xs font-medium text-violet-300 hover:bg-violet-600/25">Open schedule</Link>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-5">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="text-base font-semibold text-zinc-100">Action alerts</h2><p className="mt-1 text-xs text-zinc-500">Messages that need your reply</p></div>
            <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">{alerts.length}</span>
          </div>
          {alerts.length > 0
            ? <div className="space-y-2">{alerts.map(message => <AlertCard key={message.id} message={message} onReply={() => navigate('/inbox')} />)}</div>
            : <div className="grid min-h-40 place-items-center rounded-xl border border-dashed border-zinc-800 px-4 text-center"><div><div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-emerald-500/10 text-emerald-400"><MonitorCheck size={18} /></div><p className="mt-3 text-sm font-medium text-zinc-300">You’re all caught up</p><p className="mt-1 text-xs text-zinc-500">No messages need your attention.</p></div></div>}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/35 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div><h2 className="text-base font-semibold text-zinc-100">Connected devices</h2><p className="mt-1 text-xs text-zinc-500">Your device network at a glance</p></div>
          <Link to="/devices" className="flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200">Manage devices <ArrowUpRight size={14} /></Link>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {deviceSlots.map(slot => {
            const device = demo
              ? demoDevices.find(item => item.device_type === slot.type)
              : devices.find(item => item.device_type === slot.type)
            const online = device?.status === 'online'
            return (
              <div key={slot.type} className="flex items-center gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-3.5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-zinc-800/80 text-zinc-400"><slot.icon size={18} /></div>
                <div className="min-w-0"><div className="truncate text-sm font-medium text-zinc-200">{device?.name ?? slot.label}</div><div className={`mt-1 flex items-center gap-1.5 text-xs ${online ? 'text-emerald-400' : 'text-zinc-600'}`}><span className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-zinc-600'}`} />{online ? 'Online' : device ? 'Offline' : 'Not connected'}</div></div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
