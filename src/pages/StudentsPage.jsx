import { GraduationCap, LoaderCircle, Search, UsersRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import api from '../services/api.js';

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api.get('/dashboard/students')
      .then(({ data }) => {
        if (!active) return;
        setStudents(data.students || []);
        setTotal(Number(data.total || 0));
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Talyp maglumatlary ýüklenmedi.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return students;
    return students.filter((student) => [
      student.name,
      student.faculty,
      student.department,
      student.group,
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery)));
  }, [query, students]);

  return (
    <div>
      <PageHeader title="Students" description="Maglumatlar bazasynda hasaba alnan talyplar." />

      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80">
        <div className="flex flex-col gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
              <UsersRound size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-white">Talyp sanawy</h2>
              <p className="text-sm text-slate-400">{total} talyp — MySQL maglumatlary</p>
            </div>
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-300 sm:w-72">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Talyp gözle"
              aria-label="Talyp gözle"
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
            />
          </label>
        </div>

        {isLoading ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-slate-300">
            <LoaderCircle size={19} className="animate-spin" />
            Talyp maglumatlary ýüklenýär...
          </div>
        ) : filteredStudents.length ? (
          <ul className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3 md:p-6">
            {filteredStudents.map((student) => (
              <li key={student.id} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
                    <GraduationCap size={19} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="break-words font-medium text-white">{student.name}</h3>
                    <p className="mt-1 text-sm text-slate-400">{student.faculty || 'Fakultet görkezilmedi'}</p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Department</dt>
                    <dd className="mt-1 break-words text-slate-300">{student.department || 'Görkezilmedi'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Group</dt>
                    <dd className="mt-1 break-words text-slate-300">{student.group || 'Görkezilmedi'}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-sm text-slate-400">
            {students.length ? 'Gözleg boýunça talyp tapylmady.' : 'Maglumatlar bazasynda talyp ýazgysy ýok.'}
          </p>
        )}
      </section>
    </div>
  );
}
