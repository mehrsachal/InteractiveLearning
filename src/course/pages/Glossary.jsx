import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { glossary } from '../registry';
import { Inline } from '../Prose';

export default function Glossary() {
  const [q, setQ] = useState('');
  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return glossary;
    return glossary.filter((g) => g.term.toLowerCase().includes(s) || g.def.toLowerCase().includes(s));
  }, [q]);
  const groups = useMemo(() => {
    const out = {};
    for (const g of items) {
      const L = g.term[0].toUpperCase();
      (out[L] ||= []).push(g);
    }
    return Object.entries(out);
  }, [items]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-4xl font-semibold text-stone-900 tracking-tight">Glossary</h1>
      <p className="mt-2 text-stone-600">Every key term from the course, with the lesson where it is introduced.</p>
      <label className="mt-6 flex items-center gap-2 bg-white rounded-xl ring-1 ring-stone-200 px-3 focus-within:ring-2 focus-within:ring-teal-600">
        <Search className="w-4 h-4 text-stone-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${glossary.length} terms`}
          className="flex-1 py-2.5 bg-transparent outline-none text-stone-800"
        />
      </label>
      {groups.length === 0 && <p className="mt-8 text-stone-500">No term matches “{q}”.</p>}
      <div className="mt-8 space-y-8">
        {groups.map(([letter, list]) => (
          <section key={letter}>
            <h2 className="font-display text-xl font-semibold text-teal-800 border-b border-stone-200 pb-1 mb-3">{letter}</h2>
            <dl className="space-y-4">
              {list.map((g) => (
                <div key={`${g.term}-${g.lessonId}`}>
                  <dt className="font-semibold text-stone-900">{g.term}</dt>
                  <dd className="text-stone-700 leading-relaxed">
                    <Inline text={g.def} />{' '}
                    <Link to={`/lesson/${g.lessonId}`} className="text-sm text-teal-700 hover:underline whitespace-nowrap">
                      {g.lessonNumber} {g.lessonTitle}
                    </Link>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
