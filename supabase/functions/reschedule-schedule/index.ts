import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { callGemini } from '../_shared/gemini.ts'

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' } })
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const body = await request.json()
    if (!body.request) return new Response(JSON.stringify({ error: 'request is required' }), { status: 400 })
    const [{ data: settings }, { data: blocks }, { data: tasks }] = await Promise.all([
      supabase.from('profiles').select('*').limit(1).maybeSingle(),
      supabase.from('schedule_blocks').select('*').order('block_date').order('start_time'),
      supabase.from('tasks').select('*').in('status', ['received', 'in_progress', 'negotiating']).order('due_date'),
    ])
    const instruction = 'You are an AI time manager. Return valid JSON only with an "updated_blocks" array. Preserve fixed routines and task deadlines unless owner instruction clearly requires a change.'
    const prompt = `Owner request: ${body.request}\nWorking hours: ${JSON.stringify(settings?.working_hours_json)}\nFixed blocks: ${JSON.stringify(settings?.fixed_blocks_json)}\nCurrent blocks: ${JSON.stringify(blocks)}\nUpcoming tasks: ${JSON.stringify(tasks)}`
    const text = await callGemini(instruction, prompt, true)
    let plan: { updated_blocks: Array<Record<string, unknown>> } = { updated_blocks: [] }
    try { plan = JSON.parse(text) } catch { throw new Error('Gemini returned invalid schedule JSON') }
    for (const block of plan.updated_blocks ?? []) {
      const record = {
        title: block.title,
        block_date: block.block_date,
        start_time: block.start_time,
        end_time: block.end_time,
        block_type: block.block_type ?? 'work',
        status: block.status ?? 'planned',
        notes: block.notes ?? null,
        task_id: block.task_id ?? null,
      }
      if (block.id) await supabase.from('schedule_blocks').update(record).eq('id', block.id)
      else await supabase.from('schedule_blocks').insert(record)
    }
    return new Response(JSON.stringify({ applied: true, updated_blocks: plan.updated_blocks }), { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } })
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), { status: 500 })
  }
})
