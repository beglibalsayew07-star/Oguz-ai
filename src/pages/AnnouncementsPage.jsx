import {
  Bell,
  CalendarDays,
  LoaderCircle,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

function formatDate(value) {
  if (!value) return 'Sene görkezilmedi';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Sene görkezilmedi';
  return new Intl.DateTimeFormat('tk-TM', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function AnnouncementEditor({ announcement, onClose, onSave }) {
  const [title, setTitle] = useState(announcement?.title || '');
  const [content, setContent] = useState(announcement?.content || '');
  const [category, setCategory] = useState(announcement?.category || 'Umumy');
  const [isPublished, setIsPublished] = useState(announcement ? Boolean(announcement.isPublished) : true);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await onSave({
        title: title.trim(),
        content: content.trim(),
        category: category.trim(),
        isPublished,
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Bildiriş ýatda saklanyp bilinmedi.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="feature-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="feature-modal" role="dialog" aria-modal="true" aria-labelledby="announcement-editor-title">
        <div className="feature-modal-header">
          <div>
            <p className="feature-modal-eyebrow">Administrator üçin</p>
            <h2 id="announcement-editor-title">{announcement ? 'Bildirişi üýtget' : 'Täze bildiriş'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Ýap">
            <X size={18} />
          </button>
        </div>
        <form className="feature-modal-content feature-editor-form" onSubmit={submit}>
          <label>
            <span>Bildirişiň ady</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
            <small>{title.length}/200</small>
          </label>
          <label>
            <span>Bildirişiň mazmuny</span>
            <textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={10000} rows={8} required />
            <small>{content.length}/10000</small>
          </label>
          <label>
            <span>Kategoriýa</span>
            <input value={category} onChange={(event) => setCategory(event.target.value)} maxLength={100} required />
            <small>{category.length}/100</small>
          </label>
          <label>
            <span>Ýaýlanyş ýagdaýy</span>
            <select value={isPublished ? 'published' : 'draft'} onChange={(event) => setIsPublished(event.target.value === 'published')}>
              <option value="published">Ýaýlanan</option>
              <option value="draft">Taslama (ýaýlanmadyk)</option>
            </select>
            <small>Ýaýlanan bildiriş ähli talyplara görkezilýär.</small>
          </label>
          {error && <p role="alert" className="feature-error">{error}</p>}
          <div className="feature-modal-actions">
            <button type="button" className="feature-secondary-button" onClick={onClose} disabled={isSaving}>Ýatyr</button>
            <button type="submit" className="feature-primary-button" disabled={isSaving || !title.trim() || !content.trim() || !category.trim()}>
              {isSaving && <LoaderCircle size={16} className="animate-spin" />}
              {announcement ? 'Üýtgetmeleri ýatda sakla' : 'Bildirişi döret'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const [announcements, setAnnouncements] = useState([]);
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [announcementReads, setAnnouncementReads] = useState(null);
  const openedNotificationId = useRef('');

  useEffect(() => {
    let active = true;
    api.get('/announcements', { params: { search, unread: unreadOnly } })
      .then(({ data }) => {
        if (active) {
          setAnnouncements(data.announcements || []);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Bildirişler ýüklenmedi.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, unreadOnly]);

  const openAnnouncement = useCallback(async (announcement) => {
    setError('');
    try {
      const { data } = await api.get(`/announcements/${announcement.id}`);
      let announcementDetails = data.announcement;
      if (!announcementDetails.isRead) {
        await api.post(`/announcements/${announcement.id}/read`);
        setAnnouncements((current) => unreadOnly
          ? current.filter((item) => item.id !== announcement.id)
          : current.map((item) => (
            item.id === announcement.id ? { ...item, isRead: 1 } : item
          )));
        announcementDetails = { ...announcementDetails, isRead: 1 };
      }
      setSelectedAnnouncement(announcementDetails);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Bildiriş açylmady.');
    }
  }, [unreadOnly]);

  useEffect(() => {
    const announcementId = new URLSearchParams(location.search).get('open');
    if (!announcementId || isLoading || openedNotificationId.current === announcementId) return;
    const announcement = announcements.find((item) => String(item.id) === announcementId)
      || { id: Number(announcementId) };
    openedNotificationId.current = announcementId;
    openAnnouncement(announcement);
    navigate('/announcements', { replace: true });
  }, [announcements, isLoading, location.search, navigate, openAnnouncement]);

  const saveAnnouncement = async (values) => {
    if (editingAnnouncement) {
      const { data } = await api.put(`/announcements/${editingAnnouncement.id}`, values);
      const { data: listData } = await api.get('/announcements', { params: { search, unread: unreadOnly } });
      setAnnouncements(listData.announcements || []);
      if (selectedAnnouncement?.id === editingAnnouncement.id) {
        setSelectedAnnouncement((current) => ({ ...current, ...data.announcement }));
      }
    } else {
      await api.post('/announcements', values);
      const { data } = await api.get('/announcements', { params: { search, unread: unreadOnly } });
      setAnnouncements(data.announcements || []);
    }
    setEditingAnnouncement(null);
    setIsCreating(false);
  };

  const deleteAnnouncement = async (announcement) => {
    if (!window.confirm(`"${announcement.title}" bildirişini pozmalymy?`)) return;
    setError('');
    try {
      await api.delete(`/announcements/${announcement.id}`);
      setAnnouncements((current) => current.filter((item) => item.id !== announcement.id));
      if (selectedAnnouncement?.id === announcement.id) setSelectedAnnouncement(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Bildiriş pozulyp bilinmedi.');
    }
  };

  const showAnnouncementReads = async (announcement) => {
    setError('');
    try {
      const { data } = await api.get(`/announcements/${announcement.id}/reads`);
      setAnnouncementReads({ announcement, reads: data.reads || [] });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Okan talyplaryň sanawy ýüklenmedi.');
    }
  };

  return (
    <div className="announcements-page space-y-6">
      <PageHeader
        title="Bildirişler"
        description="Uniwersitet täzelikleri, möhüm habarlar we akademiki bildirişler."
      />

      {error && <p role="alert" className="feature-error">{error}</p>}

      <section className="feature-panel">
        <div className="feature-toolbar">
          <div>
            <h2>Uniwersitet bildirişleri</h2>
            <p>Soňky täzelikleri okaň we möhüm maglumatlardan habardar boluň.</p>
          </div>
          {isAdmin && (
            <button type="button" className="feature-primary-button" onClick={() => setIsCreating(true)}>
              <Plus size={17} /> Täze bildiriş
            </button>
          )}
        </div>

        <div className="feature-announcement-filters">
          <label className="feature-search">
            <Search size={16} />
            <span className="sr-only">Bildiriş gözle</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Bildiriş gözle..." />
          </label>
          <label className="feature-unread-filter">
            <input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} />
            Diňe okalmadyklary görkez
          </label>
          <span className="feature-result-count">{announcements.length} bildiriş</span>
        </div>

        {isLoading ? (
          <div className="feature-loading"><LoaderCircle size={19} className="animate-spin" /> Bildirişler ýüklenýär...</div>
        ) : announcements.length ? (
          <div className="feature-announcement-grid">
            {announcements.map((announcement) => (
              <article key={announcement.id} className={`feature-announcement-card${announcement.isRead ? '' : ' is-unread'}`}>
                <div className="feature-announcement-card-top">
                  <span className="feature-announcement-icon"><Megaphone size={18} /></span>
                  <div className="feature-announcement-badges">
                    <span className="feature-announcement-category">{announcement.category || 'Umumy'}</span>
                    {isAdmin && !announcement.isPublished && <span className="feature-announcement-draft">Taslama</span>}
                    {!announcement.isRead && <span className="feature-unread-badge"><span /> Täze</span>}
                  </div>
                </div>
                <button type="button" className="feature-announcement-open" onClick={() => openAnnouncement(announcement)}>
                  <h3>{announcement.title}</h3>
                  <p>{announcement.excerpt}</p>
                </button>
                <div className="feature-announcement-meta">
                  <span><UserRound size={14} /> {announcement.authorName || 'Administrasiýa'}</span>
                  <span><CalendarDays size={14} /> {formatDate(announcement.createdAt)}</span>
                </div>
                <div className="feature-announcement-actions">
                  <button type="button" className="feature-history-button" onClick={() => openAnnouncement(announcement)}>Doly oka</button>
                  {isAdmin && (
                    <>
                      <button type="button" className="feature-icon-action" onClick={() => setEditingAnnouncement(announcement)} aria-label="Bildirişi üýtget"><Pencil size={15} /></button>
                      <button type="button" className="feature-icon-action" onClick={() => showAnnouncementReads(announcement)} aria-label="Okan talyplary gör"><Users size={15} /></button>
                      <button type="button" className="feature-icon-action is-danger" onClick={() => deleteAnnouncement(announcement)} aria-label="Bildirişi poz"><Trash2 size={15} /></button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="feature-empty"><Bell size={24} /><p>{search || unreadOnly ? 'Gözleg ölçeglerine laýyk bildiriş ýok.' : 'Häzirlikçe bildiriş ýok.'}</p></div>
        )}
      </section>

      {selectedAnnouncement && (
        <div className="feature-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedAnnouncement(null);
        }}>
          <article className="feature-modal" role="dialog" aria-modal="true" aria-labelledby="announcement-detail-title">
            <div className="feature-modal-header">
              <div>
                <p className="feature-modal-eyebrow">OGUZ AI · Bildiriş</p>
                <h2 id="announcement-detail-title">{selectedAnnouncement.title}</h2>
                <p>{selectedAnnouncement.authorName || 'Administrasiýa'} · {formatDate(selectedAnnouncement.createdAt)}</p>
                <p>{selectedAnnouncement.category || 'Umumy'}{isAdmin && !selectedAnnouncement.isPublished ? ' · Taslama' : ''}</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setSelectedAnnouncement(null)} aria-label="Ýap">
                <X size={18} />
              </button>
            </div>
            <div className="feature-announcement-detail">{selectedAnnouncement.content}</div>
            {isAdmin && (
              <div className="feature-modal-actions">
                <button type="button" className="feature-secondary-button" onClick={() => {
                  setEditingAnnouncement(selectedAnnouncement);
                  setSelectedAnnouncement(null);
                }}>
                  <Pencil size={15} /> Üýtget
                </button>
                <button type="button" className="feature-secondary-button is-danger" onClick={() => deleteAnnouncement(selectedAnnouncement)}>
                  <Trash2 size={15} /> Poz
                </button>
              </div>
            )}
          </article>
        </div>
      )}

      {announcementReads && (
        <div className="feature-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAnnouncementReads(null);
        }}>
          <section className="feature-modal material-downloads-modal" role="dialog" aria-modal="true" aria-labelledby="announcement-readers-title">
            <div className="feature-modal-header">
              <div>
                <p className="feature-modal-eyebrow">Okaýan talyplar</p>
                <h2 id="announcement-readers-title">{announcementReads.announcement.title}</h2>
                <p>{announcementReads.reads.length} talyp okady</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setAnnouncementReads(null)} aria-label="Ýap"><X size={18} /></button>
            </div>
            <div className="material-download-list">
              {announcementReads.reads.length ? announcementReads.reads.map((reader) => (
                <div key={reader.studentId}>
                  <strong>{reader.studentName}</strong>
                  <span>{reader.universityStudentId || `ID: ${reader.studentId}`}</span>
                  <time>{formatDate(reader.readAt)}</time>
                </div>
              )) : <p className="feature-empty">Bu bildirişi entek hiç bir talyp okamady.</p>}
            </div>
          </section>
        </div>
      )}

      {(isCreating || editingAnnouncement) && (
        <AnnouncementEditor
          announcement={editingAnnouncement}
          onClose={() => {
            setIsCreating(false);
            setEditingAnnouncement(null);
          }}
          onSave={saveAnnouncement}
        />
      )}
    </div>
  );
}
