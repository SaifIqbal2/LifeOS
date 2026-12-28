import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getMessageTime } from '../lib/messages'
import type { Contact, Device, DeviceCommand, Message, ScheduleBlock, Task } from '../types/database'

export interface RealtimeResult<T> {
  data: T[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

function useRealtimeTable<T>(table: string, orderBy?: string, fallbackOrderBy?: string, realtime = true): RealtimeResult<T> {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState<string | null>(supabase ? null : 'Supabase is not configured.')

  const refresh = useCallback(async () => {
    const client = supabase
    if (!client) {
      setLoading(false)
      setError('Supabase is not configured.')
      return
    }
    let rows: T[] | null = null
    let queryError: { message: string; code?: string } | null = null
    try {
      const primary = client.from(table).select('*')
      const result = orderBy
        ? await primary.order(orderBy, { ascending: false }).limit(200)
        : await primary.limit(200)
      rows = result.data as T[] | null
      queryError = result.error
      if (queryError && fallbackOrderBy && ['42703', 'PGRST204'].includes(queryError.code ?? '')) {
        const fallback = await client.from(table).select('*').order(fallbackOrderBy, { ascending: false }).limit(200)
        rows = fallback.data as T[] | null
        queryError = fallback.error
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError))
      setLoading(false)
      return
    }
    if (queryError) {
      setError(queryError.message)
      setLoading(false)
      return
    }
    setError(null)
    setData((rows as T[]) ?? [])
    setLoading(false)
  }, [fallbackOrderBy, orderBy, table])

  useEffect(() => {
    const client = supabase
    if (!client) return
    void Promise.resolve().then(refresh)
    if (!realtime) return
    const channel = client
      .channel(`lifeos-${table}-live`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => { void refresh() })
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setError(`Supabase Realtime ${status.toLowerCase()} for ${table}.`)
        }
      })
    return () => { void client.removeChannel(channel) }
  }, [realtime, refresh, table])

  return { data, loading, error, refresh }
}

export function useRealtimeTasks() {
  return useRealtimeTable<Task>('tasks', 'task_number')
}

export function useRealtimeMessages(realtime = true) {
  const result = useRealtimeTable<Message>('messages', 'timestamp', 'created_at', realtime)
  const contactIdsKey = useMemo(
    () => [...new Set(result.data.map(message => message.contact_id).filter((id): id is string => Boolean(id)))].join(','),
    [result.data],
  )
  const [contacts, setContacts] = useState<Record<string, Contact>>({})
  const [contactsError, setContactsError] = useState<string | null>(null)

  useEffect(() => {
    const client = supabase
    if (!client || !contactIdsKey) return
    let active = true
    const loadContacts = async () => {
      try {
        const ids = contactIdsKey.split(',')
        const { data, error } = await client.from('contacts').select('*').in('id', ids)
        if (!active) return
        if (error) {
          setContactsError(error.message)
          return
        }
        setContactsError(null)
        setContacts(previous => ({ ...previous, ...Object.fromEntries((data ?? []).map(contact => [contact.id, contact as Contact])) }))
      } catch (error) {
        if (active) setContactsError(error instanceof Error ? error.message : String(error))
      }
    }
    void loadContacts()
    return () => { active = false }
  }, [contactIdsKey])

  const hydrated = result.data.map(message => ({
    ...message,
    contacts: message.contacts ?? (message.contact_id ? contacts[message.contact_id] : undefined),
  }))
  const sorted = hydrated.sort((a, b) =>
    Date.parse(getMessageTime(b) ?? '') - Date.parse(getMessageTime(a) ?? ''),
  )
  return { ...result, data: sorted, error: result.error ?? (contactIdsKey ? contactsError : null) }
}

export function useRealtimeDevices() {
  return useRealtimeTable<Device>('devices', 'created_at')
}

export function useRealtimeDeviceCommands() {
  return useRealtimeTable<DeviceCommand>('device_commands', 'created_at')
}

export function useRealtimeSchedule() {
  return useRealtimeTable<ScheduleBlock>('schedule_blocks', 'block_date')
}
