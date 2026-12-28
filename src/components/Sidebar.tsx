import { Link, useLocation } from 'react-router-dom'
import { BrainCircuit, CalendarDays, Command, Inbox, LogOut, Smartphone, ListTodo } from 'lucide-react'

const nav = [
  { to: '/', label: 'Command Center', icon: Command },
  { to: '/inbox', label: 'Unified Inbox', icon: Inbox },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/schedule', label: 'Smart Schedule', icon: CalendarDays },
  { to: '/devices', label: 'Devices & Apps', icon: Smartphone },
  { to: '/settings', label: 'AI Brain', icon: BrainCircuit },
]

export function Sidebar({ onSignOut }: { onSignOut: () => void }) {
  const location = useLocation()
  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-zinc-800 bg-[#0d0d10] px-3.5 py-6 max-lg:bottom-0 max-lg:h-16 max-lg:w-full max-lg:flex-row max-lg:border-r-0 max-lg:border-t max-lg:px-2 max-lg:py-2">
      <Link to="/" className="mb-9 flex items-center gap-3 px-3 max-lg:hidden">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-600 text-sm font-bold shadow-lg shadow-violet-950/40">L</div>
        <div><div className="text-base font-semibold text-zinc-100">LifeOS</div><div className="text-xs text-zinc-500">Personal operating system</div></div>
      </Link>
      <nav className="flex flex-1 flex-col gap-1 max-lg:flex-row max-lg:justify-around">
        {nav.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to
          return <Link key={to} to={to} title={label} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] transition max-lg:flex-1 max-lg:justify-center max-lg:px-1 ${active ? 'bg-violet-500/15 text-violet-300' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'}`}>
            <Icon size={19} /><span className="max-lg:hidden">{label}</span>
          </Link>
        })}
      </nav>
      <button onClick={onSignOut} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200 max-lg:hidden"><LogOut size={18}/>Sign out</button>
    </aside>
  )
}
