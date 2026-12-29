import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST' && request.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders })
  }

  try {
    const authorization = request.headers.get('Authorization')
    const token = authorization?.replace(/^Bearer\s+/i, '')
    if (!token) return Response.json({ error: 'Authentication required' }, { status: 401, headers: corsHeaders })

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const apiKey = Deno.env.get('BUDGETPRO_API_KEY')
    const configuredApiUrl = Deno.env.get('BUDGETPRO_API_URL')
    if (!supabaseUrl || !serviceKey || !apiKey || !configuredApiUrl) {
      return Response.json({ error: 'BudgetPro summary secrets are not configured' }, { status: 503, headers: corsHeaders })
    }

    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const { data: authData, error: authError } = await supabase.auth.getUser(token)
    if (authError || !authData.user) return Response.json({ error: 'Authentication required' }, { status: 401, headers: corsHeaders })

    let summaryUrl: URL
    try {
      summaryUrl = new URL(configuredApiUrl)
    } catch {
      return Response.json({ error: 'BUDGETPRO_API_URL must be an absolute URL' }, { status: 500, headers: corsHeaders })
    }
    summaryUrl.pathname = summaryUrl.pathname.replace(/\/+$/, '').replace(/\/tasks(?:\/.*)?$/, '/summary')
    if (!summaryUrl.pathname.endsWith('/summary')) summaryUrl.pathname = '/api/external/summary'
    summaryUrl.search = ''
    summaryUrl.hash = ''

    const response = await fetch(summaryUrl, {
      method: 'GET',
      headers: { 'x-api-key': apiKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    })
    const result = await response.json().catch(() => null)
    if (!response.ok) {
      console.error('BudgetPro summary request failed with status', response.status)
      return Response.json({ error: `BudgetPro summary request failed (${response.status})` }, { status: 502, headers: corsHeaders })
    }
    if (!result || typeof result.total_balance !== 'number' || !Array.isArray(result.balance_trend)) {
      return Response.json({ error: 'BudgetPro summary response is missing required fields' }, { status: 502, headers: corsHeaders })
    }
    return Response.json(result, { headers: { ...corsHeaders, 'Cache-Control': 'private, max-age=30' } })
  } catch (error) {
    console.error('BudgetPro summary proxy failed:', error instanceof Error ? error.message : 'Unknown error')
    return Response.json({ error: 'Could not load BudgetPro finance summary' }, { status: 502, headers: corsHeaders })
  }
})
