import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Device, Message, ScheduleBlock, Task } from '../types/database'

export function useRealtimeTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  useEffect(() => {
    const client = supabase
    if (!client) return
    const load = async () => {
      const { data } = await client.from('tasks').select('*').order('task_number', { ascending: false })
      setTasks((data as Task[]) ?? [])
    }
    void load()
    const channel = client.channel('tasks-live').on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, load).subscribe()
    return () => { void client.removeChannel(channel) }
  }, [])
  return tasks
}

export function useRealtimeMessages() {
  const [messages, setMessages] = useState<Message[]>([])
  useEffect(() => {
    const client = supabase
    if (!client) return
    const load = async () => {
      const { data } = await client.from('messages').select('*, contacts(*)').order('created_at', { ascending: false }).limit(100)
      setMessages((data as unknown as Message[]) ?? [])
    }
    void load()
    const channel = client.channel('messages-live').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, load).subscribe()
    return () => { void client.removeChannel(channel) }
  }, [])
  return messages
}

export function useRealtimeDevices() {
  const [devices, setDevices] = useState<Device[]>([])
  useEffect(() => {
    const client = supabase
    if (!client) return
    const load = async () => {
      const { data } = await client.from('devices').select('*').order('created_at', { ascending: true })
      setDevices((data as Device[]) ?? [])
    }
    void load()
    const channel = client.channel('devices-live').on('postgres_changes', { event: '*', schema: 'public', table: 'devices' }, load).subscribe()
    return () => { void client.removeChannel(channel) }
  }, [])
  return devices
}

export function useRealtimeSchedule() {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([])
  useEffect(() => {
    const client = supabase
    if (!client) return
    const load = async () => {
      const { data } = await client.from('schedule_blocks').select('*').order('block_date').order('start_time')
      setBlocks((data as ScheduleBlock[]) ?? [])
    }
    void load()
    const channel = client.channel('schedule-live').on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_blocks' }, load).subscribe()
    return () => { void client.removeChannel(channel) }
  }, [])
  return blocks
}
