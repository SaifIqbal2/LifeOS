import { useState } from 'react'
import { Plus, Send } from 'lucide-react'
import { DeviceStatusBadge } from '../components/DeviceStatusBadge'
import { useRealtimeDevices } from '../hooks/useRealtime'

export function Devices({ demo }: { demo:boolean }) {
  const live=useRealtimeDevices()
  const [show,setShow]=useState(false)
  const demoDevices=[{id:'1',name:'Saif’s Phone',device_type:'phone' as const,capabilities:['notifications','wa_reply','share_intent'],status:'online' as const,last_seen_at:'',device_token_hash:null,metadata:{},created_at:''},{id:'2',name:'Work Laptop',device_type:'laptop' as const,capabilities:['fs_folders','download_task_files'],status:'online' as const,last_seen_at:'',device_token_hash:null,metadata:{},created_at:''},{id:'3',name:'Smartwatch',device_type:'watch' as const,capabilities:['haptics','notifications'],status:'offline' as const,last_seen_at:'',device_token_hash:null,metadata:{},created_at:''}]
  const devices=demo?demoDevices:live.data
  return (
    <div className="space-y-5"><header className="flex items-center justify-between"><div><h1 className="text-xl font-semibold">Devices & Apps</h1><p className="mt-1 text-sm text-zinc-500">Manage connected channels and device commands.</p></div><button onClick={()=>setShow(true)} className="flex h-9 items-center gap-2 rounded-lg bg-violet-600 px-3 text-xs"><Plus size={14}/>Add device</button></header>
      {show&&<div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4"><div className="flex items-center justify-between"><div><h2 className="text-sm">New device token</h2><p className="mt-1 text-xs text-zinc-500">Copy this one-time token into the device setup app.</p></div><button onClick={()=>setShow(false)} className="text-xs text-zinc-500">Close</button></div><code className="mt-3 block rounded-lg bg-zinc-950 p-3 text-xs text-violet-300">lifeos_••••••••••••••••••••</code></div>}
      {!demo&&live.error&&<p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{live.error}</p>}
      {!demo&&live.loading&&devices.length===0&&<p className="text-sm text-zinc-500">Loading devices…</p>}
      {!demo&&!live.loading&&!live.error&&devices.length===0&&<p className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">No devices are registered yet.</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{devices.map(d=><div key={d.id} className="rounded-xl border border-zinc-800 bg-zinc-900/35 p-4"><div className="flex items-start justify-between"><div><h2 className="text-sm font-medium">{d.name}</h2><p className="mt-1 text-xs capitalize text-zinc-500">{d.device_type}</p></div><DeviceStatusBadge device={d}/></div><div className="mt-4 flex flex-wrap gap-1">{(d.capabilities as string[]).map(c=><span key={c} className="rounded-md bg-zinc-800 px-2 py-1 text-[10px] text-zinc-400">{c}</span>)}</div><button className="mt-4 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 text-xs text-zinc-400 hover:border-violet-500/40 hover:text-violet-300"><Send size={13}/>Send test command</button></div>)}</div>
      <section className="rounded-xl border border-zinc-800 p-4"><h2 className="text-sm font-medium">App channels</h2><div className="mt-4 grid gap-2 md:grid-cols-2">{['WhatsApp','Telegram','Email','Instagram'].map((channel,i)=><label key={channel} className="flex items-center justify-between rounded-lg border border-zinc-800 px-3 py-3 text-sm"><span>{channel}</span><input type="checkbox" defaultChecked={i===0} className="accent-violet-600"/></label>)}</div></section>
    </div>
  )
}
