// Shared building blocks for lesson labs, so every lesson looks and behaves
// the same way.
import { rampCss } from './ramps';

const cx = (...c) => c.filter(Boolean).join(' ');

// Two-column lab: the figure on the left, the controls on the right.
export function Lab({ children, aside, asideWidth = 'lg:w-80' }) {
  return (
    <div className="flex flex-col lg:flex-row gap-5">
      <div className="flex-1 min-w-0 space-y-4">{children}</div>
      {aside && <div className={cx('w-full shrink-0 space-y-4', asideWidth)}>{aside}</div>}
    </div>
  );
}

export function Figure({ children, caption, className, tight }) {
  return (
    <figure className={cx('bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden', className)}>
      <div className={tight ? '' : 'p-3'}>{children}</div>
      {caption && <figcaption className="px-4 py-2.5 text-xs text-stone-500 border-t border-stone-100 bg-stone-50/60">{caption}</figcaption>}
    </figure>
  );
}

export function Panel({ title, children, className }) {
  return (
    <section className={cx('bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-3', className)}>
      {title && <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-stone-500">{title}</h3>}
      {children}
    </section>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, format, unit = '' }) {
  const shown = format ? format(value) : `${value}${unit}`;
  return (
    <label className="block">
      <div className="flex justify-between items-baseline text-sm mb-1">
        <span className="text-stone-700">{label}</span>
        <span className="font-mono text-xs text-stone-900 bg-stone-100 rounded px-1.5 py-0.5">{shown}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-teal-700 cursor-pointer"
      />
    </label>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex items-start gap-2.5 text-sm cursor-pointer select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 accent-teal-700 w-4 h-4" />
      <span>
        <span className="text-stone-700">{label}</span>
        {hint && <span className="block text-xs text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

export function Segmented({ options, value, onChange, size = 'sm', wrap }) {
  return (
    <div className={cx('inline-flex bg-stone-100 rounded-xl p-1 gap-1', wrap ? 'flex-wrap' : '', 'max-w-full')}>
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o;
        const l = typeof o === 'object' ? o.label : o;
        return (
          <button
            key={String(v)}
            type="button"
            disabled={typeof o === 'object' && o.disabled}
            onClick={() => onChange(v)}
            className={cx(
              'rounded-lg font-medium transition-colors whitespace-nowrap',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
              'disabled:opacity-35 disabled:cursor-not-allowed',
              value === v ? 'bg-white shadow-sm text-stone-900' : 'text-stone-500 hover:text-stone-800',
            )}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <div className="text-sm text-stone-700">{label}</div>
      {children}
    </div>
  );
}

export function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full text-sm bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
    >
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o;
        const l = typeof o === 'object' ? o.label : o;
        return (
          <option key={v} value={v}>
            {l}
          </option>
        );
      })}
    </select>
  );
}

export function Button({ children, onClick, variant = 'default', disabled, className }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-40',
        variant === 'primary'
          ? 'bg-teal-700 text-white hover:bg-teal-800'
          : 'bg-white border border-stone-300 text-stone-700 hover:bg-stone-50',
        className,
      )}
    >
      {children}
    </button>
  );
}

const TONES = {
  neutral: 'text-stone-900',
  good: 'text-emerald-700',
  bad: 'text-rose-700',
  accent: 'text-teal-700',
  warn: 'text-amber-700',
};

export function Stat({ label, value, hint, tone = 'neutral' }) {
  return (
    <div className="bg-stone-50 rounded-xl px-3 py-2 border border-stone-100">
      <div className="text-[11px] uppercase tracking-wide text-stone-500">{label}</div>
      <div className={cx('font-mono text-lg font-semibold leading-tight', TONES[tone])}>{value}</div>
      {hint && <div className="text-[11px] text-stone-500 mt-0.5">{hint}</div>}
    </div>
  );
}

export function StatGrid({ children, cols = 2 }) {
  return <div className={cx('grid gap-2', cols === 3 ? 'grid-cols-3' : cols === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2')}>{children}</div>;
}

export function RampLegend({ ramp, min, max, label, format = (v) => v }) {
  return (
    <div className="space-y-1">
      {label && <div className="text-xs text-stone-600">{label}</div>}
      <div className="h-2.5 rounded-full border border-stone-200" style={{ background: rampCss(ramp) }} />
      <div className="flex justify-between text-[11px] font-mono text-stone-500">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

export function CategoryLegend({ items, columns = 1 }) {
  return (
    <div className={cx('grid gap-x-3 gap-y-1 text-xs text-stone-700', columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : columns === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-2">
          <span
            className="w-3.5 h-3.5 rounded-sm border border-black/10 shrink-0"
            style={{ background: it.color, borderRadius: it.shape === 'circle' ? 999 : undefined }}
          />
          <span>{it.label}</span>
        </div>
      ))}
    </div>
  );
}

const CALLOUT = {
  info: 'bg-sky-50 border-sky-200 text-sky-900',
  tip: 'bg-teal-50 border-teal-200 text-teal-900',
  warn: 'bg-amber-50 border-amber-200 text-amber-900',
  bad: 'bg-rose-50 border-rose-200 text-rose-900',
};

export function Callout({ tone = 'info', title, children }) {
  return (
    <div className={cx('rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed', CALLOUT[tone])}>
      {title && <div className="font-semibold mb-0.5">{title}</div>}
      {children}
    </div>
  );
}

export function Formula({ children }) {
  return <div className="font-mono text-[13px] bg-stone-900 text-stone-100 rounded-xl px-3.5 py-2.5 overflow-x-auto whitespace-pre leading-relaxed">{children}</div>;
}

export function MiniTable({ columns, rows, highlight, onRowClick, maxHeight }) {
  return (
    <div className="overflow-auto rounded-xl border border-stone-200" style={{ maxHeight }}>
      <table className="w-full text-xs">
        <thead className="bg-stone-100 sticky top-0">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={cx('px-2.5 py-1.5 font-semibold text-stone-600 whitespace-nowrap', c.align === 'right' ? 'text-right' : 'text-left')}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.key ?? i}
              onClick={onRowClick ? () => onRowClick(row, i) : undefined}
              className={cx(
                'border-t border-stone-100',
                onRowClick && 'cursor-pointer hover:bg-stone-50',
                highlight && highlight(row, i) && 'bg-amber-50',
              )}
            >
              {columns.map((c) => (
                <td key={c.key} className={cx('px-2.5 py-1.5 whitespace-nowrap', c.align === 'right' ? 'text-right font-mono' : '', c.mono && 'font-mono')}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
