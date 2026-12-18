import { Component as ReactComponent, Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookMarked, CheckCircle2, Circle, Clock, FlaskConical, Lightbulb, Loader2, Target } from 'lucide-react';
import { moduleColors } from '../syllabus';
import { lessonById } from '../registry';
import { setDone, useProgress } from '../progress';
import LessonIcon from '../LessonIcon';
import Prose, { Inline } from '../Prose';
import CheckQuestion from '../CheckQuestion';
import NotFound from './NotFound';

export default function LessonPage() {
  const { lessonId } = useParams();
  const l = lessonById[lessonId];
  const done = useProgress();
  if (!l) return <NotFound />;
  const m = l.module;
  const c = moduleColors[m.color] || moduleColors.stone;
  const t = l.lesson || {};
  const Lab = l.Component;
  const isDone = done.has(l.id);
  const buildsOn = (t.buildsOn || []).map((id) => lessonById[id]).filter(Boolean);

  return (
    <article key={l.id}>
      {/* Heading */}
      <header className="max-w-3xl mx-auto px-4 sm:px-6 pt-8">
        <nav className="text-sm text-stone-500 flex items-center gap-1.5 flex-wrap">
          <Link to="/#syllabus" className="hover:text-stone-900">
            Syllabus
          </Link>
          <span>/</span>
          <Link to={`/module/${m.id}`} className={`hover:underline ${c.text}`}>
            {m.number}. {m.title}
          </Link>
        </nav>
        <div className="mt-5 flex items-start gap-4">
          <span className={`w-12 h-12 rounded-xl grid place-items-center shrink-0 ${c.bg} text-white`}>
            <LessonIcon name={l.iconName} className="w-6 h-6" />
          </span>
          <div>
            <div className="text-sm text-stone-500 flex items-center gap-3">
              <span className="tabular-nums font-semibold">Lesson {l.number}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {l.minutes} min
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-[2.6rem] leading-tight font-semibold text-stone-900 tracking-tight">{l.title}</h1>
          </div>
        </div>
        <p className="mt-4 text-lg text-stone-600 leading-relaxed">{l.description}</p>
        {buildsOn.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-stone-500">Builds on</span>
            {buildsOn.map((b) => (
              <Link key={b.id} to={`/lesson/${b.id}`} className="px-2.5 py-1 rounded-full bg-white ring-1 ring-stone-200 hover:ring-stone-400 text-stone-700">
                {b.number} {b.title}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Objectives and introduction */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 mt-8">
        {t.objectives?.length > 0 && (
          <div className={`rounded-2xl ${c.soft} ring-1 ${c.ring} p-5 mb-8`}>
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Target className={`w-4 h-4 ${c.text}`} /> In this lesson you will
            </h2>
            <ul className="mt-2 space-y-1.5 text-stone-700 list-disc pl-5">
              {t.objectives.map((o) => (
                <li key={o}>
                  <Inline text={o} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {t.intro?.length > 0 && <Prose paragraphs={t.intro} />}
      </section>

      {/* The lab */}
      <section className={`mx-auto px-2 sm:px-6 mt-10 ${l.isLab ? 'max-w-[1500px]' : 'max-w-6xl'}`}>
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500 mb-3 px-2 sm:px-0">
          <FlaskConical className="w-4 h-4" /> Lab
        </div>
        <LabBoundary title={l.title}>
          <Suspense fallback={<LabLoading />}>
            {Lab ? (
              l.isLab ? (
                <div className="rounded-2xl overflow-hidden ring-1 ring-stone-300 bg-white shadow-sm">
                  <Lab />
                </div>
              ) : (
                <Lab />
              )
            ) : (
              <LabMissing />
            )}
          </Suspense>
        </LabBoundary>
      </section>

      {/* After the lab */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 mt-10 space-y-8">
        {t.tryThis?.length > 0 && (
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500" /> Try this
            </h2>
            <ol className="mt-3 space-y-3">
              {t.tryThis.map((x, i) => (
                <li key={i} className="flex gap-3 text-stone-700 leading-relaxed">
                  <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-sm font-semibold grid place-items-center shrink-0 mt-0.5">{i + 1}</span>
                  <span>
                    <Inline text={x} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {t.keyTerms?.length > 0 && (
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900 flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-teal-700" /> Key terms
            </h2>
            <dl className="mt-3 grid sm:grid-cols-2 gap-3">
              {t.keyTerms.map((k) => (
                <div key={k.term} className="bg-white rounded-xl ring-1 ring-stone-200 p-4">
                  <dt className="font-semibold text-stone-900">{k.term}</dt>
                  <dd className="text-sm text-stone-600 mt-1 leading-relaxed">
                    <Inline text={k.def} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <CheckQuestion key={l.id} check={t.check} />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
          <button
            onClick={() => setDone(l.id, !isDone)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors ${
              isDone ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-stone-900 text-white hover:bg-stone-800'
            }`}
          >
            {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
            {isDone ? 'Marked as done' : 'Mark this lesson done'}
          </button>
        </div>

        <nav className="grid sm:grid-cols-2 gap-3 pt-4 border-t border-stone-200">
          {l.prev ? <PrevNext l={l.prev} dir="prev" /> : <span />}
          {l.next ? <PrevNext l={l.next} dir="next" /> : <span />}
        </nav>
      </section>
    </article>
  );
}

function PrevNext({ l, dir }) {
  const next = dir === 'next';
  return (
    <Link
      to={`/lesson/${l.id}`}
      className={`group rounded-xl bg-white ring-1 ring-stone-200 hover:ring-stone-400 p-4 flex flex-col ${next ? 'sm:items-end sm:text-right' : ''}`}
    >
      <span className="text-xs text-stone-500 inline-flex items-center gap-1">
        {!next && <ArrowLeft className="w-3.5 h-3.5" />}
        {next ? 'Next' : 'Previous'}
        {next && <ArrowRight className="w-3.5 h-3.5" />}
      </span>
      <span className="font-medium text-stone-900 mt-0.5">
        {l.number} {l.title}
      </span>
    </Link>
  );
}

function LabLoading() {
  return (
    <div className="h-80 rounded-2xl bg-white ring-1 ring-stone-200 grid place-items-center text-stone-400">
      <span className="inline-flex items-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading the lab
      </span>
    </div>
  );
}

function LabMissing() {
  return (
    <div className="h-48 rounded-2xl border-2 border-dashed border-stone-300 grid place-items-center text-stone-500 text-center px-6">
      This lab is still being built.
    </div>
  );
}

// Keeps one broken lab from taking the whole page down.
class LabBoundary extends ReactComponent {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    console.error(`Lab "${this.props.title}" failed:`, error);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-6 text-rose-900">
          <p className="font-semibold">This lab hit an error and stopped.</p>
          <p className="text-sm mt-1">Reloading the page usually fixes it. If it keeps happening, please report it on GitHub.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
