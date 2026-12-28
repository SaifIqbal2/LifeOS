import { MessageCircle, Reply } from 'lucide-react'
import type { Message } from '../types/database'

export function AlertCard({ message, onReply }: { message: Message; onReply: () => void }) {
  return (
    <button onClick={onReply} className="flex w-full items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-left transition hover:border-violet-500/40">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-500/10 text-amber-400"><MessageCircle size={17}/></div>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2"><span className="text-sm font-medium text-zinc-200">{message.contacts?.name ?? 'Unknown contact'}</span><span className="text-xs text-zinc-600">Needs reply</span></div>
        <p className="mt-1 truncate text-xs text-zinc-400">{message.content}</p>
      </div>
      <Reply size={15} className="mt-2 text-zinc-600"/>
    </button>
  )
}
