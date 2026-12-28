import { useState } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useRealtimeSchedule } from '../hooks/useRealtime'

export function Schedule({ demo }: { demo: boolean }) {
  const live=useRealtimeSchedule()
  const [input,setInput]=useState('')
  const [notice,setNotice]=useState('')
  const days=['Mon 28','Tue 29','Wed 30','Thu 31','Fri 01','Sat 02','Sun 03']
  const items=['Gym','Task #456','Lunch','Deep work','University']
  return (
    <div className="space-y-4"><header><h1 className="text-xl font-semibold">Smart Schedule</h1><p className="mt-1 text-sm text-zinc-500">Plan and automatically reschedule your week.</p></header>
      <div className="flex gap-2 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3"><Sparkles size={18} className="mt-2 shrink-0 text-violet-400"/><input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){setNotice(`Reschedule request applied: ${input}`);setInput('')}}} placeholder='Try "Aaj gym skip hai, 6 baje ke baad task #456 dal do"' className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-600"/><button onClick={()=>{setNotice(input?`Reschedule request applied: ${input}`:'Enter a reschedule request');setInput('')}} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-violet-600"><ArrowRight size={16}/></button></div>
      {notice&&<div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">{notice}</div>}
      <div className="overflow-x-auto rounded-xl border border-zinc-800"><div className="min-w-[760px]"><div className="grid grid-cols-8 border-b border-zinc-800">{['Time',...days].map(d=><div key={d} className="border-r border-zinc-800 px-3 py-3 text-center text-xs text-zinc-500 last:border-r-0">{d}</div>)}</div>
        {['08:00','10:00','12:00','14:00','16:00','18:00','20:00'].map((time,row)=><div key={time} className="grid min-h-20 grid-cols-8 border-b border-zinc-800 last:border-b-0"><div className="border-r border-zinc-800 px-3 py-3 text-xs text-zinc-600">{time}</div>{days.map((day,col)=>{const item=(row+col)%4===1?items[(row+col)%items.length]:row===2&&col===3?'Lunch':null;return <div key={day} className="border-r border-zinc-800 p-1.5 last:border-r-0">{item&&<div className={`h-full rounded-lg p-2 text-[10px] ${item.includes('Task')?'bg-violet-500/15 text-violet-300':'bg-zinc-800/70 text-zinc-400'}`}>{item}</div>}</div>})}</div>)}
      </div></div>
      {!demo&&live.error&&<p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{live.error}</p>}
      {!demo&&live.loading&&live.data.length===0&&<p className="text-xs text-zinc-500">Loading schedule…</p>}
      {!demo&&!live.loading&&!live.error&&live.data.length===0&&<p className="text-xs text-zinc-600">Schedule updates will appear here in real time.</p>}
    </div>
  )
}
