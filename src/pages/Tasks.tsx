import { useState } from 'react'
import { Paperclip, Search } from 'lucide-react'
import { TaskCard } from '../components/TaskCard'
import { useRealtimeTasks } from '../hooks/useRealtime'
import type { Task } from '../types/database'

const demoTasks = [
  { id:'1',task_number:456,budgetpro_task_id:'b456',contact_id:null,title:'E-commerce landing page',client_name:'Ayesha Studio',brief:'Responsive landing page with product catalogue and booking flow.',estimated_hours:8,budget_amount:45000,advance_paid:15000,date_received:'2026-12-28',due_date:'2026-12-30',negotiation_count:1,status:'in_progress' as const,local_folder_path:'Desktop/work/456',local_folder_created:true,budgetpro_sync_status:'synced' as const,created_at:'',updated_at:''},
  { id:'2',task_number:455,budgetpro_task_id:null,contact_id:null,title:'Brand identity package',client_name:'Hamza & Co',brief:'Logo system, social templates, and brand guide.',estimated_hours:12,budget_amount:65000,advance_paid:65000,date_received:'2026-12-24',due_date:'2026-12-27',negotiation_count:0,status:'completed' as const,local_folder_path:'Desktop/work/455',local_folder_created:true,budgetpro_sync_status:'pending' as const,created_at:'',updated_at:''},
  { id:'3',task_number:454,budgetpro_task_id:'b454',contact_id:null,title:'University assignment',client_name:'Sara Khan',brief:'Research report with references and final presentation.',estimated_hours:6,budget_amount:18000,advance_paid:18000,date_received:'2026-12-22',due_date:'2026-12-26',negotiation_count:2,status:'paid' as const,local_folder_path:'Desktop/work/454',local_folder_created:true,budgetpro_sync_status:'synced' as const,created_at:'',updated_at:''},
]

export function Tasks({ demo }: { demo: boolean }) {
  const live=useRealtimeTasks(); const [filter,setFilter]=useState('all')
  const [tasks,setTasks]=useState<Task[]>(demoTasks)
  const source=demo?tasks:live.data
  const filtered=source.filter(t=>filter==='all'||t.status===filter)
  const update=(task:typeof source[number],status:'completed'|'paid')=>{ if(demo) setTasks(v=>v.map(t=>t.id===task.id?{...t,status}:t)) }
  return (
    <div className="space-y-4"><header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-semibold">Tasks & Workboard</h1><p className="mt-1 text-sm text-zinc-500">{source.length} tasks across your workspace</p></div><button className="flex h-9 items-center gap-2 rounded-lg border border-zinc-800 px-3 text-xs text-zinc-400 hover:bg-zinc-900"><Paperclip size={14}/> Attach files</button></header>
      {!demo&&live.error&&<p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{live.error}</p>}
      {!demo&&live.loading&&source.length===0&&<p className="text-sm text-zinc-500">Loading tasks…</p>}
      <div className="flex flex-wrap gap-2">{['all','negotiating','received','in_progress','completed','paid'].map(f=><button key={f} onClick={()=>setFilter(f)} className={`rounded-full px-3 py-1.5 text-xs ${filter===f?'bg-violet-600 text-white':'border border-zinc-800 text-zinc-500'}`}>{f.replace('_',' ')}</button>)}</div>
      <div className="relative max-w-md"><Search size={14} className="absolute left-3 top-3 text-zinc-600"/><input placeholder="Search task or client" className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 pl-9 pr-3 text-xs outline-none"/></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{filtered.map(t=><TaskCard key={t.id} task={t} onDone={v=>update(v,'completed')} onPaid={v=>update(v,'paid')}/>)}</div>
      {!demo&&!live.loading&&!live.error&&filtered.length===0&&<p className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">No tasks match this filter.</p>}
    </div>
  )
}
