import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { callGemini } from '../_shared/gemini.ts'

const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-device-token' }

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const token = request.headers.get('x-device-token')
    if (!token) return new Response(JSON.stringify({ error: 'Missing device token' }), { status: 401, headers: corsHeaders })
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
    const tokenHash = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('')
    const { data: device, error: deviceError } = await supabase.from('devices').select('*').eq('device_token_hash', tokenHash).maybeSingle()
    if (deviceError || !device) return new Response(JSON.stringify({ error: 'Invalid device token' }), { status: 401, headers: corsHeaders })
    await supabase.from('devices').update({ status: 'online', last_seen_at: new Date().toISOString() }).eq('id', device.id)

    const body = await request.json()
    const channelKey = body.channel_key ?? 'whatsapp'
    const handle = body.handle?.trim()
    const content = body.content?.trim()
    if (!handle || !content) return new Response(JSON.stringify({ error: 'handle and content are required' }), { status: 400, headers: corsHeaders })

    let { data: contact } = await supabase.from('contacts').select('*').eq('handle', handle).eq('channel_key', channelKey).maybeSingle()
    if (!contact) {
      const { data: created, error } = await supabase.from('contacts').insert({ name: body.name ?? handle, handle, channel_key: channelKey }).select('*').single()
      if (error) throw error
      contact = created
    }
    await supabase.from('messages').insert({ contact_id: contact.id, channel_key: channelKey, direction: 'in', message_type: body.message_type ?? 'text', content, media_url: body.media_url ?? null, handled_by: 'system', metadata: body.metadata ?? {} })

    const { data: settings } = await supabase.from('profiles').select('*').limit(1).maybeSingle()
    const ownerPrompt = settings?.reply_style_prompt ?? 'Reply concisely and professionally.'
    const classifierText = await callGemini(
      'Classify the message and return only valid JSON.',
      `Settings: ${JSON.stringify(settings)}. Contact type: ${contact.contact_type}. Message: ${content}. Return {"classification":"friend|normal|client|ignored","intent":"general|assignment|file|brief|negotiation|confirmation","confidence":0.0-1.0,"estimated_hours":null,"budget_amount":null,"due_date":null,"brief_paragraph":null,"reply":null}`,
      true,
    )
    let classified: any = {}
    try { classified = JSON.parse(classifierText) } catch { classified = { classification: 'unknown', intent: 'general', confidence: 0.2 } }
    const confidence = Number(classified.confidence ?? 0)

    if (contact.contact_type === 'friend' || classified.classification === 'friend') {
      if (confidence < 0.75 || !classified.reply) {
        await supabase.from('messages').update({ needs_attention: true, confidence_score: confidence }).eq('contact_id', contact.id).eq('content', content)
        await supabase.from('device_commands').insert({ device_id: device.id, command_type: 'watch_notify', payload: { title: 'Needs reply', contact_id: contact.id, message: content }, status: 'pending' })
        return new Response(JSON.stringify({ status: 'attention', confidence }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      }
      await sendReply(supabase, device.id, contact.id, channelKey, classified.reply, 'ai', confidence)
      return new Response(JSON.stringify({ status: 'replied', reply: classified.reply }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    if (contact.contact_type === 'client' || classified.classification === 'client') {
      if (classified.intent === 'brief' && classified.brief_paragraph) {
        await sendReply(supabase, device.id, contact.id, channelKey, classified.brief_paragraph, 'ai', confidence)
      } else if (classified.intent === 'negotiation') {
        const discount = Math.min(settings?.max_discount_percent ?? 15, 15)
        const extensionDays = settings?.default_extension_days ?? 2
        const due = new Date(); due.setDate(due.getDate() + extensionDays)
        const reply = `I can offer a ${discount}% maximum discount and extend the delivery by ${extensionDays} days.`
        await sendReply(supabase, device.id, contact.id, channelKey, reply, 'ai', confidence)
      } else if (classified.intent === 'confirmation') {
        const { data: maxTask } = await supabase.from('tasks').select('task_number').order('task_number', { ascending: false }).limit(1).maybeSingle()
        const taskNumber = (maxTask?.task_number ?? 455) + 1
        const { data: task, error } = await supabase.from('tasks').insert({
          task_number: taskNumber, contact_id: contact.id, title: classified.title ?? `Task ${taskNumber}`,
          client_name: contact.name, brief: classified.brief_paragraph ?? content,
          estimated_hours: classified.estimated_hours ?? null, budget_amount: classified.budget_amount ?? null,
          due_date: classified.due_date ?? null, status: 'received', local_folder_path: `Desktop/work/${taskNumber}`,
          local_folder_created: false,
        }).select('*').single()
        if (error) throw error
        await supabase.from('messages').update({ handled_by: 'ai', confidence_score: confidence }).eq('contact_id', contact.id).eq('content', content)
        await supabase.from('device_commands').insert([
          { device_id: device.id, command_type: 'create_task_folder', payload: { task_number: taskNumber, path: task.local_folder_path }, status: 'pending' },
          { device_id: device.id, command_type: 'download_task_files', payload: { task_id: task.id, task_number: taskNumber }, status: 'pending' },
        ])
        await scheduleTask(supabase, task)
        await supabase.functions.invoke('sync-budgetpro', { body: { action: 'create', task } })
        await sendReply(supabase, device.id, contact.id, channelKey, 'Confirmed. Your task is added and the work folder is being prepared.', 'ai', confidence)
      } else {
        const reply = classified.reply ?? await callGemini(ownerPrompt, `Answer this client concisely, and only provide time/budget if it is an assignment: ${content}`)
        await sendReply(supabase, device.id, contact.id, channelKey, reply, 'ai', confidence)
      }
      return new Response(JSON.stringify({ status: 'handled', intent: classified.intent }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    await supabase.from('messages').update({ needs_attention: true, confidence_score: confidence }).eq('contact_id', contact.id).eq('content', content)
    return new Response(JSON.stringify({ status: 'attention', confidence }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})

async function sendReply(supabase: any, deviceId: string, contactId: string, channelKey: string, reply: string, handledBy: 'ai'|'manual', confidence: number) {
  await supabase.from('messages').insert({ contact_id: contactId, channel_key: channelKey, direction: 'out', message_type: 'text', content: reply, handled_by: handledBy, confidence_score: confidence })
  await supabase.from('device_commands').insert({ device_id: deviceId, command_type: 'send_wa_text', payload: { contact_id: contactId, text: reply }, status: 'pending' })
}

async function scheduleTask(supabase: any, task: any) {
  const hours = Number(task.estimated_hours ?? 2)
  const startDate = task.due_date ? new Date(task.due_date) : new Date()
  startDate.setDate(startDate.getDate() - Math.ceil(hours / 3))
  await supabase.from('schedule_blocks').insert({
    task_id: task.id, title: `Task #${task.task_number}`, block_date: startDate.toISOString().slice(0, 10),
    start_time: '10:00', end_time: `${String(10 + Math.min(hours, 4)).padStart(2, '0')}:00`,
    block_type: 'work', status: 'planned', notes: 'Created automatically after client confirmation',
  })
}
