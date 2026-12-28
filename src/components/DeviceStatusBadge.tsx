import type { Device } from '../types/database'
export function DeviceStatusBadge({ device }: { device: Device }) {
  return <span className={`inline-flex items-center gap-1.5 text-xs ${device.status === 'online' ? 'text-emerald-400' : 'text-zinc-500'}`}><span className={`h-2 w-2 rounded-full ${device.status === 'online' ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-zinc-600'}`}/>{device.status}</span>
}
