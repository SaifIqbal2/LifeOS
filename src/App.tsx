import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Sidebar } from './components/Sidebar'
import { supabase } from './lib/supabase'
import { Dashboard } from './pages/Dashboard'
import { Inbox } from './pages/Inbox'
import { Tasks } from './pages/Tasks'
import { Schedule } from './pages/Schedule'
import { Devices } from './pages/Devices'
import { Settings } from './pages/Settings'
import { Login } from './pages/Login'

export default function App() {
  const [demo,setDemo]=useState(() => sessionStorage.getItem('lifeos-demo') === 'true')
  const [session,setSession]=useState<unknown>(demo ? {} : null)
  const [loading,setLoading]=useState(!demo && Boolean(supabase))

  useEffect(()=>{
    if (!supabase || demo) return
    void supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false)})
    const { data:{subscription} }=supabase.auth.onAuthStateChange((_event,next)=>setSession(next))
    return ()=>subscription.unsubscribe()
  },[demo])

  const enterDemo=()=>{sessionStorage.setItem('lifeos-demo','true');setDemo(true);setSession({})}
  const signOut=async()=>{if(supabase)await supabase.auth.signOut();sessionStorage.removeItem('lifeos-demo');setDemo(false);setSession(null)}
  if(loading)return <main className="grid min-h-screen place-items-center bg-[#09090b] text-sm text-zinc-500">Loading LifeOS…</main>
  if(!session&&!demo)return <Login onDemo={enterDemo}/>

  return <BrowserRouter><div className="min-h-screen bg-[#09090b]"><Sidebar onSignOut={signOut}/><main className="ml-[248px] min-h-screen px-6 py-6 max-lg:ml-0 max-lg:px-4 max-lg:pb-20"><Routes><Route path="/" element={<Dashboard demo={demo}/>}/><Route path="/inbox" element={<Inbox demo={demo}/>}/><Route path="/tasks" element={<Tasks demo={demo}/>}/><Route path="/schedule" element={<Schedule demo={demo}/>}/><Route path="/devices" element={<Devices demo={demo}/>}/><Route path="/settings" element={<Settings/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></main></div></BrowserRouter>
}
