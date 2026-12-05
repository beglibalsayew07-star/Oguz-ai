import { Bot, Copy, LoaderCircle, MessageSquareText, Plus, Send, Trash2, UserRound } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { useEffect, useRef, useState } from 'react';
import api from '../services/api.js';
import { usePreferences } from '../context/PreferencesContext.jsx';
import normalizeLatexDelimiters from '../utils/normalizeLatexDelimiters.js';
import 'katex/dist/katex.min.css';
import './aiAssistantMarkdown.css';

const languages = [
  { value: 'auto', label: 'Awtomatiki kesgitle' },
  { value: 'tk', label: 'Türkmençe' },
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
];

export default function AIAssistantChat() {
  const { preferences, updatePreference } = usePreferences();
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(preferences.aiHistoryEnabled);
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const messageListRef = useRef(null);

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      setIsLoadingHistory(true);
      try {
        const { data } = await api.get('/ai/conversations');
        if (!active) return;
        const items = data.conversations || [];
        setConversations(items);
        if (items.length) {
          setConversationId(items[0].id);
          const history = await api.get(`/ai/conversations/${items[0].id}/messages`);
          if (active) setMessages(history.data.messages || []);
        }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Söhbet taryhy ýüklenmedi.');
      } finally {
        if (active) setIsLoadingHistory(false);
      }
    };

    if (preferences.aiHistoryEnabled) loadHistory();

    return () => {
      active = false;
    };
  }, [preferences.aiHistoryEnabled]);

  useEffect(() => {
    const clearHistoryView = () => {
      setConversations([]);
      setConversationId(null);
      setMessages([]);
      setDraft('');
      setIsLoadingHistory(false);
    };
    window.addEventListener('oguz:ai-history-cleared', clearHistoryView);
    return () => window.removeEventListener('oguz:ai-history-cleared', clearHistoryView);
  }, []);

  const openConversation = async (id) => {
    setConversationId(id);
    setMessages([]);
    setError('');
    setIsLoadingHistory(true);
    let active = true;
    try {
      const { data } = await api.get(`/ai/conversations/${id}/messages`);
      if (active) setMessages(data.messages || []);
    } catch (requestError) {
      if (active) setError(requestError.response?.data?.message || 'Söhbet maglumatlary ýüklenmedi.');
    } finally {
      if (active) setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    const list = messageListRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt || isLoading) return;

    setIsLoading(true);
    setError('');
    setCopyMessage('');

    try {
      const { data } = await api.post('/ai/chat', {
        prompt,
        language: preferences.aiResponseLanguage,
        conversationId: preferences.aiHistoryEnabled ? conversationId : null,
        saveHistory: preferences.aiHistoryEnabled,
      });

      setDraft('');
      setMessages((current) => [...current, ...data.messages]);
      setConversationId(data.conversation?.id || null);
      if (data.conversation) setConversations((current) => {
        const existing = current.find((item) => item.id === data.conversation.id);
        const updated = {
          ...(existing || {}),
          ...data.conversation,
          message_count: Number(existing?.message_count || 0) + data.messages.length,
        };
        return [updated, ...current.filter((item) => item.id !== data.conversation.id)];
      });
    } catch (requestError) {
      const { message, providerStatus } = requestError.response?.data || {};
      setError(
        message
          ? providerStatus
            ? `Gemini API ${providerStatus}: ${message}`
            : message
          : 'AI hyzmatyna birikmek bolmady. Serweriň işleýändigini barlaň.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const clearConversation = async () => {
    setError('');
    setCopyMessage('');
    if (!conversationId) {
      setMessages([]);
      setDraft('');
      return;
    }

    try {
      await api.delete(`/ai/conversations/${conversationId}/messages`);
      setMessages([]);
      setDraft('');
      setConversations((current) => current.map((item) => (
        item.id === conversationId
          ? { ...item, title: 'Täze söhbet', message_count: 0 }
          : item
      )));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Söhbet arassalanyp bilinmedi.');
    }
  };

  const copyLastAnswer = async () => {
    const lastAnswer = [...messages].reverse().find((message) => message.sender === 'ai');
    if (!lastAnswer) return;

    try {
      await navigator.clipboard.writeText(lastAnswer.content);
      setCopyMessage('Soňky jogap göçürildi.');
    } catch {
      setError('Jogaby göçürip bolmady. Brauzeriň clipboard rugsadyny barlaň.');
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-glow">
      <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300">
            <MessageSquareText size={19} />
          </div>
          <div>
            <h2 className="font-semibold text-white">OGUZ AI kömekçisi</h2>
            <p className="text-xs text-slate-400">Gemini Flash · Türkmençe, English, Русский we Türkçe</p>
          </div>
        </div>

        <label className="flex w-full items-center justify-between gap-2 text-sm text-slate-300 sm:w-auto sm:justify-start">
          <span className="shrink-0">Dil</span>
          <select
            value={preferences.aiResponseLanguage}
            onChange={(event) => updatePreference('aiResponseLanguage', event.target.value)}
            className="min-w-0 max-w-full flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500 sm:flex-none"
          >
            {languages.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid min-h-[460px] grid-cols-[minmax(0,1fr)] md:min-h-[520px] md:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-slate-800 p-3 md:border-b-0 md:border-r">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Söhbet taryhy</p>
            <button
              type="button"
              onClick={() => {
                setConversationId(null);
                setMessages([]);
                setDraft('');
                setError('');
              }}
              disabled={isLoading}
              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-cyan-300 hover:bg-cyan-500/10 disabled:opacity-50"
            >
              <Plus size={14} />
              Täze
            </button>
          </div>
          <div className="flex max-h-36 gap-2 overflow-x-auto pb-1 md:max-h-[440px] md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0">
            {conversations.map((conversation) => (
              <button
                type="button"
                key={conversation.id}
                onClick={() => openConversation(conversation.id)}
                disabled={isLoading || isLoadingHistory}
                title={conversation.title}
                className={`min-w-[150px] max-w-[200px] shrink-0 rounded-xl border px-3 py-2 text-left text-sm transition md:min-w-0 md:max-w-none md:shrink ${
                  conversation.id === conversationId
                    ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-100'
                    : 'border-transparent bg-slate-950/50 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="block truncate">{conversation.title || 'Täze söhbet'}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  {Number(conversation.message_count || 0)} habar
                </span>
              </button>
            ))}
            {!isLoadingHistory && conversations.length === 0 && (
              <p className="py-2 text-xs text-slate-500">Taryh häzirlikçe boş.</p>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-col p-2.5 sm:p-3 md:p-4">
          <div
            ref={messageListRef}
            aria-live="polite"
            className="mb-3 flex max-h-[48dvh] min-h-[260px] flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/70 p-2.5 sm:p-3 md:max-h-[460px] md:min-h-[380px] md:p-4"
          >
            {isLoadingHistory ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-400">
                <LoaderCircle size={17} className="animate-spin" />
                Söhbet ýüklenýär...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300">
                  <Bot size={23} />
                </div>
                <p className="font-medium text-white">Salam! Näme barada kömek gerek?</p>
                <p className="mt-1 max-w-sm text-sm text-slate-400">
                  Soragyňyzy ýazyp ugradyň. Dil awtomatiki kesgitlener ýa-da ýokardaky menýudan saýlap bilersiňiz.
                </p>
              </div>
            ) : (
              messages.map((message) => {
                const isUser = message.sender === 'user';
                return (
                  <div
                    key={message.id}
                    className={`flex items-start gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-300">
                        <Bot size={15} />
                      </div>
                    )}
                    <div className={`max-w-[88%] min-w-0 break-words rounded-2xl px-3 py-2.5 text-sm leading-6 sm:px-4 sm:py-3 ${
                      isUser
                        ? 'whitespace-pre-wrap bg-cyan-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-200'
                    }`}
                    >
                      {isUser ? message.content : (
                        <div className="ai-markdown">
                          <ReactMarkdown
                            remarkPlugins={[remarkMath]}
                            rehypePlugins={[[rehypeKatex, { throwOnError: false, trust: false }]]}
                          >
                            {normalizeLatexDelimiters(message.content)}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                    {isUser && (
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-300">
                        <UserRound size={15} />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-300">
                  <Bot size={15} />
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3">
                  <LoaderCircle size={15} className="animate-spin" />
                  Jogap taýýarlanylýar...
                </div>
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          )}
          {copyMessage && <p className="mb-2 text-xs text-emerald-300">{copyMessage}</p>}

          <form onSubmit={sendMessage} className="flex flex-col gap-2">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              maxLength={4000}
              rows={3}
              placeholder="Soragyňyzy şu ýere ýazyň... (Ctrl+Enter — ibermek)"
              aria-label="AI kömekçisine sorag"
              className="w-full resize-y rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">{draft.length}/4000</span>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={copyLastAnswer}
                  disabled={!messages.some((message) => message.sender === 'ai')}
                  className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Copy size={15} />
                  Göçür
                </button>
                <button
                  type="button"
                  onClick={clearConversation}
                  disabled={isLoading || (messages.length === 0 && !draft)}
                  className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:border-red-500/50 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 size={15} />
                  Arassala
                </button>
                <button
                  type="submit"
                  disabled={isLoading || isLoadingHistory || !draft.trim()}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:from-cyan-300 hover:to-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}
                  Ibermek
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
