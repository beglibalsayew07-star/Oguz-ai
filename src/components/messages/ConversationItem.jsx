import { Check, CheckCheck } from 'lucide-react';
import MessageAvatar from './MessageAvatar.jsx';

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(date);
}

export default function ConversationItem({ conversation, selected, currentUserId, onSelect }) {
  const isOwnLastMessage = Number(conversation.lastMessage?.senderId) === Number(currentUserId);

  return (
    <button
      type="button"
      onClick={() => onSelect(conversation.id)}
      aria-current={selected ? 'true' : undefined}
      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${
        selected
          ? 'bg-cyan-500/10 ring-1 ring-cyan-400/25'
          : 'hover:bg-slate-800/70'
      }`}
    >
      <MessageAvatar
        name={conversation.partner.name}
        picture={conversation.partner.profilePicture}
        online={conversation.partner.isOnline}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-slate-100">{conversation.partner.name}</span>
          <span className="shrink-0 text-[10px] text-slate-500">{formatTime(conversation.lastMessage?.createdAt)}</span>
        </span>
        <span className="mt-1 flex min-w-0 items-center gap-1">
          {isOwnLastMessage && (
            <span className={conversation.lastMessage.isRead ? 'text-cyan-300' : 'text-slate-500'} aria-label={conversation.lastMessage.isRead ? 'Read' : 'Sent'}>
              {conversation.lastMessage.isRead ? <CheckCheck size={13} /> : <Check size={13} />}
            </span>
          )}
          <span className="truncate text-xs text-slate-400">
            {conversation.lastMessage?.text || 'Start a conversation'}
          </span>
        </span>
      </span>
      {conversation.unreadCount > 0 && (
        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-cyan-400 px-1 text-[10px] font-bold text-slate-950">
          {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
        </span>
      )}
    </button>
  );
}
