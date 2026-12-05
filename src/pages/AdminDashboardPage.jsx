import { BookOpen, ClipboardCheck, Megaphone, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';

const adminSections = [
  { to: '/students', title: 'Talyplar', description: 'Hasaba alnan talyplaryň maglumatlaryny görüň.', icon: UsersRound },
  { to: '/announcements', title: 'Bildirişler', description: 'Uniwersitet bildirişlerini dolandyryň.', icon: Megaphone },
  { to: '/materials', title: 'Okuw materiallary', description: 'Okuw materiallary sahypasyna geçiň.', icon: BookOpen },
  { to: '/attendance', title: 'Gatnaşyk', description: 'Okuwçylaryň gatnaşyk maglumatlaryny görüň.', icon: ClipboardCheck },
];

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrator paneli"
        description="OGUZ AI platformasynyň dolandyryş bölümi."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {adminSections.map(({ to, title, description, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-cyan-500/50"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300">
              <Icon size={20} />
            </div>
            <h2 className="font-semibold text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
