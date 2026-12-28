import type { Device, Json } from '../types/database'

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
