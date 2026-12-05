import { Check, CheckCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import MessageAvatar from './MessageAvatar.jsx';

function formatMessageTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(date);
}

export default function MessageList({ messages, currentUserId, partner, isLoading }) {
  const listRef = useRef(null);
  const lastMessageId = messages.at(-1)?.id;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [lastMessageId]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-slate-400" role="status">
        Loading messages…
      </div>
    );
  }

  return (
    <div ref={listRef} className="messages-scroll-area flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-7">
      {!messages.length && (
        <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center">
          <MessageAvatar name={partner.name} picture={partner.profilePicture} size="lg" online={partner.isOnline} />
          <p className="mt-2 text-sm font-medium text-slate-200">Start a conversation with {partner.name}</p>
          <p className="text-xs text-slate-500">Messages you send here are private between you and this student.</p>
        </div>
      )}
      {messages.map((message) => {
        const isOwn = Number(message.senderId) === Number(currentUserId);
        return (
          <div key={message.id} className={`flex items-end gap-2.5 ${isOwn ? 'justify-end' : 'justify-start'}`}>
            {!isOwn && (
              <MessageAvatar
                name={message.senderName || partner.name}
                picture={message.senderProfilePicture || partner.profilePicture}
                size="sm"
              />
            )}
            <div className={`max-w-[82%] sm:max-w-[72%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
              <div
                className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isOwn
                    ? 'rounded-br-md bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-950/25'
                    : 'rounded-bl-md border border-slate-700/80 bg-slate-800/90 text-slate-100'
                }`}
              >
                {message.messageText}
              </div>
              <span className={`mt-1 flex items-center gap-1 text-[10px] text-slate-500 ${isOwn ? 'pr-1' : 'pl-1'}`}>
                {formatMessageTime(message.createdAt)}
                {isOwn && (message.isRead
                  ? <CheckCheck size={13} className="text-cyan-300" aria-label="Read" />
                  : <Check size={13} aria-label="Sent" />)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
