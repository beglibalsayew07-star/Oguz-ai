/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'oguz_preferences';
const supportedThemes = new Set(['light', 'dark', 'system']);
const supportedLanguages = new Set(['tk', 'en', 'ru']);
const supportedFontSizes = new Set(['small', 'medium', 'large']);
const supportedResponseLanguages = new Set(['auto', 'tk', 'en', 'ru']);
const defaults = {
  theme: 'system',
  language: 'tk',
  notifications: {
    enabled: true,
    messages: true,
    announcements: true,
    assignments: true,
    courses: true,
    sound: false,
    browserPush: false,
  },
  fontSize: 'medium',
  animations: true,
  reducedMotion: false,
  aiResponseLanguage: 'auto',
  aiHistoryEnabled: true,
};

const dictionaries = {
  tk: {
    dashboard: 'Baş sahypa', adminDashboard: 'Administrator paneli', assistant: 'AI kömekçisi', students: 'Talyplar', messages: 'Habarlar',
    courses: 'Meniň derslerim', materials: 'Okuw materiallary', attendance: 'Gatnaşyk',
    announcements: 'Bildirişler', profile: 'Meniň profilim', settings: 'Sazlamalar',
    workspace: 'Iş meýdançasy', logout: 'Ulgamdan çykmak', settingsDescription: 'OGUZ AI tejribäňizi öz islegiňize görä sazlaň.',
    appearance: 'Daşky görnüş', language: 'Dil', notifications: 'Duýduryşlar', privacy: 'Howpsuzlyk',
    account: 'Hasap', ai: 'AI kömekçisi', accessibility: 'Elýeterlilik', data: 'Maglumatlar',
    about: 'OGUZ AI barada', light: 'Açyk', dark: 'Garaňky', system: 'Ulgam boýunça',
    theme: 'Tema', save: 'Ýatda sakla', cancel: 'Ýatyr', currentPassword: 'Häzirki parol',
    newPassword: 'Täze parol', confirmPassword: 'Täze paroly tassykla', changePassword: 'Paroly täzele',
    editProfile: 'Profili redaktirle', accountInfo: 'Hasap maglumatlary', fullName: 'Doly ady',
    email: 'E-poçta', role: 'Roly', createdAt: 'Hasap döredilen senesi', manageProfile: 'Profili dolandyr',
    enableNotifications: 'Ähli duýduryşlary işlet', messageNotifications: 'Täze habarlar',
    announcementNotifications: 'Täze bildirişler', assignmentNotifications: 'Tabşyryklar',
    courseNotifications: 'Ders täzelikleri', soundNotifications: 'Sesli duýduryşlar',
    browserNotifications: 'Brauzer duýduryşlary', unsupportedSessions: 'Işjeň sessiýalaryň sanawy elýeterli däl.',
    browserNotificationHint: 'Diňe OGUZ AI açyk wagtynda işleýär.',
    logoutCurrent: 'Bu enjamdan çyk', securityInfo: 'Hasabyňyz JWT arkaly goragly. Parollar serwerde howpsuz hash görnüşinde saklanýar.',
    responseLanguage: 'Jogap dili', conversationHistory: 'Söhbet taryhyny ýazga almak',
    conversationHistoryHint: 'Öçürilende täze söhbetler serwerde saklanmaz we öňki taryh ulanylmaz.',
    voiceResponses: 'Sesli jogaplar', unsupportedVoice: 'Sesli jogaplar häzirki wagtda goldanylmaýar.',
    aiModel: 'AI modeli', aiStatus: 'Hyzmat ýagdaýy', notVerified: 'Häzirki wagtda barlanmady',
    fontSize: 'Şrift ölçegi', small: 'Kiçi', medium: 'Orta', large: 'Uly',
    animations: 'Animasiýalary işlet', reducedMotion: 'Az hereket režimi',
    dataDescription: 'Diňe öz hasabyňyzyň maglumatlaryna elýeterlilik bar.',
    storageUsed: 'Söhbet maglumatlarynyň göwrümi', storageUnavailable: 'Umumy hasap ammary hasaplanmaýar.',
    clearHistory: 'AI söhbet taryhyny poz', clearHistoryHint: 'Bu amal ähli AI söhbetleriňizi pozar we yzyna gaýtaryp bolmaz.',
    clear: 'Poz', exportData: 'Maglumatlary eksport et', exported: 'Maglumatlar eksport edildi.',
    confirmClear: 'Ähli AI söhbet taryhyny pozmak isleýärsiňizmi? Bu amal yzyna gaýtarylmaýar.',
    nameUnavailable: 'Ýüklenmedi', student: 'Talyp', admin: 'Administrator',
    aboutDescription: 'Okuw we uniwersitet durmuşyny goldaýan emeli aň kömekçisi.',
    version: 'Wersiýa', support: 'Kömek we goldaw', supportHint: 'Tehniki goldaw üçin uniwersitetiňiziň administratoryna ýüz tutuň.',
    copyright: '© 2026 OGUZ AI. Ähli hukuklar goralan.',
    passwordChanged: 'Parol üstünlikli täzelendi.', saved: 'Sazlamalar ýatda saklandy.',
    permissionDenied: 'Brauzer duýduryşlaryna rugsat berilmedi.', loadFailed: 'Sazlamalary ýüklemek başartmady.',
    profileLoadFailed: 'Hasap maglumatlary ýüklenmedi.', passwordMismatch: 'Täze parollar gabat gelenok.',
    passwordLength: 'Täze parol azyndan 8 nyşan bolmaly.', historyCleared: 'AI söhbet taryhy pozuldy.',
    pageDashboard: 'Baş sahypa', pageDashboardDescription: 'Okuw maglumatlaryňy we gündelik işleriňi bir ýerden dolandyr.',
    pageMessages: 'Habarlar', pageMessagesDescription: 'Uniwersitetdäki talyplar bilen şahsy söhbetler.',
    pageStudents: 'Talyplar', pageStudentsDescription: 'Maglumatlar bazasynda hasaba alnan talyplar.',
    pageCourses: 'Meniň derslerim', pageCoursesDescription: 'Dersler, ösüş we bellikler.',
    pageMaterials: 'Okuw materiallary', pageMaterialsDescription: 'PDF we DOCX faýllaryny sakla, gözle we dolandyr.',
    pageAttendance: 'Gatnaşyk', pageAttendanceDescription: 'Dersler boýunça talyplaryň gatnaşygyny görüň we gündelik bellige alyň.',
    pageAnnouncements: 'Bildirişler', pageAnnouncementsDescription: 'Uniwersitet täzelikleri, möhüm habarlar we akademiki bildirişler.',
    pageAssistant: 'Emeli aň kömekçisi', pageAssistantDescription: 'Okuwda, testde we akademiki meselelerde kömek alyň.',
    pageProfile: 'Meniň profilim', pageProfileDescription: 'Şahsy we okuw maglumatlaryňyzy görüň hem-de täzeläň.',
    themeDescription: 'Programmany doly ulgamda ulanmak üçin tema saýlaň.',
    languageDescription: 'Programma üçin görkezilýän dili saýlaň.',
    notificationDescription: 'Bu enjamda haýsy duýduryşlaryň işjeň bolmalydygyny saýlaň.',
    aiDescription: 'OGUZ AI bilen söhbet tejribäňizi sazlaň.',
    accessibilityDescription: 'Okamak we hereket sazlamalaryny öz islegiňize görä üýtgediň.',
    accountDescription: 'Hasap maglumatlaryňyz we surat dolandyryşy.',
    settingsLoading: 'Sazlamalar ýüklenýär...',
    changePicture: 'Profil suratyny üýtget',
    pictureTooLarge: 'Surat 3 MB-dan uly bolmaly däl.',
    pictureUpdated: 'Profil suraty üstünlikli täzelendi.',
    automatic: 'Awtomatiki',
    apiConfiguration: 'AI hyzmatynyň sazlamasy',
    configured: 'Sazlanan',
    notConfigured: 'Sazlanmadyk',
    unsupportedBrowser: 'Bu brauzer duýduryşlary goldamaýar.',
  },
  en: {
    dashboard: 'Dashboard', adminDashboard: 'Admin dashboard', assistant: 'AI Assistant', students: 'Students', messages: 'Messages',
    courses: 'My courses', materials: 'Study materials', attendance: 'Attendance',
    announcements: 'Announcements', profile: 'My profile', settings: 'Settings',
    workspace: 'Workspace', logout: 'Log out', settingsDescription: 'Personalize your OGUZ AI experience.',
    appearance: 'Appearance', language: 'Language', notifications: 'Notifications', privacy: 'Privacy & security',
    account: 'Account', ai: 'AI assistant', accessibility: 'Accessibility', data: 'Data', about: 'About OGUZ AI',
    light: 'Light', dark: 'Dark', system: 'System default', theme: 'Theme', save: 'Save', cancel: 'Cancel',
    currentPassword: 'Current password', newPassword: 'New password', confirmPassword: 'Confirm new password',
    changePassword: 'Change password', editProfile: 'Edit profile', accountInfo: 'Account information',
    fullName: 'Full name', email: 'Email', role: 'Role', createdAt: 'Account created', manageProfile: 'Manage profile',
    enableNotifications: 'Enable all notifications', messageNotifications: 'New messages',
    announcementNotifications: 'New announcements', assignmentNotifications: 'Assignments',
    courseNotifications: 'Course updates', soundNotifications: 'Sound notifications',
    browserNotifications: 'Browser notifications', unsupportedSessions: 'Active session listing is unavailable.',
    browserNotificationHint: 'Notifications work only while OGUZ AI is open.',
    logoutCurrent: 'Log out on this device', securityInfo: 'Your account is protected with JWT. Passwords are securely hashed on the server.',
    responseLanguage: 'Response language', conversationHistory: 'Save conversation history',
    conversationHistoryHint: 'When off, new conversations are not stored and previous history is not used.',
    voiceResponses: 'Voice responses', unsupportedVoice: 'Voice responses are not currently supported.',
    aiModel: 'AI model', aiStatus: 'Service status', notVerified: 'Not currently verified',
    fontSize: 'Font size', small: 'Small', medium: 'Medium', large: 'Large',
    animations: 'Enable animations', reducedMotion: 'Reduced motion',
    dataDescription: 'You can access only data belonging to your account.',
    storageUsed: 'Conversation data size', storageUnavailable: 'Total account storage is not measured.',
    clearHistory: 'Clear AI conversation history', clearHistoryHint: 'This permanently deletes all your AI conversations.',
    clear: 'Clear', exportData: 'Export my data', exported: 'Data exported.',
    confirmClear: 'Delete all AI conversation history? This cannot be undone.',
    nameUnavailable: 'Unavailable', student: 'Student', admin: 'Administrator',
    aboutDescription: 'An AI assistant supporting study and university life.',
    version: 'Version', support: 'Help & support', supportHint: 'Contact your university administrator for technical support.',
    copyright: '© 2026 OGUZ AI. All rights reserved.',
    passwordChanged: 'Password changed successfully.', saved: 'Preferences saved.',
    permissionDenied: 'Browser notifications permission was denied.', loadFailed: 'Could not load settings.',
    profileLoadFailed: 'Could not load account information.', passwordMismatch: 'New passwords do not match.',
    passwordLength: 'New password must be at least 8 characters.', historyCleared: 'Conversation history cleared.',
    pageDashboard: 'Dashboard', pageDashboardDescription: 'Manage your study information and daily work in one place.',
    pageMessages: 'Messages', pageMessagesDescription: 'Private conversations with students across your university.',
    pageStudents: 'Students', pageStudentsDescription: 'Students registered in the database.',
    pageCourses: 'My courses', pageCoursesDescription: 'Courses, progress, and notes.',
    pageMaterials: 'Study materials', pageMaterialsDescription: 'Store, search, and manage PDF and DOCX files.',
    pageAttendance: 'Attendance', pageAttendanceDescription: 'View and record student attendance by course.',
    pageAnnouncements: 'Announcements', pageAnnouncementsDescription: 'University news, important messages, and academic announcements.',
    pageAssistant: 'AI Assistant', pageAssistantDescription: 'Get help with studying, tests, and academic questions.',
    pageProfile: 'My profile', pageProfileDescription: 'View and update your personal and academic information.',
    themeDescription: 'Choose a theme for the entire application.',
    languageDescription: 'Choose the language displayed throughout the application.',
    notificationDescription: 'Choose which notifications are enabled on this device.',
    aiDescription: 'Configure your OGUZ AI conversation preferences.',
    accessibilityDescription: 'Adjust reading comfort and motion preferences.',
    accountDescription: 'Manage your account information and profile picture.',
    settingsLoading: 'Loading settings...',
    changePicture: 'Change profile picture',
    pictureTooLarge: 'The image must be no larger than 3 MB.',
    pictureUpdated: 'Profile picture updated successfully.',
    automatic: 'Automatic',
    apiConfiguration: 'AI service configuration',
    configured: 'Configured',
    notConfigured: 'Not configured',
    unsupportedBrowser: 'This browser does not support notifications.',
  },
  ru: {
    dashboard: 'Главная', adminDashboard: 'Панель администратора', assistant: 'ИИ-помощник', students: 'Студенты', messages: 'Сообщения',
    courses: 'Мои курсы', materials: 'Учебные материалы', attendance: 'Посещаемость',
    announcements: 'Объявления', profile: 'Мой профиль', settings: 'Настройки',
    workspace: 'Рабочее пространство', logout: 'Выйти', settingsDescription: 'Настройте OGUZ AI под себя.',
    appearance: 'Внешний вид', language: 'Язык', notifications: 'Уведомления', privacy: 'Конфиденциальность и безопасность',
    account: 'Аккаунт', ai: 'ИИ-помощник', accessibility: 'Специальные возможности', data: 'Данные', about: 'О OGUZ AI',
    light: 'Светлая', dark: 'Тёмная', system: 'Системная', theme: 'Тема', save: 'Сохранить', cancel: 'Отмена',
    currentPassword: 'Текущий пароль', newPassword: 'Новый пароль', confirmPassword: 'Подтвердите новый пароль',
    changePassword: 'Изменить пароль', editProfile: 'Изменить профиль', accountInfo: 'Информация аккаунта',
    fullName: 'Полное имя', email: 'Эл. почта', role: 'Роль', createdAt: 'Дата создания аккаунта', manageProfile: 'Настроить профиль',
    enableNotifications: 'Включить все уведомления', messageNotifications: 'Новые сообщения',
    announcementNotifications: 'Новые объявления', assignmentNotifications: 'Задания',
    courseNotifications: 'Обновления курсов', soundNotifications: 'Звуковые уведомления',
    browserNotifications: 'Уведомления браузера', unsupportedSessions: 'Список активных сеансов недоступен.',
    browserNotificationHint: 'Работает только пока открыт OGUZ AI.',
    logoutCurrent: 'Выйти на этом устройстве', securityInfo: 'Аккаунт защищён JWT. Пароли безопасно хешируются на сервере.',
    responseLanguage: 'Язык ответов', conversationHistory: 'Сохранять историю диалогов',
    conversationHistoryHint: 'При отключении новые диалоги не сохраняются и предыдущая история не используется.',
    voiceResponses: 'Голосовые ответы', unsupportedVoice: 'Голосовые ответы пока не поддерживаются.',
    aiModel: 'Модель ИИ', aiStatus: 'Состояние сервиса', notVerified: 'Сейчас не проверено',
    fontSize: 'Размер шрифта', small: 'Маленький', medium: 'Средний', large: 'Большой',
    animations: 'Включить анимации', reducedMotion: 'Уменьшение движения',
    dataDescription: 'Доступны только данные вашего аккаунта.',
    storageUsed: 'Объём данных диалогов', storageUnavailable: 'Общий объём хранилища аккаунта не измеряется.',
    clearHistory: 'Очистить историю ИИ-диалогов', clearHistoryHint: 'Все ваши ИИ-диалоги будут удалены безвозвратно.',
    clear: 'Очистить', exportData: 'Экспортировать данные', exported: 'Данные экспортированы.',
    confirmClear: 'Удалить всю историю ИИ-диалогов? Это действие нельзя отменить.',
    nameUnavailable: 'Недоступно', student: 'Студент', admin: 'Администратор',
    aboutDescription: 'ИИ-помощник для учёбы и университетской жизни.',
    version: 'Версия', support: 'Помощь и поддержка', supportHint: 'Обратитесь к администратору университета за технической поддержкой.',
    copyright: '© 2026 OGUZ AI. Все права защищены.',
    passwordChanged: 'Пароль успешно изменён.', saved: 'Настройки сохранены.',
    loadFailed: 'Не удалось загрузить настройки.', profileLoadFailed: 'Не удалось загрузить данные аккаунта.',
    passwordMismatch: 'Новые пароли не совпадают.', passwordLength: 'Новый пароль должен содержать не менее 8 символов.',
    historyCleared: 'История диалогов очищена.',
    pageDashboard: 'Главная', pageDashboardDescription: 'Управляйте учебной информацией и ежедневными делами в одном месте.',
    pageMessages: 'Сообщения', pageMessagesDescription: 'Личные беседы со студентами вашего университета.',
    pageStudents: 'Студенты', pageStudentsDescription: 'Студенты, зарегистрированные в базе данных.',
    pageCourses: 'Мои курсы', pageCoursesDescription: 'Курсы, прогресс и заметки.',
    pageMaterials: 'Учебные материалы', pageMaterialsDescription: 'Храните, ищите и управляйте файлами PDF и DOCX.',
    pageAttendance: 'Посещаемость', pageAttendanceDescription: 'Просматривайте и отмечайте посещаемость студентов по курсам.',
    pageAnnouncements: 'Объявления', pageAnnouncementsDescription: 'Новости университета и важные академические объявления.',
    pageAssistant: 'ИИ-помощник', pageAssistantDescription: 'Помощь с учёбой, тестами и академическими вопросами.',
    pageProfile: 'Мой профиль', pageProfileDescription: 'Просматривайте и обновляйте личную и учебную информацию.',
    themeDescription: 'Выберите тему для всего приложения.',
    languageDescription: 'Выберите язык интерфейса приложения.',
    notificationDescription: 'Выберите уведомления, включённые на этом устройстве.',
    aiDescription: 'Настройте параметры диалогов с OGUZ AI.',
    accessibilityDescription: 'Настройте удобство чтения и движение интерфейса.',
    accountDescription: 'Управление данными аккаунта и фотографией профиля.',
    settingsLoading: 'Загрузка настроек...',
    changePicture: 'Изменить фото профиля',
    pictureTooLarge: 'Размер изображения не должен превышать 3 МБ.',
    pictureUpdated: 'Фото профиля успешно обновлено.',
    automatic: 'Автоматически',
    apiConfiguration: 'Настройка сервиса ИИ',
    configured: 'Настроено',
    notConfigured: 'Не настроено',
    unsupportedBrowser: 'Этот браузер не поддерживает уведомления.',
  },
};

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaults;
    const savedNotifications = saved.notifications
      && typeof saved.notifications === 'object'
      && !Array.isArray(saved.notifications)
      ? saved.notifications
      : {};
    return {
      ...defaults,
      ...saved,
      theme: supportedThemes.has(saved.theme) ? saved.theme : defaults.theme,
      language: supportedLanguages.has(saved.language) ? saved.language : defaults.language,
      fontSize: supportedFontSizes.has(saved.fontSize) ? saved.fontSize : defaults.fontSize,
      aiResponseLanguage: supportedResponseLanguages.has(saved.aiResponseLanguage)
        ? saved.aiResponseLanguage
        : defaults.aiResponseLanguage,
      animations: typeof saved.animations === 'boolean' ? saved.animations : defaults.animations,
      reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : defaults.reducedMotion,
      aiHistoryEnabled: typeof saved.aiHistoryEnabled === 'boolean'
        ? saved.aiHistoryEnabled
        : defaults.aiHistoryEnabled,
      notifications: Object.fromEntries(
        Object.entries(defaults.notifications).map(([key, defaultValue]) => [
          key,
          typeof savedNotifications[key] === 'boolean' ? savedNotifications[key] : defaultValue,
        ])
      ),
    };
  } catch {
    return defaults;
  }
}

function applyPreferences(preferences) {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = preferences.theme === 'system' ? (systemDark ? 'dark' : 'light') : preferences.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = preferences.language;
  document.documentElement.dataset.fontSize = preferences.fontSize;
  document.documentElement.dataset.animations = String(preferences.animations);
  document.documentElement.dataset.reducedMotion = String(preferences.reducedMotion);
}

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(readPreferences);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    applyPreferences(preferences);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.warn('Could not persist OGUZ AI preferences:', error);
    }
  }, [preferences, systemDark]);

  const updatePreference = useCallback((key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  }, []);
  const updateNotification = useCallback((key, value) => {
    setPreferences((current) => ({
      ...current,
      notifications: { ...current.notifications, [key]: value },
    }));
  }, []);
  const t = useCallback((key) => dictionaries[preferences.language]?.[key] || dictionaries.en[key] || key, [preferences.language]);
  const value = useMemo(() => ({
    preferences,
    updatePreference,
    updateNotification,
    t,
    language: preferences.language,
  }), [preferences, updatePreference, updateNotification, t]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences must be used within PreferencesProvider');
  return context;
}

export function sendAppNotification(type, title, body) {
  let preferences;
  try {
    preferences = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return;
  }
  if (!preferences.notifications?.enabled || !preferences.notifications?.[type]) return;

  window.dispatchEvent(new CustomEvent('oguz:notification', { detail: { type, title, body } }));
  if (preferences.notifications.browserPush && 'Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body });
  }
  if (preferences.notifications.sound) {
    try {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.connect(gain);
      gain.connect(audio.destination);
      gain.gain.setValueAtTime(0.06, audio.currentTime);
      oscillator.frequency.setValueAtTime(660, audio.currentTime);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.12);
      oscillator.onended = () => audio.close();
    } catch (error) {
      console.warn('Notification sound is unavailable:', error);
    }
  }
}
