export default function StatCard({ label, value, change, tone }) {
  const toneClass = {
    cyan: 'from-cyan-500/20 to-blue-500/10 text-cyan-300 border-cyan-400/30',
    emerald: 'from-emerald-500/20 to-teal-500/10 text-emerald-300 border-emerald-400/30',
    violet: 'from-violet-500/20 to-purple-500/10 text-violet-300 border-violet-400/30',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-300 border-amber-400/30',
  }[tone || 'cyan'];

  return (
    <div className={`rounded-2xl border bg-gradient-to-br ${toneClass} p-5 shadow-lg shadow-slate-950/10 backdrop-blur-sm`}>
      <p className="text-sm text-slate-300">{label}</p>
      <div className="mt-3 flex items-end justify-between">
        <h3 className="text-3xl font-bold text-white">{value}</h3>
        <span className="rounded-full bg-white/5 px-2 py-1 text-xs text-slate-200">{change}</span>
      </div>
    </div>
  );
}
