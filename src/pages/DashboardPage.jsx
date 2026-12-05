import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarClock,
  CalendarDays,
  GraduationCap,
  Library,
  LoaderCircle,
  Megaphone,
  UsersRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const statisticCards = [
  { key: 'totalCourses', label: 'Aktiw dersler', icon: BookOpen, color: 'text-cyan-300 bg-cyan-500/10' },
  { key: 'totalMaterials', label: 'Okuw materiallary', icon: Library, color: 'text-violet-300 bg-violet-500/10' },
  { key: 'totalStudents', label: 'Talyplar', icon: UsersRound, color: 'text-blue-300 bg-blue-500/10' },
];

const quickActions = [
  { label: 'AI kömekçisini aç', description: 'Okuw soragyňy ber', to: '/assistant', icon: Bot, color: 'text-cyan-300' },
  { label: 'Gatnaşyk', description: 'Gatnaşyk ýazgylaryny gör', to: '/attendance', icon: CalendarDays, color: 'text-emerald-300' },
  { label: 'Bildirişler', description: 'Täze bildirişleri oka', to: '/announcements', icon: Megaphone, color: 'text-violet-300' },
  { label: 'Okuw materiallary', description: 'Okuw faýllaryna geç', to: '/materials', icon: Library, color: 'text-violet-300' },
  { label: 'Talyplar', description: 'Talyp sanawyny gör', to: '/students', icon: UsersRound, color: 'text-blue-300' },
];

const activityLabels = {
  assistant: 'AI söhbeti',
};

function formatDate(value) {
  if (!value) return 'Senesi görkezilmedi';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Senesi görkezilmedi';
  return new Intl.DateTimeFormat('tk-TM', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Ertiriňiz haýyrly bolsun';
  if (hour < 18) return 'Günüňiz haýyrly bolsun';
  return 'Agşamyňyz haýyrly bolsun';
}

function InfoField({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 break-words text-sm font-medium text-slate-100">{value || 'Maglumat girizilmedi'}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api.get('/dashboard/stats')
      .then(({ data }) => {
        if (active) setSummary(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Baş sahypa maglumatlary ýüklenmedi.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const student = summary?.student;
  const studentName = student?.name || user?.name || '';
  const statistics = summary?.statistics;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Okuw maglumatlaryňy we gündelik işleriňi bir ýerden dolandyr." />

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      <section className="dashboard-welcome relative overflow-hidden rounded-3xl p-5 md:p-8">
        <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-cyan-300">
              <GraduationCap size={17} />
              OGUZ AI talyp paneli
            </p>
            <h1 className="text-2xl font-bold text-white md:text-3xl">
              {getGreeting()}{studentName ? `, ${studentName}` : ''}!
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Şahsy okuw maglumatlaryňy we soňky işjeňligiňi şu ýerden gözden geçir.
            </p>
          </div>
          <Link
            to="/assistant"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:from-cyan-300 hover:to-blue-400"
          >
            <Bot size={17} />
            AI Assistant
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {isLoading ? (
        <div className="flex min-h-32 items-center justify-center gap-2 text-slate-300">
          <LoaderCircle size={19} className="animate-spin" />
          Hakyky maglumatlar ýüklenýär...
        </div>
      ) : summary && (
        <>
          <section aria-label="Şahsy okuw maglumatlary" className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 md:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">Talyp maglumatlary</h2>
                <p className="mt-1 text-sm text-slate-400">Hasabyňdan we maglumatlar bazasyndan</p>
              </div>
              <Link to="/profile" className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium text-cyan-300 hover:text-cyan-200">
                Profili dolandyr <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <InfoField label="Student ID" value={student?.studentId} />
              <InfoField label="Faculty" value={student?.faculty} />
              <InfoField label="Department" value={student?.department} />
              <InfoField label="Group" value={student?.group} />
            </div>
          </section>

          <section aria-label="Umumy statistika" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {statisticCards.map(({ key, label, icon: Icon, color }) => (
              <article key={key} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-cyan-500/30">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
                  <Icon size={19} />
                </div>
                <p className="text-sm text-slate-400">{label}</p>
                <p className="mt-1 text-3xl font-bold text-white">{statistics?.[key] ?? 0}</p>
                <p className="mt-2 text-xs text-slate-500">MySQL maglumatlary esasynda</p>
              </article>
            ))}
          </section>

          <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 md:p-6">
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-white">Çalt geçiş</h2>
              <p className="mt-1 text-sm text-slate-400">Esasy bölümlere çalt geç</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {quickActions.map(({ label, description, to, icon: Icon, color }) => (
                <Link
                  key={to}
                  to={to}
                  className="group flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 transition hover:-translate-y-0.5 hover:border-cyan-500/40 hover:bg-slate-950"
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 ${color}`}>
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-white">{label}</span>
                    <span className="mt-1 block truncate text-xs text-slate-400">{description}</span>
                  </span>
                  <ArrowRight size={16} className="text-slate-500 transition group-hover:translate-x-1 group-hover:text-cyan-300" />
                </Link>
              ))}
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 md:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">Şu günki gatnaşyk</h2>
                  <p className="mt-1 text-sm text-slate-400">Ähli dersler boýunça hakyky ýazgylar</p>
                </div>
                <CalendarDays className="text-cyan-300" size={20} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['Talyplar', summary.todayAttendance.totalStudents, 'text-blue-300 bg-blue-500/10'],
                  ['Gatnaşyk bellikleri', summary.todayAttendance.totalRecords, 'text-cyan-300 bg-cyan-500/10'],
                  ['Geldi', summary.todayAttendance.present, 'text-emerald-300 bg-emerald-500/10'],
                  ['Gelmedi', summary.todayAttendance.absent, 'text-red-300 bg-red-500/10'],
                  ['Giç geldi', summary.todayAttendance.late, 'text-amber-300 bg-amber-500/10'],
                ].map(([label, value, tone]) => (
                  <div key={label} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                    <span className={`mb-3 inline-flex rounded-lg px-2.5 py-1 text-xs font-medium ${tone}`}>{label}</span>
                    <p className="text-2xl font-bold text-white">{value}</p>
                  </div>
                ))}
              </div>
              <Link to="/attendance" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-cyan-300 hover:text-cyan-200">
                Gatnaşyga geç <ArrowRight size={15} />
              </Link>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 md:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">Soňky bildirişler</h2>
                  <p className="mt-1 text-sm text-slate-400">Uniwersitetden täzelikler</p>
                </div>
                <Megaphone className="text-violet-300" size={20} />
              </div>
              {summary.recentAnnouncements.length ? (
                <ul className="divide-y divide-slate-800">
                  {summary.recentAnnouncements.map((announcement) => (
                    <li key={announcement.id} className="py-3 first:pt-0 last:pb-0">
                      <Link to="/announcements" className="group flex items-start gap-3">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${announcement.isRead ? 'bg-slate-300' : 'bg-indigo-500'}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-white transition group-hover:text-cyan-300">{announcement.title}</span>
                          <span className="mt-1 block line-clamp-2 text-sm text-slate-400">{announcement.excerpt}</span>
                          <span className="mt-2 block text-xs text-slate-500">
                            {announcement.authorName || 'Administrasiýa'} · {formatDate(announcement.createdAt)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-400">
                  Häzirlikçe bildiriş ýok.
                </p>
              )}
              <Link to="/announcements" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-cyan-300 hover:text-cyan-200">
                Ähli bildirişler <ArrowRight size={15} />
              </Link>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">Recent Activity</h2>
                <p className="mt-1 text-sm text-slate-400">Hasabyňdaky soňky ýazgylar</p>
              </div>
              <CalendarClock className="text-cyan-300" size={20} />
            </div>
            {summary.recentActivity.length ? (
              <ol className="divide-y divide-slate-800">
                {summary.recentActivity.map((activity, index) => (
                  <li key={`${activity.activityType}-${activity.activityAt}-${index}`} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                        <Bot size={17} />
                      </span>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-white">{activity.title}</p>
                        <p className="mt-1 text-xs text-slate-500">{activityLabels[activity.activityType] || 'Okuw işi'}</p>
                      </div>
                    </div>
                    <time className="pl-12 text-xs text-slate-400 sm:pl-0">{formatDate(activity.activityAt)}</time>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-400">
                Häzirki wagtda görkezmäge soňky işjeňlik ýazgysy ýok.
              </p>
            )}
          </section>

        </>
      )}
    </div>
  );
}
