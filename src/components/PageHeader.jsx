import { usePreferences } from '../context/PreferencesContext.jsx';

const pageTextKeys = {
  Dashboard: ['pageDashboard', 'pageDashboardDescription'],
  Messages: ['pageMessages', 'pageMessagesDescription'],
  Students: ['pageStudents', 'pageStudentsDescription'],
  'Meniň derslerim': ['pageCourses', 'pageCoursesDescription'],
  'Okuw materiallary': ['pageMaterials', 'pageMaterialsDescription'],
  Gatnaşyk: ['pageAttendance', 'pageAttendanceDescription'],
  Bildirişler: ['pageAnnouncements', 'pageAnnouncementsDescription'],
  'Emeli aň kömekçisi': ['pageAssistant', 'pageAssistantDescription'],
  'Meniň profilim': ['pageProfile', 'pageProfileDescription'],
};

export default function PageHeader({ title, description }) {
  const { t } = usePreferences();
  const keys = pageTextKeys[title];
  return (
    <div className="page-heading">
      <span className="page-heading-eyebrow">{t('workspace')}</span>
      <h1>{keys ? t(keys[0]) : title}</h1>
      <p>{keys ? t(keys[1]) : description}</p>
    </div>
  );
}
