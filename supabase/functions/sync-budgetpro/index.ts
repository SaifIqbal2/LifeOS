import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' } })
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const body = await request.json()
    const taskId = body.task_id
    let task = body.task
    if (!task && taskId) {
      const { data } = await supabase.from('tasks').select('*').eq('id', taskId).maybeSingle()
      task = data
    }
    if (!task) return new Response(JSON.stringify({ error: 'task is required' }), { status: 400 })
    const { data: settings } = await supabase.from('profiles').select('budgetpro_sync_enabled,budgetpro_api_url').limit(1).maybeSingle()
    const configuredUrl = settings?.budgetpro_api_url ?? Deno.env.get('BUDGETPRO_API_URL')
    if (!settings?.budgetpro_sync_enabled && !Deno.env.get('BUDGETPRO_API_URL')) {
      await supabase.from('tasks').update({ budgetpro_sync_status: 'pending' }).eq('id', task.id)
      return new Response(JSON.stringify({ synced: false, reason: 'BudgetPro sync is not enabled' }), { headers: { 'Content-Type': 'application/json' } })
    }
    if (!configuredUrl) return new Response(JSON.stringify({ synced: false, reason: 'BudgetPro URL is not configured' }), { headers: { 'Content-Type': 'application/json' } })
    const apiKey = Deno.env.get('BUDGETPRO_API_KEY')
    const action = body.action ?? (task.status === 'paid' || task.status === 'completed' ? 'update' : 'create')
    const target = action === 'create' ? configuredUrl : `${configuredUrl.replace(/\/$/, '')}/${encodeURIComponent(task.budgetpro_task_id ?? task.id)}`
    const response = await fetch(target, {
      method: action === 'create' ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
      body: JSON.stringify(action === 'create' ? task : { status: task.status, completed: task.status === 'completed', paid: task.status === 'paid' }),
    })
    if (!response.ok) throw new Error(`BudgetPro returned ${response.status}`)
    const external = await response.json().catch(() => ({}))
    await supabase.from('tasks').update({ budgetpro_sync_status: 'synced', budgetpro_task_id: external.id?.toString() ?? task.budgetpro_task_id }).eq('id', task.id)
    return new Response(JSON.stringify({ synced: true }), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } })
  } catch (error) {
    try {
      const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
      const body = await request.clone().json()
      if (body.task_id) await supabase.from('tasks').update({ budgetpro_sync_status: 'failed' }).eq('id', body.task_id)
    } catch { /* sync failures must not break the app */ }
    return new Response(JSON.stringify({ synced: false, error: error instanceof Error ? error.message : 'BudgetPro unavailable' }), { status: 202, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } })
  }
})
