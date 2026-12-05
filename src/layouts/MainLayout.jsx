import {
  BookOpen,
  ClipboardCheck,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  Search,
  Settings,
  Sparkles,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePreferences } from '../context/PreferencesContext.jsx';
import { sendAppNotification } from '../context/PreferencesContext.jsx';
import api from '../services/api.js';
import NotificationBell from '../components/NotificationBell.jsx';

const studentNavItems = [
  { key: 'dashboard', to: '/dashboard', icon: LayoutDashboard },
  { key: 'assistant', to: '/assistant', icon: Sparkles },
  { key: 'messages', to: '/messages', icon: MessageCircle },
  { key: 'materials', to: '/materials', icon: BookOpen },
  { key: 'attendance', to: '/attendance', icon: ClipboardCheck },
  { key: 'announcements', to: '/announcements', icon: Megaphone },
  { key: 'profile', to: '/profile', icon: UserRound },
  { key: 'settings', to: '/settings', icon: Settings },
];

const adminNavItems = [
  { key: 'adminDashboard', to: '/admin', icon: LayoutDashboard },
  { key: 'students', to: '/students', icon: UsersRound },
  { key: 'materials', to: '/materials', icon: BookOpen },
  { key: 'attendance', to: '/attendance', icon: ClipboardCheck },
  { key: 'announcements', to: '/announcements', icon: Megaphone },
  { key: 'profile', to: '/profile', icon: UserRound },
  { key: 'settings', to: '/settings', icon: Settings },
];

function Sidebar({ mobile = false, onNavigate }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t } = usePreferences();
  const navItems = user?.role === 'SUPER_ADMIN' ? adminNavItems : studentNavItems;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside className={`app-sidebar${mobile ? ' app-sidebar-mobile' : ''}`} aria-label={t('workspace')}>
      <div className="sidebar-brand">
        <img src={`${import.meta.env.BASE_URL}oguz-university-logo.png`} alt="" className="sidebar-logo" />
        <div className="sidebar-brand-copy">
          <strong>OGUZ <span>AI</span></strong>
          <small>University assistant</small>
        </div>
        {mobile && (
          <button
            type="button"
            className="icon-button sidebar-close"
            onClick={onNavigate}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="sidebar-section-label">{t('workspace')}</div>
      <nav className="sidebar-nav">
        {navItems.map(({ key, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{t(key)}</span>
            <ChevronRight className="sidebar-link-chevron" size={15} />
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-profile">
        <div className="profile-avatar">{user?.name?.trim()?.[0]?.toLocaleUpperCase() || 'U'}</div>
        <div className="sidebar-profile-copy">
          <strong>{user?.name || t('nameUnavailable')}</strong>
          <span>{user?.email || 'student@university.ai'}</span>
        </div>
        <button type="button" className="icon-button logout-button" onClick={handleLogout} aria-label={t('logout')} title={t('logout')}>
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}

export default function MainLayout({ children }) {
  const { user } = useAuth();
  const { t } = usePreferences();
  const location = useLocation();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const knownAnnouncements = useRef(null);
  const navItems = user?.role === 'SUPER_ADMIN' ? adminNavItems : studentNavItems;
  const currentPage = navItems.find(({ to }) => to === location.pathname);
  const pageLabel = currentPage ? t(currentPage.key) : 'OGUZ AI';

  useEffect(() => {
    if (!isMobileNavOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsMobileNavOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileNavOpen]);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    const checkAnnouncements = async () => {
      try {
        const { data } = await api.get('/announcements');
        if (!active) return;
        const announcements = data.announcements || [];
        if (knownAnnouncements.current) {
          announcements.forEach((announcement) => {
            if (!knownAnnouncements.current.has(String(announcement.id))) {
              sendAppNotification('announcements', announcement.title, announcement.content);
            }
          });
        }
        knownAnnouncements.current = new Set(announcements.map((announcement) => String(announcement.id)));
      } catch (error) {
        if (active) console.error('Announcement notification check failed:', error.response?.status || error.message);
      }
    };
    checkAnnouncements();
    const timer = window.setInterval(checkAnnouncements, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user?.id]);

  return (
    <div className="app-shell">
      <Sidebar />

      {isMobileNavOpen && (
        <div className="mobile-nav-overlay" onClick={() => setIsMobileNavOpen(false)}>
          <Sidebar mobile onNavigate={() => setIsMobileNavOpen(false)} />
        </div>
      )}

      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-leading">
            <button
              type="button"
              className="icon-button mobile-menu-button"
              onClick={() => setIsMobileNavOpen(true)}
              aria-label={t('workspace')}
              aria-expanded={isMobileNavOpen}
            >
              <Menu size={20} />
            </button>
            <div className="topbar-context">
              <span className="topbar-eyebrow">OGUZ AI <span>/</span> {t('workspace')}</span>
              <strong>{pageLabel}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <NotificationBell />
            <span className="topbar-search-hint"><Search size={16} /> <span>Okuw işleriňi dolandyr</span></span>
            <div className="topbar-user">
              <span className="profile-avatar">{user?.name?.trim()?.[0]?.toLocaleUpperCase() || 'U'}</span>
              <span className="topbar-user-copy">
                <strong>{user?.name || t('nameUnavailable')}</strong>
                <small>{user?.role === 'SUPER_ADMIN' ? t('admin') : t('student')}</small>
              </span>
            </div>
          </div>
        </header>

        <main className="app-content">
          <div className="page-enter" key={location.pathname}>{children}</div>
          <footer className="app-footer">
            <span>© {new Date().getFullYear()} OGUZ AI</span>
            <span>Oguz Han Engineering and Technology University</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
