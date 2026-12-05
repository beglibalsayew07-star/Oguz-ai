import { BookOpen, CheckCircle2, Clock3, Star } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { courseList } from '../data/mockData.js';

export default function CoursesPage() {
  return (
    <div>
      <PageHeader title="Meniň derslerim" description="Dersler, ösüş we bellikler." />

      <div className="grid gap-5 lg:grid-cols-2">
        {courseList.map((course) => (
          <div key={course.name} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-cyan-300">{course.mentor}</p>
                <h3 className="mt-1 text-xl font-semibold text-white">{course.name}</h3>
              </div>
              <div className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">{course.progress}%</div>
            </div>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-800">
              <div className={`h-full rounded-full bg-gradient-to-r ${course.color}`} style={{ width: `${course.progress}%` }} />
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                <BookOpen className="mb-2 text-cyan-300" size={18} />
                <p className="text-xs text-slate-400">Dersler</p>
                <p className="mt-2 text-lg font-semibold text-white">12</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                <CheckCircle2 className="mb-2 text-emerald-300" size={18} />
                <p className="text-xs text-slate-400">Tamamlanan</p>
                <p className="mt-2 text-lg font-semibold text-white">8</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                <Star className="mb-2 text-amber-300" size={18} />
                <p className="text-xs text-slate-400">Bellik</p>
                <p className="mt-2 text-lg font-semibold text-white">A</p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm text-slate-300">
              <span className="flex items-center gap-2"><Clock3 size={15} /> Iň soňky ders</span>
              <span>Soňky gün</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
