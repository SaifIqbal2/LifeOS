import type { Message } from '../types/database'

export function getMessageTime(message: Message): string | null {
  return message.timestamp ?? message.created_at ?? null
}

export function getSenderName(message: Message): string {
  return message.contacts?.name || message.sender_name || 'Unknown contact'
}

export function getChannelKey(message: Message): string {
  return message.channel_key || 'whatsapp'
}

export function getChannelLabel(channelKey: string): string {
  if (channelKey === 'whatsapp') return 'WhatsApp'
  if (channelKey === 'whatsapp_business') return 'WhatsApp Business'
  return channelKey
}

export function getConversationKey(message: Message): string {
  if (message.contact_id) return `contact:${getChannelKey(message)}:${message.contact_id}`
  return `sender:${getChannelKey(message)}:${getSenderName(message)}`
}

export function isOutgoingMessage(message: Message): boolean {
  const direction = message.direction?.toLowerCase()
  if (direction) return ['out', 'outgoing', 'outbound', 'sent'].includes(direction)
  return message.handled_by === 'ai' || message.handled_by === 'manual'
}

export function groupConversations(messages: Message[]): Message[][] {
  const groups = new Map<string, Message[]>()
  for (const message of messages) {
    const key = getConversationKey(message)
    const group = groups.get(key)
    if (group) group.push(message)
    else groups.set(key, [message])
  }
  return [...groups.values()]
    .map(group => group.sort((a, b) => Date.parse(getMessageTime(a) ?? '') - Date.parse(getMessageTime(b) ?? '')))
    .sort((a, b) => Date.parse(getMessageTime(b[b.length - 1]) ?? '') - Date.parse(getMessageTime(a[a.length - 1]) ?? ''))
}

export function getReplyStatus(message: Message): 'AI Replied' | 'Needs Reply' | 'Manual' {
  if (message.needs_attention === true) return 'Needs Reply'
  if (message.handled_by === 'ai') return 'AI Replied'
  return 'Manual'
}

export function formatMessageTime(message: Message): string {
  const value = getMessageTime(message)
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}
