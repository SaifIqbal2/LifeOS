import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const body = await request.json()
    if (!body.contact_id) return jsonResponse({ error: 'contact_id is required' }, 400)
    const { data: contact, error: contactError } = await supabase.from('contacts').select('*').eq('id', body.contact_id).single()
    if (contactError) throw contactError
    const { data: devices, error: devicesError } = await supabase.from('devices').select('*').eq('status', 'online')
    if (devicesError) throw devicesError
    const phone = devices?.find((device: any) =>
      device.device_type === 'phone'
      || (!device.device_type && Array.isArray(device.capabilities) && device.capabilities.includes('wa_reply')),
    )
    if (!phone) return jsonResponse({ error: 'No active phone device' }, 409)
    const phoneId = phone.device_id ?? phone.id
    if (!phoneId) throw new Error('Active phone has no device_id or id')

    let mediaUrl: string | null = null
    let messageType = body.message_type ?? 'text'
    if (body.file_base64 && body.file_name) {
      const bytes = Uint8Array.from(atob(body.file_base64), c => c.charCodeAt(0))
      const path = `${body.contact_id}/${crypto.randomUUID()}-${body.file_name}`
      const bucket = 'lifeos-media'
      const { error: uploadError } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: body.file_type ?? 'application/octet-stream' })
      if (uploadError) throw uploadError
      const signed = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 7)
      if (signed.error) throw signed.error
      mediaUrl = signed.data.signedUrl
      messageType = body.message_type ?? (body.file_type?.startsWith('audio/') ? 'voice' : 'document')
    }
    const { error: messageError } = await supabase.from('messages').insert({
      contact_id: contact.id, channel_key: contact.channel_key, direction: 'out',
      message_type: messageType, content: body.text ?? body.file_name ?? '',
      media_url: mediaUrl, handled_by: 'manual', needs_attention: false, is_read: true,
    })
    if (messageError) throw messageError
    const commandType = messageType === 'text' ? 'send_wa_text' : 'prompt_share_media'
    const { error: commandError } = await supabase.from('device_commands').insert({ device_id: phoneId, command_type: commandType, payload: { contact_id: contact.id, text: body.text, media_url: mediaUrl, file_name: body.file_name }, status: 'pending' })
    if (commandError) throw commandError
    await supabase.from('contacts').update({ auto_reply_enabled: false }).eq('id', contact.id)
    await supabase.from('messages').update({ needs_attention: false }).eq('contact_id', contact.id)
    return jsonResponse({ sent: true, media_url: mediaUrl })
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : 'Unknown error' }, 500)
  }
})
