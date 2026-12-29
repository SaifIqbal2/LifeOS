import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, BriefcaseBusiness, MessageCircle, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import { ChatComposer } from '../components/ChatComposer'
import { useRealtimeDevices, useRealtimeMessages } from '../hooks/useRealtime'
import { getDeviceId, isOnlinePhone } from '../lib/devices'
import { supabase } from '../lib/supabase'
import { formatMessageTime, getChannelKey, getChannelLabel, getConversationKey, getSenderName, groupConversations, isOutgoingMessage } from '../lib/messages'
import type { Message } from '../types/database'

const demoMessages: Message[] = [
  { id: '1', sender_name: 'Ayesha Studio', channel_key: 'whatsapp', direction: 'in', message_type: 'text', content: 'Can you share a quote for a 5-page portfolio website?', media_url: null, handled_by: 'system', confidence_score: 0.91, needs_attention: false, is_read: true, timestamp: '2026-12-28T10:20:00Z', created_at: '2026-12-28T10:20:00Z' },
  { id: '2', sender_name: 'Ayesha Studio', channel_key: 'whatsapp', direction: 'out', message_type: 'text', content: 'Sure, I can put together a quote with the timeline and deliverables.', media_url: null, handled_by: 'ai', confidence_score: 0.91, needs_attention: false, is_read: true, timestamp: '2026-12-28T10:22:00Z', created_at: '2026-12-28T10:22:00Z' },
  { id: '3', sender_name: 'Hamza', channel_key: 'whatsapp', direction: 'in', message_type: 'text', content: 'Can you make a small change after delivery?', media_url: null, handled_by: 'system', confidence_score: 0.42, needs_attention: true, is_read: false, timestamp: '2026-12-28T11:05:00Z', created_at: '2026-12-28T11:05:00Z' },
]

function isNeedsAttention(conversation: Message[]) {
  const latest = conversation[conversation.length - 1]
  return latest.needs_attention === true
}

function getActor(message: Message) {
  if (!isOutgoingMessage(message)) return null
  return message.handled_by === 'ai' ? 'AI' : 'You'
}

function isNoiseMessage(message: Message) {
  const senderName = message.sender_name?.trim().toLowerCase()
  return ['you', 'whatsapp', 'whatsapp business'].includes(senderName ?? '')
    || message.content.toLowerCase().includes('checking for new messages')
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000))
  }
  return btoa(binary)
}

async function getEdgeFunctionErrorMessage(error: { message: string; context?: unknown }): Promise<string> {
  if (error.context instanceof Response) {
    const body = await error.context.clone().json().catch(() => null) as { error?: unknown; message?: unknown } | null
    if (typeof body?.error === 'string') return body.error
    if (typeof body?.message === 'string') return body.message
  }
  return error.message
}

export function Inbox({ demo }: { demo: boolean }) {
  const liveMessages = useRealtimeMessages(false)
  const refreshMessages = liveMessages.refresh
  const liveDevices = useRealtimeDevices()
  const [realtimeMessages, setRealtimeMessages] = useState<Message[]>([])
  const messages = useMemo(() => {
    if (demo || realtimeMessages.length === 0) return demo ? demoMessages : liveMessages.data
    const merged = new Map<string, Message>()
    for (const message of liveMessages.data) merged.set(message.id, message)
    for (const message of realtimeMessages) {
      merged.set(message.id, { ...merged.get(message.id), ...message })
    }
    return [...merged.values()]
  }, [demo, liveMessages.data, realtimeMessages])
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const requestedKey = searchParams.get('conversation') ?? ''
  const requestedChannel = searchParams.get('channel')
  const channelFilter = requestedChannel === 'whatsapp' || requestedChannel === 'whatsapp_business'
    ? requestedChannel
    : null
  const [showList, setShowList] = useState(!searchParams.has('conversation'))
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')

  useEffect(() => {
    const client = supabase
    if (!client || demo) return
    let active = true
    const applyMessage = (row: Message) => {
      if (!row.id) return
      setRealtimeMessages(previous => {
        const index = previous.findIndex(message => message.id === row.id)
        if (index < 0) return [...previous, row]
        return previous.map((message, itemIndex) => itemIndex === index ? { ...message, ...row } : message)
      })
    }
    const channel = client
      .channel('lifeos-inbox-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
        if (active) applyMessage(payload.new as Message)
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, payload => {
        if (active) applyMessage(payload.new as Message)
      })
      .subscribe()
    const poll = window.setInterval(() => {
      if (active) void refreshMessages()
    }, 5000)
    return () => {
      active = false
      window.clearInterval(poll)
      void client.removeChannel(channel)
    }
  }, [demo, refreshMessages])

  const conversations = useMemo(() => {
    const groups = groupConversations(messages.filter(message =>
      !isNoiseMessage(message) && (!channelFilter || getChannelKey(message) === channelFilter),
    ))
    return groups.filter(conversation => {
      const latest = conversation[conversation.length - 1]
      const matchesFilter = filter === 'All'
        || (filter === 'Needs Attention' && isNeedsAttention(conversation))
        || (filter === 'AI Handled' && conversation.some(message => message.handled_by === 'ai'))
        || (filter === 'Clients' && conversation.some(message => message.contacts?.contact_type === 'client'))
        || (filter === 'Friends' && conversation.some(message => message.contacts?.contact_type === 'friend'))
      const query = search.trim().toLowerCase()
      return matchesFilter && (!query || `${getSenderName(latest)} ${getChannelKey(latest)} ${latest.content}`.toLowerCase().includes(query))
    })
  }, [channelFilter, filter, messages, search])

  const selectedKey = conversations.some(group => getConversationKey(group[0]) === requestedKey)
    ? requestedKey
    : conversations[0] ? getConversationKey(conversations[0][0]) : ''
  const selectedConversation = conversations.find(group => getConversationKey(group[0]) === selectedKey) ?? null
  const selectedMessage = selectedConversation?.[selectedConversation.length - 1] ?? null
  const attentionMessageIds = selectedConversation
    ?.filter(message => message.needs_attention === true)
    .map(message => message.id)
    .join(',') ?? ''
  const replyTrackingMissing = !demo && messages.length > 0 && messages.some(message =>
    !Object.prototype.hasOwnProperty.call(message, 'handled_by')
    || !Object.prototype.hasOwnProperty.call(message, 'needs_attention'),
  )

  const selectConversation = (conversation: Message[]) => {
    const key = getConversationKey(conversation[0])
    setSearchParams(previous => {
      const next = new URLSearchParams(previous)
      next.set('conversation', key)
      return next
    }, { replace: true })
    setSendError('')
    setShowList(false)
  }

  useEffect(() => {
    if (demo || !supabase || !attentionMessageIds) return
    const ids = attentionMessageIds.split(',')
    void supabase.from('messages')
      .update({ needs_attention: false, is_read: true })
      .in('id', ids)
      .eq('needs_attention', true)
      .then(({ error }) => {
        if (error) {
          setSendError(`Chat opened, but its needs-reply flag could not be cleared: ${error.message}`)
          void refreshMessages()
        }
      })
  }, [attentionMessageIds, demo, refreshMessages])

  const sendReply = async (text: string): Promise<boolean> => {
    setSendError('')
    if (demo) {
      setSendError('Demo mode is read-only. Sign in to send messages.')
      return false
    }
    if (!supabase) {
      setSendError('Supabase is not configured.')
      return false
    }
    if (!selectedMessage || !selectedConversation) {
      setSendError('Select a conversation before sending a reply.')
      return false
    }
    if (!Object.prototype.hasOwnProperty.call(selectedMessage, 'handled_by')
      || !Object.prototype.hasOwnProperty.call(selectedMessage, 'needs_attention')) {
      setSendError('Reply tracking columns are missing. Run supabase/migrations/20261228_add_message_reply_tracking.sql in the Supabase SQL Editor.')
      return false
    }
    if (liveDevices.error) {
      setSendError(liveDevices.error)
      return false
    }
    const activePhone = liveDevices.data.find(isOnlinePhone)
    if (!activePhone) {
      setSendError('No active phone device is online.')
      return false
    }
    const activePhoneId = getDeviceId(activePhone)
    if (!activePhoneId) {
      setSendError('The active phone has no device_id or id.')
      return false
    }

    setSending(true)
    try {
      const senderName = getSenderName(selectedMessage)
      const channelKey = getChannelKey(selectedMessage)
      const timestamp = new Date().toISOString()
      const hasColumn = (column: keyof Message) => Object.prototype.hasOwnProperty.call(selectedMessage, column)
      const outgoingMessage: Record<string, unknown> = {
        channel_key: channelKey,
        content: text,
        message_type: 'text',
        handled_by: 'manual',
        needs_attention: false,
      }
      if (hasColumn('device_id')) outgoingMessage.device_id = activePhoneId
      if (hasColumn('sender_name')) outgoingMessage.sender_name = senderName
      if (hasColumn('contact_id') && selectedMessage.contact_id) outgoingMessage.contact_id = selectedMessage.contact_id
      if (hasColumn('is_group')) outgoingMessage.is_group = Boolean(selectedMessage.is_group)
      if (hasColumn('timestamp')) outgoingMessage.timestamp = timestamp
      if (hasColumn('created_at')) outgoingMessage.created_at = timestamp
      if (hasColumn('direction')) {
        const direction = selectedMessage.direction?.toLowerCase()
        outgoingMessage.direction = direction === 'inbound' ? 'outbound'
          : direction === 'incoming' ? 'outgoing'
            : direction === 'received' ? 'sent'
              : 'out'
      }
      const { error: messageError } = await supabase.from('messages').insert(outgoingMessage)
      if (messageError) {
        setSendError(messageError.message)
        return false
      }

      const { error: commandError } = await supabase.from('device_commands').insert({
        device_id: activePhoneId,
        command_type: 'send_wa_text',
        payload: { sender_name: senderName, channel_key: channelKey, text },
        status: 'pending',
      })
      if (commandError) {
        setSendError(`Message saved, but device command was not queued: ${commandError.message}`)
        await liveMessages.refresh()
        return false
      }

      const clearQuery = supabase.from('messages').update({ needs_attention: false })
      const { error: clearError } = selectedMessage.contact_id
        ? await clearQuery.eq('contact_id', selectedMessage.contact_id).eq('channel_key', channelKey)
        : await clearQuery.eq('sender_name', senderName).eq('channel_key', channelKey)
      if (clearError) setSendError(`Reply queued, but attention flags were not cleared: ${clearError.message}`)
      await liveMessages.refresh()
      return true
    } catch (error) {
      setSendError(error instanceof Error ? error.message : String(error))
      return false
    } finally {
      setSending(false)
    }
  }

  const sendVoiceReply = async (voice: File): Promise<boolean> => {
    setSendError('')
    if (demo) {
      setSendError('Demo mode is read-only. Sign in to send messages.')
      return false
    }
    if (!supabase) {
      setSendError('Supabase is not configured.')
      return false
    }
    if (!selectedMessage) {
      setSendError('Select a conversation before sending a voice note.')
      return false
    }

    setSending(true)
    try {
      const senderName = getSenderName(selectedMessage)
      const channelKey = getChannelKey(selectedMessage)
      let contactId = selectedMessage.contact_id
      if (!contactId) {
        const { data: contact, error: contactError } = await supabase.from('contacts')
          .select('id').eq('name', senderName).eq('channel_key', channelKey).maybeSingle()
        if (contactError) throw contactError
        if (!contact) throw new Error('This conversation is not linked to a contact, so a voice note cannot be sent.')
        contactId = contact.id
      }

      const bytes = new Uint8Array(await voice.arrayBuffer())
      const { data, error } = await supabase.functions.invoke('manual-reply', {
        body: {
          contact_id: contactId,
          file_base64: encodeBase64(bytes),
          file_name: voice.name,
          file_type: voice.type || 'audio/webm',
          message_type: 'voice',
        },
      })
      if (error) throw new Error(await getEdgeFunctionErrorMessage(error))
      if (!data?.sent) throw new Error(data?.error ?? 'Voice note was not queued.')
      await liveMessages.refresh()
      return true
    } catch (error) {
      setSendError(error instanceof Error ? error.message : String(error))
      return false
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto h-[calc(100vh-3rem)] max-w-[1600px] overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 lg:grid lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className={`${showList ? 'flex' : 'hidden'} min-h-0 flex-col border-r border-zinc-800 lg:flex`}>
        <div className="border-b border-zinc-800 p-4">
          <div className="mb-3"><h1 className="text-lg font-semibold text-zinc-100">Unified inbox</h1><p className="mt-1 text-xs text-zinc-500">Conversations across your channels</p></div>
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Link to="/inbox?channel=whatsapp" className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-2 text-[11px] font-medium ${channelFilter === 'whatsapp' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200'}`}><MessageCircle size={13}/>WhatsApp</Link>
            <Link to="/inbox?channel=whatsapp_business" className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-2 text-[11px] font-medium ${channelFilter === 'whatsapp_business' ? 'border-violet-500/30 bg-violet-500/10 text-violet-300' : 'border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-zinc-200'}`}><BriefcaseBusiness size={13}/>WA Business</Link>
          </div>
          <div className="relative"><Search size={15} className="absolute left-3 top-3 text-zinc-600" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search conversations" className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 pl-9 pr-3 text-sm outline-none focus:border-violet-500/50" /></div>
          <div className="mt-3 flex gap-1 overflow-x-auto">{['All', 'Needs Attention', 'AI Handled', 'Clients', 'Friends'].map(item => <button key={item} onClick={() => setFilter(item)} className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] ${filter === item ? 'bg-violet-600 text-white' : 'bg-zinc-900 text-zinc-500 hover:text-zinc-300'}`}>{item}</button>)}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {!demo && liveMessages.error ? <p className="m-4 rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{liveMessages.error}</p> : null}
          {replyTrackingMissing && <p className="mx-4 mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">Run <code className="text-amber-200">supabase/migrations/20261228_add_message_reply_tracking.sql</code> in Supabase SQL Editor to enable reply labels and attention tracking.</p>}
          {!demo && liveMessages.loading && messages.length === 0 ? <p className="p-5 text-center text-sm text-zinc-500">Loading conversations…</p> : null}
          {conversations.map(conversation => {
            const latest = conversation[conversation.length - 1]
            const key = getConversationKey(latest)
            const active = selectedKey === key
            return <button key={key} onClick={() => selectConversation(conversation)} className={`flex w-full gap-3 border-b border-zinc-900 px-4 py-4 text-left transition ${active ? 'bg-violet-500/10' : 'hover:bg-zinc-900/60'}`}>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-zinc-800 text-sm font-medium text-zinc-300">{getSenderName(latest).slice(0, 1).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-medium text-zinc-200">{getSenderName(latest)}</span><span className="shrink-0 text-[10px] text-zinc-600">{formatMessageTime(latest)}</span></div>
                <div className="mt-1 flex items-center gap-2"><span className={`rounded border px-1.5 py-0.5 text-[9px] ${getChannelKey(latest) === 'whatsapp_business' ? 'border-violet-500/20 bg-violet-500/10 text-violet-300' : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'}`}>{getChannelLabel(getChannelKey(latest))}</span>{isNeedsAttention(conversation) && <span className="text-[9px] text-amber-400">Needs reply</span>}</div>
                <p className="mt-1.5 truncate text-xs text-zinc-500">{latest.content || 'Attachment'}</p>
              </div>
            </button>
          })}
          {!liveMessages.loading && !liveMessages.error && conversations.length === 0 && <p className="p-5 text-center text-sm text-zinc-500">No conversations found.</p>}
        </div>
      </aside>

      <section className={`${showList ? 'hidden' : 'flex'} min-h-0 flex-col lg:flex`}>
        {selectedMessage ? <>
          <header className="flex h-[72px] shrink-0 items-center border-b border-zinc-800 px-4">
            <button onClick={() => setShowList(true)} className="mr-3 grid h-9 w-9 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-800 lg:hidden" aria-label="Back to conversations"><ArrowLeft size={18} /></button>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-zinc-800 text-sm font-medium">{getSenderName(selectedMessage).slice(0, 1).toUpperCase()}</div>
            <div className="ml-3 min-w-0"><div className="truncate text-sm font-semibold text-zinc-100">{getSenderName(selectedMessage)}</div><div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500"><span className={`rounded border px-1.5 py-0.5 text-[9px] ${getChannelKey(selectedMessage) === 'whatsapp_business' ? 'border-violet-500/20 bg-violet-500/10 text-violet-300' : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'}`}>{getChannelLabel(getChannelKey(selectedMessage))}</span>{selectedMessage.contacts?.contact_type && <><span>·</span><span className="capitalize">{selectedMessage.contacts.contact_type}</span></>}</div></div>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
            {selectedConversation?.map(message => {
              const outgoing = isOutgoingMessage(message)
              const actor = getActor(message)
              return <div key={message.id} className={`flex ${outgoing ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${outgoing ? 'bg-violet-600 text-white' : 'bg-zinc-900 text-zinc-200'}`}><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.content || 'Attachment'}</p><div className="mt-2 flex items-center justify-end gap-2 text-[10px] opacity-70">{actor && <span className="font-semibold">{actor}</span>}<span>{formatMessageTime(message)}</span></div></div></div>
            })}
          </div>
          {sendError && <p role="alert" className="mx-4 mb-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">{sendError}</p>}
          {!demo && liveDevices.error && <p role="alert" className="mx-4 mb-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">{liveDevices.error}</p>}
          <ChatComposer onSend={sendReply} onSendVoice={sendVoiceReply} disabled={demo || !selectedMessage || Boolean(liveDevices.error)} sending={sending} />
        </> : <div className="grid flex-1 place-items-center p-8 text-center"><div><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-zinc-900 text-zinc-500"><Search size={20} /></div><p className="mt-4 text-sm font-medium text-zinc-300">Choose a conversation</p><p className="mt-1 text-xs text-zinc-500">Select a chat to read and reply.</p><button onClick={() => setShowList(true)} className="mt-4 rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-300 lg:hidden">Browse chats</button></div></div>}
      </section>
    </div>
  )
}
