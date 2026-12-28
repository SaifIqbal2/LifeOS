import { useRef, useState } from 'react'
import { FileText, Mic, Send } from 'lucide-react'

export function ChatComposer({ onSend, disabled = false, sending = false }: { onSend: (message: string) => boolean | Promise<boolean>; disabled?: boolean; sending?: boolean }) {
  const [text, setText] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const submit = async () => { if (!text.trim() || disabled || sending) return; if (await onSend(text.trim())) setText('') }
  return (
    <div className="border-t border-zinc-800 p-3">
      <div className="flex items-end gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-2 focus-within:border-violet-500/50">
        <button title="Upload voice or document" onClick={() => fileRef.current?.click()} disabled={disabled || sending} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40"><Mic size={16}/></button>
        <input ref={fileRef} type="file" accept="image/*,audio/*,.pdf,.doc,.docx" className="hidden"/>
        <button title="Attach document" onClick={() => fileRef.current?.click()} disabled={disabled || sending} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40"><FileText size={16}/></button>
        <textarea value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submit() } }} rows={1} disabled={disabled || sending} placeholder="Write a reply…" className="max-h-28 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-zinc-600 disabled:opacity-50"/>
        <button onClick={() => void submit()} disabled={disabled || sending || !text.trim()} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-600 text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"><Send size={15}/></button>
      </div>
    </div>
  )
}
