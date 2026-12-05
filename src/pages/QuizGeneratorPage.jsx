import { CheckCircle2, Sparkles, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';

const sampleQuestions = [
  { question: 'HTML-däki başlyk tagi näme?', options: ['<h1>', '<p>', '<div>', '<title>'], correct: '<h1>' },
  { question: 'JavaScript-de maglumat görnüşi näme?', options: ['String', 'Array', 'Object', 'Bütünleri'], correct: 'Bütünleri' },
  { question: 'React-də state näme?', options: ['Dürli komponent maglumatlary', 'Tekstil format', 'CSS stil', 'SQL sorgu'], correct: 'Dürli komponent maglumatlary' },
];

export default function QuizGeneratorPage() {
  const [selected, setSelected] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const score = useMemo(() => {
    const total = sampleQuestions.length;
    const correct = sampleQuestions.filter((q, i) => selected[i] === q.correct).length;
    return Math.round((correct / total) * 100);
  }, [selected]);

  return (
    <div>
      <PageHeader title="Test dörediji" description="Okuw materiallaryndan sorag döret we netijeleri barla." />

      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-300">
            <Sparkles size={18} />
            <span className="font-medium">Test</span>
          </div>
          <div className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-200">3 sorag</div>
        </div>

        <div className="space-y-6">
          {sampleQuestions.map((question, qIndex) => (
            <div key={question.question} className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="mb-3 text-base font-medium text-white">{qIndex + 1}. {question.question}</p>
              <div className="grid gap-2 md:grid-cols-2">
                {question.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelected((current) => ({ ...current, [qIndex]: option }))}
                    className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                      selected[qIndex] === option
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" onClick={() => setSubmitted(true)} className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-sm font-semibold text-slate-950">
            Jogaplary barlamak
          </button>

          {submitted && (
            <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
              <CheckCircle2 size={16} />
              Ball: {score}%
            </div>
          )}
        </div>

        {submitted && (
          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-amber-300"><Star size={16} /> Netije</div>
            <p className="mt-2 text-lg font-semibold text-white">Siziň baliňyz: {score}%</p>
            <p className="mt-1 text-sm text-slate-300">Dogrular: {sampleQuestions.filter((q, i) => selected[i] === q.correct).length} / {sampleQuestions.length}</p>
          </div>
        )}
      </div>
    </div>
  );
}
