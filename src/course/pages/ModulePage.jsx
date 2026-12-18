import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Target } from 'lucide-react';
import { moduleColors } from '../syllabus';
import { moduleById, moduleList } from '../registry';
import { useProgress } from '../progress';
import LessonIcon from '../LessonIcon';
import { fmtHours } from '../format';
import NotFound from './NotFound';

export default function ModulePage() {
  const { moduleId } = useParams();
  const m = moduleById[moduleId];
  const done = useProgress();
  if (!m) return <NotFound />;
  const c = moduleColors[m.color] || moduleColors.stone;
  const k = moduleList.indexOf(m);
  const prev = moduleList[k - 1];
  const next = moduleList[k + 1];
  const mins = m.items.reduce((s, l) => s + (l.minutes || 0), 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <Link to="/#syllabus" className="text-sm text-stone-500 hover:text-stone-900 inline-flex items-center gap-1">
        <ArrowLeft className="w-4 h-4" /> Syllabus
      </Link>
      <div className="mt-4 flex items-center gap-3">
        <span className={`${c.bg} text-white w-11 h-11 rounded-xl grid place-items-center font-display text-xl font-semibold`}>{m.number}</span>
        <div>
          <div className={`text-xs font-semibold uppercase tracking-wide ${c.text}`}>Module {m.number}</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight">{m.title}</h1>
        </div>
      </div>
      <p className="mt-5 text-lg text-stone-700 leading-relaxed">{m.summary}</p>
      <div className="mt-3 text-sm text-stone-500 inline-flex items-center gap-1.5">
        <Clock className="w-4 h-4" /> {m.items.length} lessons, {fmtHours(mins)}
      </div>

      {m.outcomes?.length > 0 && (
        <div className={`mt-6 rounded-2xl ${c.soft} ring-1 ${c.ring} p-5`}>
          <h2 className="font-semibold text-stone-900 flex items-center gap-2">
            <Target className={`w-4 h-4 ${c.text}`} /> By the end of this module you can
          </h2>
          <ul className="mt-2 space-y-1.5 text-stone-700 list-disc pl-5">
            {m.outcomes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
      )}

      <ol className="mt-8 space-y-3">
        {m.items.map((l) => {
          return (
            <li key={l.id}>
              <Link to={`/lesson/${l.id}`} className="flex gap-4 items-start bg-white rounded-2xl ring-1 ring-stone-200 hover:ring-stone-300 hover:shadow-sm p-4 sm:p-5 transition">
                <span className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${c.soft} ${c.text}`}>
                  <LessonIcon name={l.iconName} className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-baseline gap-2">
                    <span className="text-sm tabular-nums text-stone-400">{l.number}</span>
                    <span className="font-semibold text-stone-900 text-lg">{l.title}</span>
                  </span>
                  <span className="block text-stone-600 text-sm mt-1 leading-relaxed">{l.description}</span>
                </span>
                {done.has(l.id) ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-1" />
                ) : (
                  <span className="text-xs text-stone-400 shrink-0 mt-1.5">{l.minutes} min</span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="mt-10 flex justify-between gap-4 text-sm">
        {prev ? (
          <Link to={`/module/${prev.id}`} className="inline-flex items-center gap-1.5 text-stone-600 hover:text-stone-900">
            <ArrowLeft className="w-4 h-4" /> {prev.number}. {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/module/${next.id}`} className="inline-flex items-center gap-1.5 text-stone-600 hover:text-stone-900 text-right">
            {next.number}. {next.title} <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
