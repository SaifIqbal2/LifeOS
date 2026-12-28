import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { ChatComposer } from '../components/ChatComposer'
import { useRealtimeMessages } from '../hooks/useRealtime'

const demoMessages = [
  { id:'1', contact_id:'c1', channel_key:'whatsapp', direction:'in' as const, message_type:'text' as const, content:'Can you share a quote for a 5-page portfolio website?', media_url:null, handled_by:'ai' as const, confidence_score:0.91, needs_attention:false,is_read:true,metadata:{},created_at:'2026-12-28T10:20:00Z',contacts:{id:'c1',name:'Ayesha Studio',handle:'+92 300 1234567',channel_key:'whatsapp',contact_type:'client' as const,notes:null,auto_reply_enabled:true,created_at:''}},
  { id:'2', contact_id:'c2', channel_key:'whatsapp', direction:'in' as const, message_type:'text' as const, content:'Can you make a small change after delivery?', media_url:null, handled_by:'system' as const, confidence_score:0.42, needs_attention:true,is_read:false,metadata:{},created_at:'2026-12-28T11:05:00Z',contacts:{id:'c2',name:'Hamza',handle:'+92 321 7654321',channel_key:'whatsapp',contact_type:'unknown' as const,notes:null,auto_reply_enabled:false,created_at:''}},
]

export function Inbox({ demo }: { demo: boolean }) {
  const live = useRealtimeMessages()
  const messages = demo ? demoMessages : live
  const [filter,setFilter] = useState('All')
  const [selected,setSelected] = useState(messages[0]?.id)
  const conversations = useMemo(() => {
    const unique = new Map<string, typeof messages[number]>()
    messages.forEach(m => { if (!unique.has(m.contact_id)) unique.set(m.contact_id,m) })
    return [...unique.values()].filter(m => filter === 'All' || (filter === 'Needs Attention' && m.needs_attention) || (filter === 'AI Handled' && m.handled_by === 'ai') || (filter === 'Clients' && m.contacts?.contact_type === 'client'))
  }, [messages,filter])
  const selectedMessage = messages.find(m => m.id === selected) ?? conversations[0]
  const thread = selectedMessage ? messages.filter(m => m.contact_id === selectedMessage.contact_id) : []
  return (
    <div className="h-[calc(100vh-80px)] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="border-r border-zinc-800 max-lg:hidden">
        <div className="p-3"><div className="relative"><Search size={15} className="absolute left-3 top-3 text-zinc-600"/><input placeholder="Search conversations" className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 pl-9 pr-3 text-xs outline-none"/></div><div className="mt-3 flex gap-1 overflow-x-auto">{['All','Needs Attention','AI Handled','Clients'].map(f=><button key={f} onClick={()=>setFilter(f)} className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] ${filter===f?'bg-violet-600 text-white':'bg-zinc-900 text-zinc-500'}`}>{f}</button>)}</div></div>
        <div>{conversations.map(m=><button key={m.id} onClick={()=>setSelected(m.id)} className={`flex w-full gap-3 border-b border-zinc-900 px-3 py-3 text-left ${selectedMessage?.id===m.id?'bg-violet-500/10':'hover:bg-zinc-900/60'}`}><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-zinc-800 text-xs text-zinc-300">{m.contacts?.name.slice(0,1)}</div><div className="min-w-0 flex-1"><div className="flex justify-between"><span className="text-xs font-medium text-zinc-200">{m.contacts?.name}</span><span className="text-[9px] text-zinc-600">12m</span></div><p className="mt-1 truncate text-[11px] text-zinc-500">{m.content}</p></div></button>)}</div>
      </aside>
      <section className="flex min-h-0 flex-col"><div className="flex h-16 items-center border-b border-zinc-800 px-4"><div className="grid h-9 w-9 place-items-center rounded-full bg-zinc-800 text-xs">{selectedMessage?.contacts?.name.slice(0,1)}</div><div className="ml-3"><div className="text-sm font-medium">{selectedMessage?.contacts?.name ?? 'Select a conversation'}</div><div className="text-[10px] text-zinc-500">WhatsApp · {selectedMessage?.contacts?.contact_type}</div></div></div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">{thread.map(m=><div key={m.id} className={`flex ${m.direction==='out'?'justify-end':'justify-start'}`}><div className={`max-w-[75%] rounded-xl px-3 py-2.5 ${m.direction==='out'?'bg-violet-600 text-white':'bg-zinc-900 text-zinc-300'}`}><p className="text-sm">{m.content}</p><div className="mt-1 flex items-center justify-end gap-1 text-[9px] opacity-60">{m.handled_by !== 'system' && m.handled_by}{m.confidence_score && ` · ${Math.round(m.confidence_score*100)}%`}</div></div></div>)}</div>
        <ChatComposer onSend={()=>{}}/>
      </section>
    </div>
  )
}
