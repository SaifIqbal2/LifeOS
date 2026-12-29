import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-device-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
}

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function boundedText(value: unknown, field: string, maximum = 100): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string' || value.length > maximum) throw new Error(`${field} must be a string of at most ${maximum} characters`)
  return value.trim()
}

function boundedNumber(value: unknown, field: string, minimum: number, maximum: number): number | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum) {
    throw new Error(`${field} must be a number from ${minimum} to ${maximum}`)
  }
  return value
}

function buildTelemetry(input: unknown): JsonRecord {
  if (!isRecord(input)) throw new Error('telemetry must be a JSON object')
  const telemetry: JsonRecord = {}
  if (input.battery !== undefined) {
    if (!isRecord(input.battery)) throw new Error('battery must be a JSON object')
    if (input.battery.charging !== undefined && typeof input.battery.charging !== 'boolean') {
      throw new Error('battery.charging must be a boolean')
    }
    telemetry.battery = {
      percent: boundedNumber(input.battery.percent, 'battery.percent', 0, 100),
      charging: input.battery.charging,
    }
  }
  if (input.network !== undefined) {
    if (!isRecord(input.network)) throw new Error('network must be a JSON object')
    if (input.network.online !== undefined && typeof input.network.online !== 'boolean') {
      throw new Error('network.online must be a boolean')
    }
    telemetry.network = {
      type: boundedText(input.network.type, 'network.type', 40),
      name: boundedText(input.network.name, 'network.name', 120),
      signal_percent: boundedNumber(input.network.signal_percent, 'network.signal_percent', 0, 100),
      online: input.network.online,
    }
  }
  if (input.location !== undefined) {
    if (!isRecord(input.location)) throw new Error('location must be a JSON object')
    telemetry.location = {
      latitude: boundedNumber(input.location.latitude, 'location.latitude', -90, 90),
      longitude: boundedNumber(input.location.longitude, 'location.longitude', -180, 180),
      city: boundedText(input.location.city, 'location.city', 120),
      area: boundedText(input.location.area, 'location.area', 120),
    }
  }
  if (input.system !== undefined) {
    if (!isRecord(input.system)) throw new Error('system must be a JSON object')
    telemetry.system = {
      model: boundedText(input.system.model, 'system.model', 120),
      android_version: boundedText(input.system.android_version, 'system.android_version', 40),
      app_version: boundedText(input.system.app_version, 'system.app_version', 40),
      storage_total_mb: boundedNumber(input.system.storage_total_mb, 'system.storage_total_mb', 0, 10000000),
      storage_free_mb: boundedNumber(input.system.storage_free_mb, 'system.storage_free_mb', 0, 10000000),
      ram_total_mb: boundedNumber(input.system.ram_total_mb, 'system.ram_total_mb', 0, 10000000),
      ram_available_mb: boundedNumber(input.system.ram_available_mb, 'system.ram_available_mb', 0, 10000000),
    }
  }
  return telemetry
}

function constantTimeEqual(left: string, right: string): boolean {
  let difference = left.length ^ right.length
  const length = Math.max(left.length, right.length)
  for (let index = 0; index < length; index += 1) {
    difference |= (left.charCodeAt(index % Math.max(left.length, 1)) || 0)
      ^ (right.charCodeAt(index % Math.max(right.length, 1)) || 0)
  }
  return difference === 0
}

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders })

  try {
    const token = request.headers.get('x-device-token')
    if (!token) return Response.json({ error: 'Missing device token' }, { status: 401, headers: corsHeaders })
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return Response.json({ error: 'Request body must be valid JSON' }, { status: 400, headers: corsHeaders })
    }
    if (!isRecord(body)) return Response.json({ error: 'Request body must be a JSON object' }, { status: 400, headers: corsHeaders })
    const telemetry = body.telemetry === undefined ? {} : buildTelemetry(body.telemetry)
    const tokenHash = await hashToken(token)
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: devices, error: deviceError } = await supabase.from('devices').select('*')
    if (deviceError) throw deviceError
    const device = devices?.find(candidate =>
      (typeof candidate.device_token_hash === 'string' && constantTimeEqual(candidate.device_token_hash, tokenHash))
      || (typeof candidate.metadata?.device_token_hash === 'string' && constantTimeEqual(candidate.metadata.device_token_hash, tokenHash)),
    )
    if (!device) return Response.json({ error: 'Invalid device token' }, { status: 401, headers: corsHeaders })
    const deviceId = device.device_id ?? device.id
    if (!deviceId) throw new Error('Registered device has no device_id or id')
    const deviceIdColumn = device.device_id ? 'device_id' : 'id'
    const metadata = isRecord(device.metadata) ? device.metadata : {}
    const updatedMetadata = { ...metadata, telemetry: { ...(isRecord(metadata.telemetry) ? metadata.telemetry : {}), ...telemetry } }
    const heartbeatAt = new Date().toISOString()
    const { error: updateError } = await supabase.from('devices')
      .update({ status: 'online', last_seen_at: heartbeatAt, metadata: updatedMetadata })
      .eq(deviceIdColumn, deviceId)
    if (updateError) throw updateError
    return Response.json({ ok: true, device_id: deviceId, last_seen_at: heartbeatAt }, { headers: corsHeaders })
  } catch (error) {
    console.error('Device heartbeat failed:', error instanceof Error ? error.message : 'Unknown error')
    return Response.json({ error: error instanceof Error ? error.message : 'Device heartbeat failed' }, { status: 500, headers: corsHeaders })
  }
})
