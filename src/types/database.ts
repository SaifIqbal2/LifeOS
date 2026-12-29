export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Profile {
  id: string
  owner_name: string
  estimator_system_prompt: string
  reply_style_prompt: string
  max_discount_percent: number
  default_extension_days: number
  working_hours_json: Json
  fixed_blocks_json: Json
  budgetpro_sync_enabled: boolean
  budgetpro_api_url: string | null
  updated_at: string
}

export interface Device {
  id?: string
  device_id?: string | null
  name?: string | null
  device_type?: string | null
  capabilities?: Json
  status?: 'online' | 'offline' | string | null
  last_seen_at?: string | null
  device_token_hash?: string | null
  metadata?: Json
  created_at?: string
}

export interface DeviceTelemetry {
  battery?: { percent?: number; charging?: boolean }
  network?: { type?: string; name?: string; signal_percent?: number; online?: boolean }
  location?: { latitude?: number; longitude?: number; city?: string; area?: string }
  system?: {
    model?: string
    android_version?: string
    app_version?: string
    storage_total_mb?: number
    storage_free_mb?: number
    ram_total_mb?: number
    ram_available_mb?: number
  }
}

export interface DeviceCommand {
  id: string
  device_id: string
  command_type: string
  payload: Json
  status: 'pending' | 'sent' | 'executed' | 'failed'
  result: Json
  error_message?: string | null
  created_at: string
  updated_at?: string
}

export interface Channel { id: string; key: string; label: string; is_enabled: boolean; config: Json }
export interface Contact {
  id: string
  name: string
  handle: string
  channel_key: string
  contact_type: 'friend' | 'client' | 'ignored' | 'unknown'
  notes: string | null
  auto_reply_enabled: boolean
  created_at: string
}
export interface Message {
  id: string
  contact_id?: string | null
  device_id?: string | null
  sender_name?: string | null
  channel_key: string
  direction?: string | null
  message_type: 'text' | 'voice' | 'document' | 'image'
  content: string
  media_url: string | null
  handled_by?: 'ai' | 'manual' | 'system' | null
  confidence_score: number | null
  needs_attention?: boolean | null
  is_read?: boolean | null
  metadata?: Json
  is_group?: boolean
  timestamp?: string | null
  created_at?: string | null
  contacts?: Contact
}
export interface Task {
  id: string
  task_number: number
  budgetpro_task_id: string | null
  contact_id: string | null
  title: string
  client_name: string
  brief: string | null
  estimated_hours: number | null
  budget_amount: number | null
  advance_paid: number
  date_received: string
  due_date: string | null
  negotiation_count: number
  status: 'negotiating' | 'received' | 'in_progress' | 'completed' | 'paid'
  local_folder_path: string | null
  local_folder_created: boolean
  budgetpro_sync_status: 'pending' | 'synced' | 'failed'
  created_at: string
  updated_at: string
}
export interface TaskFile {
  id: string
  task_id: string
  file_name: string
  storage_path: string
  public_url: string | null
  uploaded_by: 'client' | 'owner'
  created_at: string
}
export interface ScheduleBlock {
  id: string
  task_id: string | null
  title: string
  block_date: string
  start_time: string
  end_time: string
  block_type: 'work' | 'routine' | 'personal' | 'blocked'
  status: 'planned' | 'done' | 'shifted'
  notes: string | null
}

export interface DailyHabit {
  id: string
  user_id: string
  habit_date: string
  workout_done: boolean
  hydration_done: boolean
  study_done: boolean
  updated_at: string
}
