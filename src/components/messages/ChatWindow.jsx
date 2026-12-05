import { ArrowLeft, ShieldCheck } from 'lucide-react';
import MessageInput from './MessageInput.jsx';
import MessageList from './MessageList.jsx';
import MessageAvatar from './MessageAvatar.jsx';

export default function ChatWindow({
  conversation,
  messages,
  currentUserId,
  isLoading,
  error,
  onSend,
  onBack,
}) {
  if (!conversation) {
    return (
      <section className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-300">
          <ShieldCheck size={27} />
        </div>
        <h2 className="mt-5 text-lg font-semibold text-white">Your messages, in one place</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
          Choose a conversation or start a new one to connect with another student.
        </p>
      </section>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-slate-800 bg-slate-900/70 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className="messages-mobile-back flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft size={18} />
        </button>
        <MessageAvatar
          name={conversation.partner.name}
          picture={conversation.partner.profilePicture}
          size="sm"
          online={conversation.partner.isOnline}
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-white">{conversation.partner.name}</h2>
          <p className={`mt-0.5 text-[11px] ${conversation.partner.isOnline ? 'text-emerald-400' : 'text-slate-500'}`}>
            {conversation.partner.isOnline ? 'Online' : 'Offline'}
          </p>
        </div>
      </header>

      {error && <p role="alert" className="mx-4 mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200 sm:mx-6">{error}</p>}

      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        partner={conversation.partner}
        isLoading={isLoading}
      />
      <MessageInput onSend={onSend} disabled={isLoading} />
    </section>
  );
}
