import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Archive, CheckCircle2, Clock, FileText, PlayCircle } from 'lucide-react';
import { course, moduleColors } from '../syllabus';
import { lessons, moduleList } from '../registry';
import { useProgress } from '../progress';
import LessonIcon, { GithubMark } from '../LessonIcon';
import ValleyPreview from './ValleyPreview';
import { fmtHours } from '../format';

// Course handouts kept in src/trg-modules/<course>/<file>.pdf|zip.
const handoutUrls = import.meta.glob('../../trg-modules/**/*.{pdf,zip}', { eager: true, query: '?url', import: 'default' });
const handouts = Object.values(
  Object.entries(handoutUrls).reduce((acc, [path, url]) => {
    const parts = path.split('/');
    const folder = parts[parts.length - 2];
    const file = parts[parts.length - 1];
    acc[folder] ||= { heading: folder, files: [] };
    acc[folder].files.push({ title: file.replace(/\.(pdf|zip)$/i, ''), isPdf: /\.pdf$/i.test(file), url });
    return acc;
  }, {}),
).sort((a, b) => a.heading.localeCompare(b.heading));

const totalMinutes = lessons.reduce((s, l) => s + (l.minutes || 0), 0);

export default function Home() {
  const done = useProgress();
  const next = lessons.find((l) => !done.has(l.id)) || lessons[0];
  const started = done.size > 0;

  return (
    <div>
      {/* Hero */}
      <section className="topo-bg text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid lg:grid-cols-[1.15fr_1fr] gap-10 items-center">
          <div>
            <p className="text-teal-300 text-sm font-semibold tracking-wide uppercase mb-3">{course.subtitle}</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-tight tracking-tight">{course.title}</h1>
            <p className="mt-5 text-lg text-teal-50/85 leading-relaxed max-w-xl">{course.tagline}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {next && (
                <Link
                  to={`/lesson/${next.id}`}
                  className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-stone-900 font-semibold px-5 py-3 rounded-xl shadow-lg shadow-black/20 transition-colors"
                >
                  <PlayCircle className="w-5 h-5" />
                  {started ? `Continue with ${next.number} ${next.title}` : 'Start the course'}
                </Link>
              )}
              <a href="#syllabus" className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-teal-50 hover:bg-white/10 font-medium">
                See the syllabus <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <dl className="mt-10 grid grid-cols-3 gap-4 max-w-md">
              <HeroStat label="modules" value={moduleList.length} />
              <HeroStat label="lessons" value={lessons.length} />
              <HeroStat label="hours of labs" value={Math.round(totalMinutes / 60)} />
            </dl>
          </div>
          <figure className="relative">
            <div className="rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-2xl shadow-black/40 bg-stone-900">
              <ValleyPreview className="w-full aspect-square block" />
            </div>
            <figcaption className="mt-3 text-sm text-teal-50/70">
              The Sarwan Valley: a made-up 12 by 12 km valley that most lessons share, so each new idea is applied to a place you already know.
            </figcaption>
            {started && (
              <div className="absolute top-3 right-3 bg-stone-900/80 backdrop-blur rounded-lg px-3 py-1.5 text-sm">
                {done.size} of {lessons.length} done
              </div>
            )}
          </figure>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-3 gap-6">
        <HowCard n="1" title="Read a short idea">Each lesson opens with what you will learn and a few paragraphs of plain explanation.</HowCard>
        <HowCard n="2" title="Play with the lab">Drag, slide and click. Every number on screen is computed live, so you can test your own guesses.</HowCard>
        <HowCard n="3" title="Check yourself">A question at the end tells you whether the idea stuck. Progress is saved in your browser.</HowCard>
      </section>

      {/* Syllabus */}
      <section id="syllabus" className="max-w-6xl mx-auto px-4 sm:px-6 scroll-mt-20">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-3xl font-semibold text-stone-900">Syllabus</h2>
            <p className="text-stone-600 mt-1">Thirteen modules, in the order they are best taken. Each one leans on the ones before it.</p>
          </div>
        </div>
        <ol className="space-y-5">
          {moduleList.map((m) => (
            <ModuleCard key={m.id} m={m} done={done} />
          ))}
        </ol>
      </section>

      {/* Handouts */}
      {handouts.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
          <h2 className="font-display text-2xl font-semibold text-stone-900">Lab handouts and data</h2>
          <p className="text-stone-600 mt-1 mb-5">Printable guides and datasets from the AGT course labs, for working in desktop GIS.</p>
          <div className="grid md:grid-cols-2 gap-5">
            {handouts.map((h) => (
              <div key={h.heading} className="bg-white rounded-2xl ring-1 ring-stone-200 p-5">
                <h3 className="font-semibold text-stone-900 mb-3">{h.heading}</h3>
                <ul className="divide-y divide-stone-100">
                  {h.files.map((f) => (
                    <li key={f.url}>
                      <a href={f.url} download className="flex items-center gap-3 py-2.5 group">
                        {f.isPdf ? <FileText className="w-5 h-5 text-rose-500" /> : <Archive className="w-5 h-5 text-amber-500" />}
                        <span className="flex-1 text-stone-700 group-hover:text-stone-950">{f.title}</span>
                        <span className="text-xs text-stone-400">{f.isPdf ? 'PDF guide' : 'Data'}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <About />
    </div>
  );
}

function HeroStat({ label, value }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="font-display text-3xl font-semibold">{value}</dd>
      <div className="text-xs text-teal-100/70 uppercase tracking-wide">{label}</div>
    </div>
  );
}

function HowCard({ n, title, children }) {
  return (
    <div className="flex gap-4">
      <div className="w-9 h-9 shrink-0 rounded-full bg-teal-700 text-white grid place-items-center font-semibold">{n}</div>
      <div>
        <h3 className="font-semibold text-stone-900">{title}</h3>
        <p className="text-stone-600 text-sm mt-1 leading-relaxed">{children}</p>
      </div>
    </div>
  );
}

function ModuleCard({ m, done }) {
  const c = moduleColors[m.color] || moduleColors.stone;
  const finished = m.items.filter((l) => done.has(l.id)).length;
  const mins = m.items.reduce((s, l) => s + (l.minutes || 0), 0);
  return (
    <li className="bg-white rounded-2xl ring-1 ring-stone-200 overflow-hidden">
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="p-5 sm:p-6 border-b md:border-b-0 md:border-r border-stone-100">
          <div className="flex items-center gap-3">
            <span className={`${c.bg} text-white w-9 h-9 rounded-lg grid place-items-center font-semibold`}>{m.number}</span>
            <div className="text-xs text-stone-500 flex items-center gap-3">
              <span>{m.items.length} lessons</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {fmtHours(mins)}
              </span>
            </div>
          </div>
          <Link to={`/module/${m.id}`} className="block mt-3 group">
            <h3 className="font-display text-xl font-semibold text-stone-900 group-hover:underline decoration-2 underline-offset-4">{m.title}</h3>
          </Link>
          <p className="text-sm text-stone-600 mt-2 leading-relaxed">{m.summary}</p>
          {m.items.length > 0 && (
            <div className="mt-4">
              <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                <div className={`${c.bg} h-full transition-all`} style={{ width: `${(finished / m.items.length) * 100}%` }} />
              </div>
              <div className="text-xs text-stone-500 mt-1.5">
                {finished} of {m.items.length} done
              </div>
            </div>
          )}
        </div>
        <ul className="p-2 sm:p-3">
          {m.items.map((l) => {
            const isDone = done.has(l.id);
            return (
              <li key={l.id}>
                <Link to={`/lesson/${l.id}`} className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-stone-50 group">
                  <span className={`w-8 h-8 rounded-lg grid place-items-center ${c.soft} ${c.text}`}>
                    <LessonIcon name={l.iconName} className="w-4 h-4" />
                  </span>
                  <span className="text-xs tabular-nums text-stone-400 w-8">{l.number}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] text-stone-800 group-hover:text-stone-950 font-medium truncate">{l.title}</span>
                  </span>
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <span className="text-xs text-stone-400">{l.minutes} min</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}

function About() {
  const [gh, setGh] = useState(null);
  useEffect(() => {
    let live = true;
    fetch('https://api.github.com/users/mehrsachal')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && d && setGh(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
      <div className="bg-stone-900 text-stone-100 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
        <img
          src={gh?.avatar_url || 'https://github.com/mehrsachal.png'}
          alt=""
          className="w-20 h-20 rounded-2xl ring-2 ring-teal-400/40 object-cover bg-stone-700"
        />
        <div className="flex-1">
          <h2 className="font-display text-2xl font-semibold">About this course</h2>
          <p className="mt-2 text-stone-300 leading-relaxed max-w-2xl">
            Made by {gh?.name || 'Mehr Mohammad Sachal'}, a civil engineer and GIS practitioner, to teach the ideas behind GIS software rather than the
            buttons. Everything runs in your browser; nothing is uploaded. Corrections and new lessons are welcome on GitHub.
          </p>
          <a
            href="https://github.com/mehrsachal/InteractiveLearning"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-teal-300 hover:text-teal-200 font-medium"
          >
            <GithubMark className="w-4 h-4" /> Source and contributions
          </a>
        </div>
      </div>
    </section>
  );
}
