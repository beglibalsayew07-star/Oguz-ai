import { CalendarCheck2, PencilLine, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';

const initialTasks = [
  { id: 1, title: 'Algebra boýunça 3 mesele çöz', date: '2026-11-18', done: false },
  { id: 2, title: 'Iňlis dilinde söz öwrenmek', date: '2026-11-20', done: true },
  { id: 3, title: 'Programmirleme dersi video', date: '2026-11-22', done: false },
];

export default function StudyPlannerPage() {
  const [tasks, setTasks] = useState(initialTasks);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-11-25');

  const addTask = () => {
    if (!title.trim()) return;
    setTasks((current) => [...current, { id: Date.now(), title: title.trim(), date, done: false }]);
    setTitle('');
  };

  const toggleTask = (id) => {
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  };

  const removeTask = (id) => {
    setTasks((current) => current.filter((task) => task.id !== id));
  };

  return (
    <div>
      <PageHeader title="Okuw meýilnamasy" description="Tapşyrgy goş, redaktirle, poz we tamamla." />

      <div className="mb-6 grid gap-4 rounded-3xl border border-slate-800 bg-slate-900/80 p-4 md:grid-cols-[1.4fr_0.8fr_auto]">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tapşyrgynyň ady" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none" />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:outline-none" />
        <button type="button" onClick={addTask} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-sm font-semibold text-slate-950">
          <Plus size={16} />
          Goşmak
        </button>
      </div>

      <div className="space-y-4">
        {tasks.map((task) => (
          <div key={task.id} className={`flex flex-col gap-3 rounded-3xl border p-4 md:flex-row md:items-center md:justify-between ${task.done ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-slate-800 bg-slate-900/80'}`}>
            <div className="flex items-start gap-3">
              <input type="checkbox" checked={task.done} onChange={() => toggleTask(task.id)} className="mt-1 h-4 w-4 accent-cyan-500" />
              <div>
                <p className={`text-base font-medium ${task.done ? 'text-emerald-300 line-through' : 'text-white'}`}>{task.title}</p>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-400"><CalendarCheck2 size={14} /> {task.date}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button type="button" className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-cyan-500 hover:text-cyan-300">
                <PencilLine size={16} />
              </button>
              <button type="button" onClick={() => removeTask(task.id)} className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
