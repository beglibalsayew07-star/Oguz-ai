import {
  Accessibility, Bell, Bot, Camera, CircleHelp, Database, Download, Info, Languages,
  LogOut, Palette, Shield, UserRound, X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import packageInfo from '../../package.json';
import { useAuth } from '../context/AuthContext.jsx';
import { usePreferences } from '../context/PreferencesContext.jsx';
import api from '../services/api.js';

const serverBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

const categories = [
  ['appearance', Palette], ['language', Languages], ['notifications', Bell],
  ['privacy', Shield], ['account', UserRound], ['ai', Bot],
  ['accessibility', Accessibility], ['data', Database], ['about', Info],
];

function SettingCard({ title, description, children }) {
  return (
    <section className="settings-card">
      <div className="settings-card-heading">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      <div className="settings-card-content">{children}</div>
    </section>
  );
}

function Toggle({ label, checked, onChange, disabled = false, hint }) {
  return (
    <label className={`settings-toggle-row${disabled ? ' is-disabled' : ''}`}>
      <span className="settings-toggle-copy">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="settings-switch" aria-hidden="true" />
    </label>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <label className="settings-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
    </label>
  );
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { preferences, updatePreference, updateNotification, t } = usePreferences();
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('appearance');
  const [profile, setProfile] = useState(null);
  const [aiInfo, setAiInfo] = useState(null);
  const [dataInfo, setDataInfo] = useState(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [loadingError, setLoadingError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const pushSupported = 'Notification' in window;

  const showFeedback = (message, isError = false) => {
    setFeedback(message);
    setFeedbackIsError(isError);
  };

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get('/profile'),
      api.get('/settings/ai'),
      api.get('/settings/data'),
    ]).then((results) => {
      if (!active) return;
      const [profileResult, aiResult, dataResult] = results;
      if (profileResult.status === 'fulfilled') setProfile(profileResult.value.data.profile);
      if (aiResult.status === 'fulfilled') setAiInfo(aiResult.value.data);
      if (dataResult.status === 'fulfilled') setDataInfo(dataResult.value.data);
      const failedRequest = results.find((result) => result.status === 'rejected');
      if (failedRequest) setLoadingError(failedRequest.reason.response?.data?.message || t('loadFailed'));
      setIsLoadingSettings(false);
    });
    return () => { active = false; };
  }, [t]);

  const savePassword = async (event) => {
    event.preventDefault();
    showFeedback('');
    if (password.newPassword !== password.confirmPassword) {
      showFeedback(t('passwordMismatch'), true);
      return;
    }
    if (password.newPassword.length < 8) {
      showFeedback(t('passwordLength'), true);
      return;
    }
    setIsSavingPassword(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showFeedback(t('passwordChanged'));
    } catch (error) {
      showFeedback(error.response?.data?.message || t('loadFailed'), true);
    } finally {
      setIsSavingPassword(false);
    }
  };

  const toggleBrowserPush = async (enabled) => {
    if (!pushSupported) return;
    if (!enabled) {
      updateNotification('browserPush', false);
      return;
    }
    try {
      const permission = Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;
      if (permission === 'granted') {
        updateNotification('browserPush', true);
        showFeedback('');
      } else {
        updateNotification('browserPush', false);
        showFeedback(t('permissionDenied'), true);
      }
    } catch {
      updateNotification('browserPush', false);
      showFeedback(t('permissionDenied'), true);
    }
  };

  const exportData = async () => {
    setIsWorking(true);
    showFeedback('');
    try {
      const { data } = await api.get('/settings/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'oguz-ai-data-export.json';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      showFeedback(t('exported'));
    } catch (error) {
      showFeedback(error.response?.data?.message || t('loadFailed'), true);
    } finally {
      setIsWorking(false);
    }
  };

  const clearHistory = async () => {
    if (!window.confirm(t('confirmClear'))) return;
    setIsWorking(true);
    showFeedback('');
    try {
      await api.delete('/ai/conversations');
      window.dispatchEvent(new CustomEvent('oguz:ai-history-cleared'));
      const { data } = await api.get('/settings/data');
      setDataInfo(data);
      showFeedback(t('historyCleared'));
    } catch (error) {
      showFeedback(error.response?.data?.message || t('loadFailed'), true);
    } finally {
      setIsWorking(false);
    }
  };

  const updateNotifyAll = (enabled) => {
    updateNotification('enabled', enabled);
  };

  const uploadProfilePicture = async (file) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showFeedback(t('pictureTooLarge'), true);
      return;
    }

    setIsWorking(true);
    showFeedback('');
    try {
      const formData = new FormData();
      formData.append('profilePicture', file);
      const { data } = await api.post('/profile/picture', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile((current) => ({ ...current, profilePicture: data.profilePicture }));
      showFeedback(t('pictureUpdated'));
    } catch (error) {
      showFeedback(error.response?.data?.message || t('loadFailed'), true);
    } finally {
      setIsWorking(false);
    }
  };

  const categoryDescriptionKeys = {
    appearance: 'themeDescription',
    language: 'languageDescription',
    notifications: 'notificationDescription',
    privacy: 'securityInfo',
    account: 'accountDescription',
    ai: 'aiDescription',
    accessibility: 'accessibilityDescription',
    data: 'dataDescription',
    about: 'aboutDescription',
  };

  const renderCategory = () => {
    switch (activeCategory) {
      case 'appearance':
        return <SettingCard title={t('theme')} description={t('themeDescription')}>
          <SelectField label={t('theme')} value={preferences.theme} onChange={(value) => updatePreference('theme', value)}
            options={ [['light', t('light')], ['dark', t('dark')], ['system', t('system')]] } />
        </SettingCard>;
      case 'language':
        return <SettingCard title={t('language')} description={t('languageDescription')}>
          <SelectField label={t('language')} value={preferences.language} onChange={(value) => updatePreference('language', value)}
            options={ [['tk', 'Türkmençe'], ['en', 'English'], ['ru', 'Русский']] } />
        </SettingCard>;
      case 'notifications':
        return <SettingCard title={t('notifications')} description={t('notificationDescription')}>
          <Toggle label={t('enableNotifications')} checked={preferences.notifications.enabled} onChange={updateNotifyAll} />
          <Toggle label={t('messageNotifications')} checked={preferences.notifications.messages} disabled={!preferences.notifications.enabled} onChange={(value) => updateNotification('messages', value)} />
          <Toggle label={t('announcementNotifications')} checked={preferences.notifications.announcements} disabled={!preferences.notifications.enabled} onChange={(value) => updateNotification('announcements', value)} />
          <Toggle label={t('assignmentNotifications')} checked={preferences.notifications.assignments} disabled={!preferences.notifications.enabled} onChange={(value) => updateNotification('assignments', value)} />
          <Toggle label={t('courseNotifications')} checked={preferences.notifications.courses} disabled={!preferences.notifications.enabled} onChange={(value) => updateNotification('courses', value)} />
          <Toggle label={t('soundNotifications')} checked={preferences.notifications.sound} disabled={!preferences.notifications.enabled} onChange={(value) => updateNotification('sound', value)} />
          <Toggle label={t('browserNotifications')} checked={preferences.notifications.browserPush} disabled={!pushSupported || !preferences.notifications.enabled} onChange={toggleBrowserPush}
            hint={pushSupported ? t('browserNotificationHint') : t('unsupportedBrowser')} />
        </SettingCard>;
      case 'privacy':
        return <>
          <SettingCard title={t('changePassword')} description={t('securityInfo')}>
            <form className="settings-password-form" onSubmit={savePassword}>
              <label className="settings-field"><span>{t('currentPassword')}</span><input type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))} /></label>
              <label className="settings-field"><span>{t('newPassword')}</span><input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password.newPassword} onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))} /></label>
              <label className="settings-field"><span>{t('confirmPassword')}</span><input type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password.confirmPassword} onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))} /></label>
              <button className="settings-primary-button" disabled={isSavingPassword}>{isSavingPassword ? '…' : t('changePassword')}</button>
            </form>
          </SettingCard>
          <SettingCard title={t('privacy')} description={t('unsupportedSessions')}>
            <div className="settings-inline-action"><p>{t('securityInfo')}</p><button className="settings-secondary-button" type="button" onClick={() => { logout(); navigate('/login', { replace: true }); }}><LogOut size={16} />{t('logoutCurrent')}</button></div>
          </SettingCard>
        </>;
      case 'account':
        return <SettingCard title={t('accountInfo')} description={t('accountDescription')}>
          {profile ? <div className="settings-account-grid">
            <div className="settings-account-identity">
              {profile.profilePicture ? <img src={profile.profilePicture.startsWith('http') ? profile.profilePicture : `${serverBaseUrl}${profile.profilePicture}`} alt="" /> : <span>{profile.name?.[0]?.toUpperCase() || 'U'}</span>}
              <div><strong>{profile.name || t('nameUnavailable')}</strong><small>{profile.email}</small></div>
            </div>
            <div className="settings-info-grid">
              <p><span>{t('fullName')}</span><strong>{profile.name || t('nameUnavailable')}</strong></p>
              <p><span>{t('email')}</span><strong>{profile.email}</strong></p>
              <p><span>{t('role')}</span><strong>{user?.role === 'SUPER_ADMIN' ? t('admin') : t('student')}</strong></p>
              <p><span>{t('createdAt')}</span><strong>{profile.createdAt ? new Date(profile.createdAt).toLocaleDateString(preferences.language) : t('nameUnavailable')}</strong></p>
            </div>
            <div className="settings-account-actions">
              <Link className="settings-secondary-button" to="/profile"><UserRound size={16} />{t('editProfile')}</Link>
              <label className={`settings-secondary-button${isWorking ? ' is-disabled' : ''}`}>
                <Camera size={16} />{t('changePicture')}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={isWorking}
                  aria-label={t('changePicture')}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    uploadProfilePicture(file);
                    event.target.value = '';
                  }}
                />
              </label>
            </div>
          </div> : <p className="settings-muted">{isLoadingSettings ? t('settingsLoading') : loadingError || t('profileLoadFailed')}</p>}
        </SettingCard>;
      case 'ai':
        return <SettingCard title={t('ai')} description={t('aiDescription')}>
          <SelectField label={t('responseLanguage')} value={preferences.aiResponseLanguage} onChange={(value) => updatePreference('aiResponseLanguage', value)}
            options={ [['auto', t('automatic')], ['tk', 'Türkmençe'], ['en', 'English'], ['ru', 'Русский']] } />
          <Toggle label={t('conversationHistory')} hint={t('conversationHistoryHint')} checked={preferences.aiHistoryEnabled} onChange={(value) => updatePreference('aiHistoryEnabled', value)} />
          <div className="settings-status-list">
            <p><span>{t('aiModel')}</span><strong>{aiInfo?.model || t('nameUnavailable')}</strong></p>
            <p><span>{t('aiStatus')}</span><strong>{aiInfo?.availability === 'not_checked' ? t('notVerified') : t('nameUnavailable')}</strong></p>
            <p><span>{t('apiConfiguration')}</span><strong>{aiInfo ? t(aiInfo.configured ? 'configured' : 'notConfigured') : t('nameUnavailable')}</strong></p>
          </div>
          <Toggle label={t('voiceResponses')} checked={false} disabled onChange={() => {}} hint={t('unsupportedVoice')} />
        </SettingCard>;
      case 'accessibility':
        return <SettingCard title={t('accessibility')} description={t('accessibilityDescription')}>
          <SelectField label={t('fontSize')} value={preferences.fontSize} onChange={(value) => updatePreference('fontSize', value)}
            options={ [['small', t('small')], ['medium', t('medium')], ['large', t('large')]] } />
          <Toggle label={t('animations')} checked={preferences.animations} onChange={(value) => updatePreference('animations', value)} />
          <Toggle label={t('reducedMotion')} checked={preferences.reducedMotion} onChange={(value) => updatePreference('reducedMotion', value)} />
        </SettingCard>;
      case 'data':
        return <SettingCard title={t('data')} description={t('dataDescription')}>
          <div className="settings-status-list"><p><span>{t('storageUsed')}</span><strong>{dataInfo ? formatBytes(dataInfo.conversationBytes) : t('nameUnavailable')}</strong></p></div>
          <p className="settings-muted">{t('storageUnavailable')}</p>
          <div className="settings-data-actions">
            <div><strong>{t('clearHistory')}</strong><p>{t('clearHistoryHint')}</p></div>
            <button type="button" className="settings-danger-button" disabled={isWorking} onClick={clearHistory}><X size={15} />{t('clear')}</button>
          </div>
          <button type="button" className="settings-secondary-button" disabled={isWorking} onClick={exportData}><Download size={16} />{t('exportData')}</button>
        </SettingCard>;
      case 'about':
        return <SettingCard title="OGUZ AI" description={t('aboutDescription')}>
          <div className="settings-status-list"><p><span>{t('version')}</span><strong>{import.meta.env.VITE_APP_VERSION || packageInfo.version}</strong></p></div>
          <div className="settings-about-support"><CircleHelp size={18} /><div><strong>{t('support')}</strong><p>{t('supportHint')}</p></div></div>
          <p className="settings-muted">{t('copyright').replace('2026', String(new Date().getFullYear()))}</p>
        </SettingCard>;
      default:
        return null;
    }
  };

  return (
    <div className="settings-page">
      <PageHeader title={t('settings')} description={t('settingsDescription')} />
      {feedback && <p className={`settings-feedback${feedbackIsError ? ' settings-feedback-error' : ''}`} role={feedbackIsError ? 'alert' : 'status'}>{feedback}</p>}
      {loadingError && <p className="settings-feedback settings-feedback-error" role="alert">{loadingError}</p>}
      <div className="settings-layout">
        <nav className="settings-categories" aria-label={t('settings')}>
          {categories.map(([key, Icon]) => (
            <button key={key} type="button" className={activeCategory === key ? 'is-active' : ''} aria-current={activeCategory === key ? 'page' : undefined} onClick={() => setActiveCategory(key)}>
              <Icon size={17} /><span>{t(key)}</span>
            </button>
          ))}
        </nav>
        <div className="settings-content">
          <div className="settings-section-title"><div><h2>{t(activeCategory)}</h2><p>{t(categoryDescriptionKeys[activeCategory])}</p></div></div>
          {renderCategory()}
        </div>
      </div>
    </div>
  );
}
