import type { Device, DeviceTelemetry, Json } from '../types/database'

export function getDeviceId(device: Device): string | null {
  return device.device_id ?? device.id ?? null
}

export function getDeviceCapabilities(device: Device): string[] {
  const capabilities: Json | undefined = device.capabilities
  return Array.isArray(capabilities)
    ? capabilities.filter((capability): capability is string => typeof capability === 'string')
    : []
}

export function getDeviceName(device: Device): string {
  if (device.name) return device.name
  if (device.device_id) return device.device_id
  if (device.id) return device.id
  return 'Unnamed device'
}

export function getDeviceType(device: Device): string {
  if (device.device_type) return device.device_type
  const metadata = device.metadata
  if (metadata && !Array.isArray(metadata) && typeof metadata === 'object' && typeof metadata.device_type === 'string') {
    return metadata.device_type
  }
  const capabilities = getDeviceCapabilities(device)
  if (capabilities.includes('wa_reply')) return 'phone'
  if (capabilities.includes('fs_folders')) return 'laptop'
  if (capabilities.includes('haptics')) return 'watch'
  return 'other'
}

export function isOnlinePhone(device: Device): boolean {
  if (device.status !== 'online') return false
  if (device.device_type === 'phone') return true
  return !device.device_type && getDeviceCapabilities(device).includes('wa_reply')
}

function isJsonRecord(value: Json | undefined): value is { [key: string]: Json | undefined } {
  return value !== undefined && value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function getDeviceTelemetry(device: Device): DeviceTelemetry {
  const metadata = device.metadata
  if (!isJsonRecord(metadata)) return {}
  const nested = isJsonRecord(metadata.telemetry) ? metadata.telemetry : {}
  const get = (key: string) => nested[key] ?? metadata[key]
  const rawBattery = get('battery')
  const battery = isJsonRecord(rawBattery) ? rawBattery : {}
  const rawNetwork = get('network')
  const network = isJsonRecord(rawNetwork) ? rawNetwork : {}
  const rawLocation = get('location')
  const location = isJsonRecord(rawLocation)
    ? rawLocation
    : typeof rawLocation === 'string'
      ? { area: rawLocation }
      : {}
  const rawSystem = get('system')
  const system = isJsonRecord(rawSystem) ? rawSystem : {}
  const number = (value: Json | undefined) => typeof value === 'number' ? value : undefined
  const text = (value: Json | undefined) => typeof value === 'string' ? value : undefined

  const batteryPercent = number(battery.percent) ?? number(get('battery_level'))
  const rawCharging = get('is_charging')
  const charging = typeof battery.charging === 'boolean'
    ? battery.charging
    : typeof rawCharging === 'boolean' ? rawCharging : undefined
  const networkType = text(network.type) ?? text(get('network_type'))
  const networkName = text(network.name) ?? text(get('wifi_ssid'))
  const appVersion = text(system.app_version) ?? text(get('app_version'))

  return {
    battery: batteryPercent !== undefined || charging !== undefined
      ? { percent: batteryPercent, charging }
      : undefined,
    network: networkType || networkName || number(network.signal_percent) !== undefined || typeof network.online === 'boolean'
      ? {
          type: networkType,
          name: networkName,
          signal_percent: number(network.signal_percent),
          online: typeof network.online === 'boolean' ? network.online : undefined,
        }
      : undefined,
    location: text(location.area) || text(location.city) || number(location.latitude) !== undefined || number(location.longitude) !== undefined
      ? {
          latitude: number(location.latitude),
          longitude: number(location.longitude),
          city: text(location.city),
          area: text(location.area),
        }
      : undefined,
    system: text(system.model) || text(system.android_version) || appVersion
      || number(system.storage_total_mb) !== undefined || number(system.storage_free_mb) !== undefined
      || number(system.ram_total_mb) !== undefined || number(system.ram_available_mb) !== undefined
      ? {
          model: text(system.model),
          android_version: text(system.android_version),
          app_version: appVersion,
          storage_total_mb: number(system.storage_total_mb),
          storage_free_mb: number(system.storage_free_mb),
          ram_total_mb: number(system.ram_total_mb),
          ram_available_mb: number(system.ram_available_mb),
        }
      : undefined,
  }
}

export function formatLastSeen(value: string | null | undefined): string {
  if (!value) return 'No heartbeat yet'
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) return 'Last seen unavailable'
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`
  return `${Math.floor(seconds / 86400)} days ago`
}
