import { BriefcaseBusiness, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Message } from '../types/database'
import { getChannelKey, groupConversations } from '../lib/messages'

export function ChannelCards({ messages }: { messages: Message[] }) {
  const conversations = groupConversations(messages)
  const channels = [
    { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, tone: 'emerald' },
    { key: 'whatsapp_business', label: 'WhatsApp Business', icon: BriefcaseBusiness, tone: 'violet' },
  ]

  return (
    <section aria-label="Messaging channels" className="grid gap-3 sm:grid-cols-2">
      {channels.map(({ key, label, icon: Icon, tone }) => {
        const channelConversations = conversations.filter(conversation =>
          getChannelKey(conversation[conversation.length - 1]) === key,
        )
        const attentionCount = channelConversations.filter(conversation =>
          conversation[conversation.length - 1].needs_attention === true,
        ).length
        const colors = tone === 'emerald'
          ? 'border-emerald-500/20 bg-emerald-500/[0.045] text-emerald-300'
          : 'border-violet-500/20 bg-violet-500/[0.045] text-violet-300'

        return (
          <Link
            key={key}
            to={`/inbox?channel=${key}`}
            className={`group flex items-center gap-3 rounded-xl border p-4 transition hover:bg-zinc-900/80 ${colors}`}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-zinc-950/60"><Icon size={19}/></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-zinc-100">{label}</span>
              <span className="mt-1 block text-xs text-zinc-500">{channelConversations.length} conversations</span>
            </span>
            {attentionCount > 0 && <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">{attentionCount} needs reply</span>}
          </Link>
        )
      })}
    </section>
  )
}
