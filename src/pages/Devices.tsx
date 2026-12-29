import { useState } from 'react'
import { Battery, Check, Clock3, Copy, MapPin, Plus, Radio, Send, Smartphone } from 'lucide-react'
import { DeviceStatusBadge } from '../components/DeviceStatusBadge'
import { useRealtimeDeviceCommands, useRealtimeDevices } from '../hooks/useRealtime'
import { formatLastSeen, getDeviceCapabilities, getDeviceId, getDeviceName, getDeviceTelemetry, getDeviceType } from '../lib/devices'
import { supabase } from '../lib/supabase'

const demoDevices = [
  { id: '1', name: 'Saif’s Phone', device_type: 'phone', capabilities: ['notifications', 'wa_reply', 'share_intent'], status: 'online', last_seen_at: null, metadata: {} },
  { id: '2', name: 'Work Laptop', device_type: 'laptop', capabilities: ['fs_folders', 'download_task_files'], status: 'online', last_seen_at: null, metadata: {} },
  { id: '3', name: 'Smartwatch', device_type: 'watch', capabilities: ['haptics', 'notifications'], status: 'offline', last_seen_at: null, metadata: {} },
]

function makeDeviceToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return `lifeos_${Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('')}`
}

async function hashToken(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')
}

function formatCommandTime(timestamp: string) {
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleString()
}

function formatStorage(megabytes: number | undefined) {
  if (typeof megabytes !== 'number' || !Number.isFinite(megabytes) || megabytes < 0) return null
  return megabytes >= 1024 ? `${(megabytes / 1024).toFixed(1)} GB` : `${Math.round(megabytes)} MB`
}

export function Devices({ demo }: { demo: boolean }) {
  const live = useRealtimeDevices()
  const liveCommands = useRealtimeDeviceCommands()
  const [show, setShow] = useState(false)
  const [name, setName] = useState('')
  const [deviceType, setDeviceType] = useState('phone')
  const [capabilityText, setCapabilityText] = useState('notifications, wa_reply, share_intent')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [deviceToken, setDeviceToken] = useState('')
  const [copied, setCopied] = useState(false)
  const devices = demo ? demoDevices : live.data

  const createDevice = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError('')
    if (demo) {
      setFormError('Demo mode is read-only. Sign in to register a device.')
      return
    }
    if (!supabase) {
      setFormError('Supabase is not configured.')
      return
    }
    const deviceName = name.trim()
    if (!deviceName) {
      setFormError('Device name is required.')
      return
    }
    setSaving(true)
    try {
      const token = makeDeviceToken()
      const tokenHash = await hashToken(token)
      const deviceId = crypto.randomUUID()
      const capabilities = capabilityText.split(',').map(value => value.trim()).filter(Boolean)
      const metadata = { device_token_hash: tokenHash, name: deviceName, device_type: deviceType }
      let { error } = await supabase.from('devices').insert({
        device_id: deviceId,
        name: deviceName,
        device_type: deviceType,
        capabilities,
        status: 'offline',
        last_seen_at: null,
        metadata,
      })
      if (error && ['42703', 'PGRST204'].includes(error.code ?? '')) {
        const fallback = await supabase.from('devices').insert({
          device_id: deviceId,
          capabilities,
          status: 'offline',
          last_seen_at: null,
          metadata,
        })
        error = fallback.error
      }
      if (error) {
        setFormError(error.message)
        return
      }
      setDeviceToken(token)
      setName('')
      await live.refresh()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : String(error))
    } finally {
      setSaving(false)
    }
  }

  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(deviceToken)
      setCopied(true)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div><h1 className="text-xl font-semibold">Devices & Apps</h1><p className="mt-1 text-sm text-zinc-500">Manage connected channels and device commands.</p></div>
        <button onClick={() => { setShow(true); setFormError(''); setDeviceToken('') }} className="flex h-9 shrink-0 items-center gap-2 rounded-lg bg-violet-600 px-3 text-xs hover:bg-violet-500"><Plus size={14}/>Add device</button>
      </header>

      {show && <section className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
        <div className="flex items-start justify-between gap-4"><div><h2 className="text-sm font-medium">Register a device</h2><p className="mt-1 text-xs text-zinc-500">The token is shown only once. Save it in your device app.</p></div><button onClick={() => setShow(false)} className="text-xs text-zinc-500 hover:text-zinc-200">Close</button></div>
        {deviceToken ? <div className="mt-4"><label className="text-xs text-zinc-400">One-time device token</label><div className="mt-2 flex gap-2"><code className="min-w-0 flex-1 break-all rounded-lg bg-zinc-950 p-3 text-xs text-violet-300">{deviceToken}</code><button onClick={() => void copyToken()} className="flex h-10 shrink-0 items-center gap-2 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-300">{copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? 'Copied' : 'Copy'}</button></div></div>
          : <form onSubmit={createDevice} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-zinc-400">Device name<input value={name} onChange={event => setName(event.target.value)} placeholder="My Phone" className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-violet-500"/></label>
            <label className="text-xs text-zinc-400">Device type<select value={deviceType} onChange={event => setDeviceType(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-violet-500">{['phone', 'laptop', 'watch', 'iot', 'other'].map(type => <option key={type} value={type}>{type}</option>)}</select></label>
            <label className="text-xs text-zinc-400 sm:col-span-2">Capabilities, comma separated<input value={capabilityText} onChange={event => setCapabilityText(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-violet-500"/></label>
            <div className="sm:col-span-2"><button disabled={saving} className="h-10 rounded-lg bg-violet-600 px-4 text-xs font-medium text-white hover:bg-violet-500 disabled:opacity-50">{saving ? 'Registering…' : 'Register device'}</button></div>
          </form>}
        {formError && <p role="alert" className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{formError}</p>}
      </section>}

      {!demo && live.error && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{live.error}</p>}
      {!demo && live.loading && devices.length === 0 && <p className="text-sm text-zinc-500">Loading devices…</p>}
      {!demo && !live.loading && !live.error && devices.length === 0 && <p className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">No devices are registered yet.</p>}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {devices.map((device, index) => {
          const deviceId = getDeviceId(device)
          const capabilities = getDeviceCapabilities(device)
          const telemetry = getDeviceTelemetry(device)
          const battery = telemetry.battery
          const network = telemetry.network
          const location = telemetry.location
          const system = telemetry.system
          const latitude = location?.latitude
          const longitude = location?.longitude
          const hasCoordinates = typeof latitude === 'number' && typeof longitude === 'number'
          const storageTotal = formatStorage(system?.storage_total_mb)
          const storageFree = formatStorage(system?.storage_free_mb)
          const ramTotal = formatStorage(system?.ram_total_mb)
          const ramAvailable = formatStorage(system?.ram_available_mb)
          const batteryPercent = typeof battery?.percent === 'number'
            ? `${Math.min(100, Math.max(0, Math.round(battery.percent)))}%`
            : '—'
          const charging = battery?.charging === undefined ? '—' : battery.charging ? 'Charging' : 'Not charging'
          const networkLabel = [network?.type, network?.name].filter(Boolean).join(' · ') || '—'
          const locationLabel = location
            ? [location.area, location.city].filter(Boolean).join(', ')
              || (typeof latitude === 'number' && typeof longitude === 'number' ? `${latitude}, ${longitude}` : '—')
            : '—'
          const appLabel = [
            system?.app_version ? `v${system.app_version}` : null,
            system?.model,
            system?.android_version ? `Android ${system.android_version}` : null,
          ].filter(Boolean).join(' · ') || '—'
          return <div key={deviceId ?? `${getDeviceName(device)}-${index}`} className="rounded-xl border border-zinc-800 bg-zinc-900/35 p-4">
            <div className="flex items-start justify-between"><div className="min-w-0"><h2 className="truncate text-sm font-medium">{getDeviceName(device)}</h2><p className="mt-1 text-xs capitalize text-zinc-500">{getDeviceType(device)}</p></div><DeviceStatusBadge device={device}/></div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-2.5">
                <div className="flex items-center gap-1.5 text-zinc-500"><Battery size={13} className="text-emerald-300"/>Battery</div>
                <p className="mt-1 text-zinc-200">{batteryPercent}<span className="ml-1 text-zinc-500">{charging}</span></p>
                {typeof battery?.percent === 'number' && <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-800"><div className={`h-full rounded-full ${battery.percent <= 20 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${Math.min(100, Math.max(0, battery.percent))}%` }}/></div>}
              </div>
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-2.5">
                <div className="flex items-center gap-1.5 text-zinc-500"><Radio size={13} className="text-sky-300"/>Network</div>
                <p className="mt-1 break-words text-zinc-200">{networkLabel}</p>
                {network?.signal_percent !== undefined && <p className="mt-0.5 text-zinc-500">{Math.round(network.signal_percent)}% signal</p>}
              </div>
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-2.5">
                <div className="flex items-center gap-1.5 text-zinc-500"><MapPin size={13} className="text-violet-300"/>Location</div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-zinc-200"><span className="break-words">{locationLabel}</span>{hasCoordinates && <a href={`https://maps.google.com/?q=${latitude},${longitude}`} target="_blank" rel="noreferrer" className="font-medium text-violet-300 hover:text-violet-200">Map</a>}</div>
              </div>
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-2.5">
                <div className="flex items-center gap-1.5 text-zinc-500"><Smartphone size={13} className="text-zinc-400"/>App / device</div>
                <p className="mt-1 break-words text-zinc-200">{appLabel}</p>
              </div>
              <div className="col-span-2 rounded-lg border border-zinc-800/80 bg-zinc-950/40 p-2.5">
                <div className="flex items-center gap-1.5 text-zinc-500"><Clock3 size={13} className="text-amber-300"/>Last seen</div>
                <p className="mt-1 text-zinc-200">{formatLastSeen(device.last_seen_at)}</p>
              </div>
            </div>
            {(storageTotal || storageFree || ramTotal || ramAvailable) && <p className="mt-2 px-1 text-[10px] text-zinc-500">{storageTotal && `Storage ${storageFree ? `${storageFree} free / ` : ''}${storageTotal}`}{storageTotal && (ramTotal || ramAvailable) ? ' · ' : ''}{(ramTotal || ramAvailable) && `RAM ${ramAvailable ? `${ramAvailable} available / ` : ''}${ramTotal ?? ''}`}</p>}
            <div className="mt-4 flex flex-wrap gap-1">{capabilities.map(capability => <span key={capability} className="rounded-md bg-zinc-800 px-2 py-1 text-[10px] text-zinc-400">{capability}</span>)}</div>
            <button disabled={!deviceId} className="mt-4 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 text-xs text-zinc-400 hover:border-violet-500/40 hover:text-violet-300 disabled:opacity-40"><Send size={13}/>Send test command</button>
          </div>
        })}
      </div>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/25 p-4">
        <div className="mb-4"><h2 className="text-sm font-medium">Recent device commands</h2><p className="mt-1 text-xs text-zinc-500">Latest queue activity for connected devices.</p></div>
        {!demo && liveCommands.error ? <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{liveCommands.error}</p>
          : !demo && liveCommands.loading && liveCommands.data.length === 0 ? <p className="text-sm text-zinc-500">Loading device commands…</p>
            : liveCommands.data.length > 0 ? <div className="space-y-2">{liveCommands.data.slice(0, 8).map(command => {
              const device = devices.find(item => getDeviceId(item) === command.device_id)
              return <div key={command.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800/80 px-3 py-2.5">
                <div><p className="text-xs font-medium text-zinc-200">{command.command_type.replaceAll('_', ' ')}</p><p className="mt-1 text-[10px] text-zinc-500">{device ? getDeviceName(device) : command.device_id} · {formatCommandTime(command.created_at)}</p></div>
                <span className={`rounded-md px-2 py-1 text-[10px] ${command.status === 'executed' ? 'bg-emerald-500/10 text-emerald-400' : command.status === 'failed' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'}`}>{command.status}</span>
                {command.error_message && <p className="basis-full text-xs text-red-300">{command.error_message}</p>}
              </div>
            })}</div>
              : <p className="text-sm text-zinc-500">No device commands have been queued.</p>}
      </section>

      <section className="rounded-xl border border-zinc-800 p-4"><h2 className="text-sm font-medium">App channels</h2><div className="mt-4 grid gap-2 md:grid-cols-2">{['WhatsApp', 'Telegram', 'Email', 'Instagram'].map((channel, index) => <label key={channel} className="flex items-center justify-between rounded-lg border border-zinc-800 px-3 py-3 text-sm"><span>{channel}</span><input type="checkbox" defaultChecked={index === 0} className="accent-violet-600"/></label>)}</div></section>
    </div>
  )
}
