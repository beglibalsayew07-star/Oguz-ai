import { Bell, Check, Clock3, LoaderCircle, Send, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Sene görkezilmedi';
  return new Intl.DateTimeFormat('tk-TM', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getNotificationPath(notification) {
  if (notification.relatedType === 'announcement') {
    return `/announcements?open=${notification.relatedId}`;
  }
  if (notification.relatedType === 'material') {
    return `/materials?open=${notification.relatedId}`;
  }
  return '/dashboard';
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const [broadcast, setBroadcast] = useState({ title: '', message: '' });
  const [deliveryRows, setDeliveryRows] = useState([]);
  const [showDelivery, setShowDelivery] = useState(false);
  const [isLoadingDelivery, setIsLoadingDelivery] = useState(false);
  const knownIds = useRef(new Set());
  const rootRef = useRef(null);
  const broadcastRequestId = useRef('');

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      const nextNotifications = data.notifications || [];
      if (knownIds.current.size) {
        const hasNewUnread = nextNotifications.some((item) => (
          !item.readAt && !knownIds.current.has(String(item.id))
        ));
        if (hasNewUnread) {
          setHasNewNotification(true);
          setTimeout(() => setHasNewNotification(false), 3500);
        }
      }
      knownIds.current = new Set(nextNotifications.map((item) => String(item.id)));
      setNotifications(nextNotifications);
      setUnreadCount(Number(data.unreadCount || 0));
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Duýduryşlar ýüklenmedi.');
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      loadNotifications();
    }, 0);
    const timer = window.setInterval(loadNotifications, 30000);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const markRead = async (notification) => {
    if (notification.readAt) return;
    setIsLoading(true);
    try {
      await api.put(`/notifications/${notification.id}/read`);
      setNotifications((current) => current.map((item) => (
        item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item
      )));
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Duýduryşy okalan diýip bellemek başartmady.');
      throw requestError;
    } finally {
      setIsLoading(false);
    }
  };

  const openNotification = async (notification) => {
    try {
      await markRead(notification);
      setIsOpen(false);
      navigate(getNotificationPath(notification));
    } catch {
      return;
    }
  };

  const markAllRead = async () => {
    setIsLoading(true);
    try {
      await api.put('/notifications/read-all');
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || readAt })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Duýduryşlary okalan diýip bellemek başartmady.');
    } finally {
      setIsLoading(false);
    }
  };

  const sendBroadcast = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      const requestId = globalThis.crypto?.randomUUID?.();
      if (!broadcastRequestId.current && !requestId) {
        setError('Bu brauzerde duýduryş ibermek üçin gerekli howpsuz funksiýa ýok.');
        return;
      }
      broadcastRequestId.current ||= requestId;
      const { data } = await api.post('/notifications/broadcast', {
        ...broadcast,
        requestId: broadcastRequestId.current,
      });
      setNotice(`${data.message} (${data.deliveredCount})`);
      setBroadcast({ title: '', message: '' });
      broadcastRequestId.current = '';
      setIsComposing(false);
      await loadNotifications();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Duýduryşy ibermek başartmady.');
    }
  };

  const toggleDelivery = async () => {
    const shouldShow = !showDelivery;
    setShowDelivery(shouldShow);
    if (!shouldShow) return;
    setIsLoadingDelivery(true);
    try {
      const { data } = await api.get('/notifications/delivery');
      setDeliveryRows(data.deliveries || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Duýduryşlaryň ýagdaýy ýüklenmedi.');
    } finally {
      setIsLoadingDelivery(false);
    }
  };

  return (
    <div className="notification-bell-root" ref={rootRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen((current) => !current);
          setHasNewNotification(false);
        }}
        className="notification-bell-button"
        aria-label={`Duýduryşlar, okalmadyk: ${unreadCount}`}
        aria-expanded={isOpen}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className={`absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ${hasNewNotification ? 'animate-pulse ring-2 ring-rose-300/60' : ''}`}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
        {hasNewNotification && <span className="absolute -left-1 -top-1 h-2.5 w-2.5 animate-ping rounded-full bg-cyan-300" />}
      </button>

      {isOpen && (
        <section className="notification-panel" aria-label="Duýduryşlar">
          <header className="notification-panel-header">
            <div>
              <h2>Duýduryşlar</h2>
              <p>{unreadCount} okalmadyk</p>
              {notice && <p role="status" className="notification-success">{notice}</p>}
            </div>
            <div className="flex items-center gap-1">
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={toggleDelivery}
                  className="notification-mark-all"
                >
                  Iberilenler
                </button>
              )}
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => setIsComposing((current) => !current)}
                  className="notification-mark-all"
                >
                  Talyplara iber
                </button>
              )}
              <button
                type="button"
                onClick={markAllRead}
                disabled={!unreadCount || isLoading}
                className="notification-mark-all"
              >
                Hemmesini oka
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="notification-close"
                aria-label="Ýap"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          {error && <p role="alert" className="notification-error">{error}</p>}
          {isComposing && isSuperAdmin && (
            <form className="notification-compose" onSubmit={sendBroadcast}>
              <label>
                <span>Duýduryşyň ady</span>
                <input required maxLength={200} value={broadcast.title} onChange={(event) => setBroadcast({ ...broadcast, title: event.target.value })} />
              </label>
              <label>
                <span>Duýduryşyň mazmuny</span>
                <textarea required maxLength={2000} rows={3} value={broadcast.message} onChange={(event) => setBroadcast({ ...broadcast, message: event.target.value })} />
              </label>
              <button type="submit" className="notification-send" disabled={!broadcast.title.trim() || !broadcast.message.trim()}>
                <Send size={14} /> Ähli talyplara iber
              </button>
            </form>
          )}
          {showDelivery && isSuperAdmin && (
            <section className="notification-delivery">
              <h3><Clock3 size={14} /> Iň soňky iberilen duýduryşlar</h3>
              {isLoadingDelivery ? (
                <p className="notification-delivery-empty">Ýüklenýär...</p>
              ) : deliveryRows.length ? deliveryRows.map((delivery) => (
                <article key={delivery.id}>
                  <div>
                    <strong>{delivery.title}</strong>
                    <span>{delivery.studentName} · {delivery.universityStudentId || `ID: ${delivery.studentId}`}</span>
                  </div>
                  <div className="notification-delivery-status">
                    <span>{formatDate(delivery.createdAt)} · Ýetirildi</span>
                    <span>{delivery.readAt ? `Okaldy: ${formatDate(delivery.readAt)}` : 'Entäk okalmady'}</span>
                  </div>
                </article>
              )) : (
                <p className="notification-delivery-empty">Häzirlikçe iberilen duýduryş ýok.</p>
              )}
            </section>
          )}
          {isLoading && <div className="notification-loading"><LoaderCircle size={16} className="animate-spin" /></div>}
          <div className="notification-list">
            {notifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                onClick={() => openNotification(notification)}
                className={`notification-item${notification.readAt ? '' : ' is-unread'}`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="notification-title">
                      {!notification.readAt && <span className="notification-unread-dot" />}
                      {notification.title}
                    </span>
                    <span className="notification-message">{notification.message}</span>
                    <span className="notification-date">{formatDate(notification.createdAt)}</span>
                  </span>
                  {notification.readAt && <Check size={15} className="notification-read-check" />}
                </span>
              </button>
            ))}
            {!notifications.length && !error && (
              <p className="notification-empty">Häzirlikçe duýduryş ýok.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
