import { useState } from 'react';
import { CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { Inline } from './Prose';

export default function CheckQuestion({ check }) {
  const [picked, setPicked] = useState(null);
  if (!check) return null;
  const answered = picked !== null;
  const right = picked === check.answer;
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 md:p-6 shadow-sm">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500 mb-3">
        <HelpCircle className="w-4 h-4" /> Check your understanding
      </div>
      <p className="text-lg font-medium text-stone-900 mb-4">
        <Inline text={check.question} />
      </p>
      <div className="space-y-2">
        {check.options.map((opt, i) => {
          const isAnswer = i === check.answer;
          const isPicked = i === picked;
          let style = 'border-stone-200 hover:border-stone-400 bg-white';
          if (answered && isAnswer) style = 'border-emerald-400 bg-emerald-50';
          else if (answered && isPicked) style = 'border-rose-300 bg-rose-50';
          return (
            <button
              key={i}
              type="button"
              disabled={answered && right}
              onClick={() => setPicked(i)}
              className={`w-full text-left flex items-start gap-3 rounded-xl border px-4 py-3 text-[15px] transition-colors ${style}`}
            >
              <span className="font-mono text-xs mt-1 text-stone-400">{String.fromCharCode(65 + i)}</span>
              <span className="flex-1 text-stone-800">
                <Inline text={opt} />
              </span>
              {answered && isAnswer && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
              {answered && isPicked && !isAnswer && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`mt-4 rounded-xl px-4 py-3 text-[15px] leading-relaxed ${right ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
          <span className="font-semibold">{right ? 'Correct. ' : 'Not quite. '}</span>
          {right ? <Inline text={check.explain} /> : 'Have another look at the lab, then try again.'}
        </div>
      )}
    </section>
  );
}
