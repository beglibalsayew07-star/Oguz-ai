import {
  ArrowLeft,
  LoaderCircle,
  MessageCircle,
  Plus,
  Search,
  Send,
  UsersRound,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import ChatWindow from '../components/messages/ChatWindow.jsx';
import ConversationItem from '../components/messages/ConversationItem.jsx';
import MessageAvatar from '../components/messages/MessageAvatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { sendAppNotification } from '../context/PreferencesContext.jsx';
import api from '../services/api.js';
import './messages.css';

function getRequestError(error, fallback) {
  return error.response?.data?.message || fallback;
}

function AdminMessageSummary({ stats }) {
  return (
    <section className="mb-5 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-slate-900 to-violet-950/30 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Messaging overview</h2>
          <p className="mt-1 text-xs text-slate-400">Aggregate activity only. Private message content is not shown.</p>
        </div>
        <UsersRound size={19} className="shrink-0 text-violet-300" />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {[
          ['Conversations', stats.totalConversations],
          ['Messages', stats.totalMessages],
          ['Active · 7 days', stats.activeConversations],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-white/5 bg-slate-950/40 px-3 py-3">
            <p className="text-lg font-bold text-white">{value}</p>
            <p className="mt-1 text-[10px] leading-tight text-slate-400 sm:text-xs">{label}</p>
          </div>
        ))}
      </div>
      {stats.students.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-800">
          {stats.students.slice(0, 5).map((student) => (
            <li key={student.id} className="flex items-center gap-2.5 py-2">
              <MessageAvatar name={student.name} picture={student.profilePicture} size="sm" />
              <span className="min-w-0 flex-1 truncate text-xs text-slate-200">{student.name}</span>
              <span className="shrink-0 text-[10px] text-slate-500">
                {student.conversationCount} chats · {student.messageCount} msgs
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [conversationReloadKey, setConversationReloadKey] = useState(0);
  const [messages, setMessages] = useState([]);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [isChoosingStudent, setIsChoosingStudent] = useState(false);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [conversationError, setConversationError] = useState('');
  const [messagesError, setMessagesError] = useState('');
  const [adminStats, setAdminStats] = useState(null);
  const [adminError, setAdminError] = useState('');
  const notifiedMessages = useRef(null);

  const loadConversations = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoadingConversations(true);
    try {
      const { data } = await api.get('/messages/conversations', {
        params: { search: search.trim() },
      });
      setConversations(data.conversations);
      setConversationError('');
      setActiveConversation((current) => {
        if (!current) return current;
        const updated = data.conversations.find((conversation) => conversation.id === current.id);
        return updated || current;
      });
    } catch (error) {
      setConversationError(getRequestError(error, 'Could not load your conversations.'));
    } finally {
      if (showLoading) setIsLoadingConversations(false);
    }
  }, [search]);

  useEffect(() => {
    let active = true;
    const heartbeat = () => {
      api.put('/messages/presence').catch((error) => {
        if (active) setConversationError(getRequestError(error, 'Your online status could not be updated.'));
      });
    };

    heartbeat();
    const timer = window.setInterval(heartbeat, 20000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const refresh = async (initial = false) => {
      try {
        const { data } = await api.get('/messages/conversations', {
          params: { search: search.trim() },
        });
        if (!active) return;
        if (notifiedMessages.current) {
          data.conversations.forEach((conversation) => {
            const latestId = conversation.lastMessage?.id;
            if (
              latestId
              && conversation.lastMessage?.senderId !== user?.id
              && notifiedMessages.current.get(conversation.id) !== latestId
            ) {
              sendAppNotification('messages', conversation.partner?.name || 'OGUZ AI', conversation.lastMessage.text);
            }
          });
        }
        notifiedMessages.current = new Map(data.conversations.map((conversation) => [
          conversation.id,
          conversation.lastMessage?.id,
        ]));
        setConversations(data.conversations);
        setConversationError('');
        setActiveConversation((current) => {
          if (!current) return current;
          return data.conversations.find((item) => item.id === current.id) || current;
        });
      } catch (error) {
        if (active) setConversationError(getRequestError(error, 'Could not load your conversations.'));
      } finally {
        if (active && initial) setIsLoadingConversations(false);
      }
    };

    const initialTimer = window.setTimeout(() => {
      setIsLoadingConversations(true);
      refresh(true);
    }, 0);
    const poll = window.setInterval(() => refresh(false), 5000);
    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(poll);
    };
  }, [search, user?.id]);

  useEffect(() => {
    if (!isChoosingStudent) {
      return undefined;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      setIsLoadingStudents(true);
      api.get('/messages/students', { params: { search: search.trim() } })
        .then(({ data }) => {
          if (active) setStudents(data.students);
        })
        .catch((error) => {
          if (active) setConversationError(getRequestError(error, 'Could not search students.'));
        })
        .finally(() => {
          if (active) setIsLoadingStudents(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isChoosingStudent, search]);

  useEffect(() => {
    if (user?.role !== 'SUPER_ADMIN') {
      return undefined;
    }

    let active = true;
    api.get('/messages/admin/stats')
      .then(({ data }) => {
        if (active) setAdminStats(data.stats);
      })
      .catch((error) => {
        if (active) setAdminError(getRequestError(error, 'Could not load messaging statistics.'));
      });

    return () => {
      active = false;
    };
  }, [user?.role]);

  const activeConversationId = activeConversation?.id;

  useEffect(() => {
    if (!activeConversationId) return undefined;

    let active = true;
    let initialLoad = true;
    const refreshMessages = async () => {
      try {
        const { data } = await api.get(`/messages/conversations/${activeConversationId}`);
        if (!active) return;
        setMessages(data.messages);
        setMessagesError('');
      } catch (error) {
        if (active) setMessagesError(getRequestError(error, 'Could not load this conversation.'));
      } finally {
        if (active && initialLoad) {
          initialLoad = false;
          setIsLoadingMessages(false);
        }
      }
    };

    refreshMessages();
    const poll = window.setInterval(refreshMessages, 2500);
    return () => {
      active = false;
      window.clearInterval(poll);
    };
  }, [activeConversationId, conversationReloadKey]);

  const openConversation = (conversation) => {
    setActiveConversation(conversation);
    setConversationReloadKey((current) => current + 1);
    setIsChoosingStudent(false);
    setMessages([]);
    setMessagesError('');
    setIsLoadingMessages(true);
  };

  const startConversation = async (student) => {
    setIsCreatingConversation(true);
    setConversationError('');
    try {
      const { data } = await api.post('/messages/conversations', { participantId: student.id });
      const conversation = {
        id: data.conversationId,
        partner: student,
        lastMessage: null,
        unreadCount: 0,
      };
      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== data.conversationId),
      ]);
      setActiveConversation(conversation);
      setConversationReloadKey((current) => current + 1);
      setMessages([]);
      setMessagesError('');
      setIsLoadingMessages(true);
      setIsChoosingStudent(false);
      setSearch('');
    } catch (error) {
      setConversationError(getRequestError(error, 'Could not start this conversation.'));
    } finally {
      setIsCreatingConversation(false);
    }
  };

  const sendMessage = async (messageText) => {
    if (!activeConversation) return false;
    setMessagesError('');
    try {
      const { data } = await api.post('/messages/send', {
        conversationId: activeConversation.id,
        messageText,
      });
      setMessages((current) => current.some((message) => message.id === data.message.id)
        ? current
        : [...current, data.message]);
      await loadConversations();
      return true;
    } catch (error) {
      setMessagesError(getRequestError(error, 'Message could not be sent.'));
      return false;
    }
  };

  const toggleStudentPicker = () => {
    setIsChoosingStudent((current) => !current);
    setSearch('');
    setConversationError('');
  };

  return (
    <div>
      <PageHeader
        title="Messages"
        description="Private conversations with students across your university."
      />

      {user?.role === 'SUPER_ADMIN' && adminStats && <AdminMessageSummary stats={adminStats} />}
      {adminError && <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{adminError}</p>}

      <section
        className={`messages-layout ${
          activeConversation ? 'messages-chat-open' : ''
        } grid h-[min(700px,calc(100dvh-11rem))] min-h-[420px] grid-cols-1 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl shadow-slate-950/30 md:h-[min(760px,calc(100vh-13rem))] md:min-h-[520px] md:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[350px_minmax(0,1fr)]`}
        aria-label="Messages"
      >
        <aside className="messages-sidebar flex min-h-0 min-w-0 flex-col border-b-0 border-slate-800 bg-slate-950/50 md:border-r">
          <div className="border-b border-slate-800 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {isChoosingStudent ? 'New message' : 'Conversations'}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {isChoosingStudent ? 'Find a student to message' : `${conversations.length} conversations`}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleStudentPicker}
                aria-label={isChoosingStudent ? 'Back to conversations' : 'Start a new conversation'}
                title={isChoosingStudent ? 'Back to conversations' : 'New conversation'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-300 transition hover:border-cyan-400/40 hover:bg-cyan-500/20"
              >
                {isChoosingStudent ? <ArrowLeft size={18} /> : <Plus size={19} />}
              </button>
            </div>
            <label className="mt-4 flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-slate-400 focus-within:border-cyan-500/40">
              <Search size={16} className="shrink-0" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={isChoosingStudent ? 'Search students…' : 'Search conversations…'}
                aria-label={isChoosingStudent ? 'Search students' : 'Search conversations'}
                className="w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
              />
            </label>
          </div>

          <div className="messages-scroll-area min-h-0 flex-1 overflow-y-auto p-2.5">
            {conversationError && (
              <p role="alert" className="m-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {conversationError}
              </p>
            )}

            {isChoosingStudent ? (
              isLoadingStudents ? (
                <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-400">
                  <LoaderCircle size={16} className="animate-spin" /> Searching students…
                </div>
              ) : students.length ? (
                <ul className="space-y-1">
                  {students.map((student) => (
                    <li key={student.id}>
                      <button
                        type="button"
                        disabled={isCreatingConversation}
                        onClick={() => startConversation(student)}
                        className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-slate-800/70 disabled:opacity-50"
                      >
                        <MessageAvatar name={student.name} picture={student.profilePicture} online={student.isOnline} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-100">{student.name}</span>
                          <span className="mt-1 block truncate text-[11px] text-slate-500">
                            {student.isOnline ? 'Online now' : student.department || student.faculty || 'Student'}
                          </span>
                        </span>
                        {isCreatingConversation
                          ? <LoaderCircle size={16} className="animate-spin text-cyan-300" />
                          : <Send size={15} className="text-slate-500" />}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-5 py-12 text-center">
                  <UsersRound size={22} className="mx-auto text-slate-600" />
                  <p className="mt-3 text-xs text-slate-400">
                    {search ? 'No students match your search.' : 'No other students are available yet.'}
                  </p>
                </div>
              )
            ) : isLoadingConversations && !conversations.length ? (
              <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-400">
                <LoaderCircle size={16} className="animate-spin" /> Loading conversations…
              </div>
            ) : conversations.length ? (
              <ul className="space-y-1">
                {conversations.map((conversation) => (
                  <li key={conversation.id}>
                    <ConversationItem
                      conversation={conversation}
                      selected={activeConversation?.id === conversation.id}
                      currentUserId={user?.id}
                      onSelect={() => openConversation(conversation)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-5 py-12 text-center">
                <MessageCircle size={23} className="mx-auto text-slate-600" />
                <p className="mt-3 text-xs text-slate-400">
                  {search ? 'No conversations match your search.' : 'No conversations yet. Start one with a student.'}
                </p>
                {!isChoosingStudent && !search && (
                  <button type="button" onClick={toggleStudentPicker} className="mt-4 text-xs font-medium text-cyan-300 hover:text-cyan-200">
                    Find a student
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>

        <div className="messages-chat flex min-h-0 min-w-0 flex-col bg-slate-950/25">
          <ChatWindow
            conversation={activeConversation}
            messages={messages}
            currentUserId={user?.id}
            isLoading={isLoadingMessages}
            error={messagesError}
            onSend={sendMessage}
            onBack={() => setActiveConversation(null)}
          />
        </div>
      </section>
    </div>
  );
}
