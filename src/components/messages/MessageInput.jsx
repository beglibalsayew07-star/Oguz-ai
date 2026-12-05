import { Send } from 'lucide-react';
import { useState } from 'react';

const maximumMessageLength = 5000;

export default function MessageInput({ onSend, disabled = false }) {
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const submitMessage = async (event) => {
    event.preventDefault();
    const message = text.trim();
    if (!message || isSending || disabled) return;

    setIsSending(true);
    try {
      const sent = await onSend(message);
      if (sent) setText('');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={submitMessage} className="border-t border-slate-800 bg-slate-950/70 px-4 py-4 sm:px-6">
      <div className="flex items-end gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2 focus-within:border-cyan-500/60 focus-within:ring-2 focus-within:ring-cyan-500/10">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          rows={1}
          maxLength={maximumMessageLength}
          aria-label="Write a message"
          placeholder="Write a message…"
          disabled={disabled || isSending}
          className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-1 py-2 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || isSending || !text.trim()}
          aria-label="Send message"
          className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send size={17} />
        </button>
      </div>
      <p className="mt-2 px-1 text-[10px] text-slate-600">Press Enter to send · Shift + Enter for a new line</p>
    </form>
  );
}
