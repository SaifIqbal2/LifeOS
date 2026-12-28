import { CheckCircle2, Folder, RefreshCw } from 'lucide-react'
import type { Task } from '../types/database'

export function TaskCard({ task, onDone, onPaid }: { task: Task; onDone: (task: Task) => void; onPaid: (task: Task) => void }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/45 p-4">
      <div className="flex items-start justify-between gap-3">
        <div><div className="text-xs font-semibold uppercase tracking-wider text-violet-400">Task #{task.task_number}</div><h3 className="mt-1 text-sm font-medium text-zinc-100">{task.title}</h3><p className="mt-1 text-xs text-zinc-500">{task.client_name}</p></div>
        <span className={`rounded-full px-2 py-1 text-[10px] ${task.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400' : task.status === 'completed' ? 'bg-blue-500/10 text-blue-400' : 'bg-amber-500/10 text-amber-400'}`}>{task.status}</span>
      </div>
      <p className="mt-3 line-clamp-2 text-xs leading-5 text-zinc-400">{task.brief ?? 'No brief attached.'}</p>
      <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3">
        <div className="flex items-center gap-2 text-xs text-zinc-500"><Folder size={14}/> {task.local_folder_created ? 'Desktop/work/' + task.task_number : 'Folder pending'}</div>
        <div className="flex gap-1">
          {task.status !== 'completed' && task.status !== 'paid' && <button title="Mark done" onClick={() => onDone(task)} className="rounded-lg p-2 text-zinc-500 hover:bg-emerald-500/10 hover:text-emerald-400"><CheckCircle2 size={16}/></button>}
          {task.status === 'completed' && <button title="Mark paid" onClick={() => onPaid(task)} className="rounded-lg p-2 text-zinc-500 hover:bg-violet-500/10 hover:text-violet-400"><RefreshCw size={16}/></button>}
        </div>
      </div>
    </div>
  )
}
