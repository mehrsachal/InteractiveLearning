import { useState } from 'react';
import { Lab, Figure, Panel, Segmented, Toggle, Callout, MiniTable, Button } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { getValley } from '../../course/studyArea';
import { getValleyLayers } from '../../course/valleyLayers';
import { rampRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const QUAL = ['#1b9e77', '#d95f02', '#7570b3', '#e7298a', '#66a61e', '#e6ab02', '#a6761d'];
const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'plus', 'star', 'hexagon'];

const ATTRS = {
  type: { label: 'Type', level: 'nominal', cats: ['Hand pump', 'Tube well', 'Spring'], get: (w) => ['Hand pump', 'Tube well', 'Spring'].indexOf(w.type) },
  status: { label: 'Status', level: 'nominal', cats: ['Working', 'Broken'], get: (w) => (w.status === 'Broken' ? 1 : 0) },
  village: { label: 'Village served', level: 'nominal', cats: null, get: null },
  nitrate: {
    label: 'Nitrate class',
    level: 'ordinal',
    cats: ['Low (under 10 mg/L)', 'Raised (10 to 50 mg/L)', 'Over the guideline (50 mg/L or more)'],
    get: (w) => (w.nitrate < 10 ? 0 : w.nitrate < 50 ? 1 : 2),
  },
  depth: { label: 'Depth', level: 'numerical', sub: 'ratio', get: (w) => w.depth, unit: ' m' },
  built: { label: 'Year built', level: 'numerical', sub: 'interval', get: (w) => w.built, unit: '' },
};

const VARS = [
  { value: 'size', label: 'Size' },
  { value: 'value', label: 'Value (lightness)' },
  { value: 'hue', label: 'Hue' },
  { value: 'shape', label: 'Shape' },
  { value: 'orientation', label: 'Orientation' },
];

// Suitability after Bertin (1967) and MacEachren (1995).
const RATING = {
  size: { nominal: 'poor', ordinal: 'good', numerical: 'good' },
  value: { nominal: 'poor', ordinal: 'good', numerical: 'marginal' },
  hue: { nominal: 'good', ordinal: 'marginal', numerical: 'poor' },
  shape: { nominal: 'good', ordinal: 'poor', numerical: 'poor' },
  orientation: { nominal: 'good', ordinal: 'poor', numerical: 'poor' },
};
const RATING_WORD = { good: 'Good', marginal: 'Marginal', poor: 'Poor' };
const RATING_CLASS = { good: 'text-teal-700 font-semibold', marginal: 'text-amber-700', poor: 'text-rose-700' };

function points() {
  const { waterPoints } = getValleyLayers();
  return waterPoints;
}

function attrInfo(key) {
  const a = ATTRS[key];
  if (key === 'village') {
    const names = getValley().villages.map((p) => p.name);
    return { ...a, cats: names, get: (w) => names.indexOf(w.village) };
  }
  if (a.level !== 'numerical') return a;
  const vals = points().map(a.get).filter((x) => x !== null && x !== undefined);
  return { ...a, min: Math.min(...vals), max: Math.max(...vals) };
}

// Turn one attribute value into one visual variable. Returns part of a symbol.
function encode(a, vv, raw) {
  const missing = raw === null || raw === undefined || raw < 0;
  if (missing) return { missing: true };
  if (a.level === 'numerical') {
    const t = (raw - a.min) / (a.max - a.min || 1);
    if (vv === 'size') return { s: 0.45 + 1.95 * Math.sqrt(t) };
    if (vv === 'value') return { fill: rampRgb(0.18 + 0.82 * t, 'blues') };
    if (vv === 'hue') return { fill: hsl(240 - 240 * t) };
    if (vv === 'shape') return { shape: SHAPES[Math.min(4, Math.floor(t * 5))] };
    return { angle: 90 * t };
  }
  const m = a.cats.length;
  const j = raw;
  if (vv === 'size') return { s: 0.8 + (1.5 * j) / Math.max(1, m - 1) };
  if (vv === 'value') return { fill: rampRgb(0.2 + (0.8 * j) / Math.max(1, m - 1), 'blues') };
  if (vv === 'hue') return { fill: hexRgb(QUAL[j % QUAL.length]) };
  if (vv === 'shape') return { shape: SHAPES[j % SHAPES.length] };
  return { angle: (180 * j) / m };
}

// Fully saturated hue h (degrees) at medium lightness.
function hsl(h) {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return 255 * (0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}
function hexRgb(h) {
  return [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
}
const css = (rgb) => `rgb(${rgb.map((x) => Math.round(x)).join(',')})`;

function symbolPath(shape, s) {
  const pts = (n, rot, r = s) => Array.from({ length: n }, (_, k) => {
    const t = rot + (2 * Math.PI * k) / n;
    return [r * Math.cos(t), r * Math.sin(t)];
  });
  const poly = (p) => `M${p.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join('L')}Z`;
  switch (shape) {
    case 'square':
      return poly([[-0.85 * s, -0.85 * s], [0.85 * s, -0.85 * s], [0.85 * s, 0.85 * s], [-0.85 * s, 0.85 * s]]);
    case 'triangle':
      return poly(pts(3, -Math.PI / 2, 1.15 * s));
    case 'diamond':
      return poly(pts(4, -Math.PI / 2, 1.1 * s));
    case 'hexagon':
      return poly(pts(6, 0, s));
    case 'plus': {
      const a = 0.35 * s;
      const b = s;
      return poly([[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]);
    }
    case 'star': {
      const outer = pts(5, -Math.PI / 2, 1.2 * s);
      const inner = pts(5, -Math.PI / 2 + Math.PI / 5, 0.5 * s);
      return poly(outer.flatMap((p, k) => [p, inner[k]]));
    }
    default:
      return `M${-s},0a${s},${s} 0 1,0 ${2 * s},0a${s},${s} 0 1,0 ${-2 * s},0Z`;
  }
}

function MapSymbol({ x, y, sym, scale = 1, strokeWidth = 1 }) {
  if (sym.missing) {
    return <circle cx={x} cy={y} r={0.55 * scale} fill="none" stroke="#78716c" strokeWidth={strokeWidth} strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke" />;
  }
  const s = (sym.s ?? 1.25) * scale;
  const fill = sym.fill ? css(sym.fill) : '#44403c';
  return (
    <g transform={`translate(${x},${y})`}>
      <path d={symbolPath(sym.shape || 'circle', s)} fill={fill} stroke="white" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
      {sym.angle !== undefined && (
        <line
          x1={-1.9 * s}
          y1={0}
          x2={1.9 * s}
          y2={0}
          transform={`rotate(${-sym.angle})`}
          stroke="#1c1917"
          strokeWidth={2.2 * strokeWidth}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </g>
  );
}

function combine(channels, w) {
  const sym = {};
  for (const ch of channels) {
    const part = encode(ch.a, ch.vv, ch.a.get(w));
    if (part.missing) return { missing: true };
    Object.assign(sym, part);
  }
  return sym;
}

function Legend({ ch }) {
  const { a, vv } = ch;
  let items;
  if (a.level === 'numerical') {
    const vals = [a.min, a.min + (a.max - a.min) / 2, a.max];
    items = vals.map((x) => ({ label: `${fmt(x, 0)}${a.unit}`, sym: encode(a, vv, x) }));
  } else items = a.cats.map((c, j) => ({ label: c, sym: encode(a, vv, j) }));
  return (
    <div>
      <div className="text-xs text-stone-600 mb-1">
        {a.label} shown by {VARS.find((v) => v.value === vv).label.toLowerCase()}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {items.map((it) => (
          <div key={it.label} className="flex items-center gap-1.5 text-xs text-stone-700">
            <svg width={30} height={30} viewBox="-3 -3 6 6">
              <MapSymbol x={0} y={0} sym={it.sym} scale={1} strokeWidth={0.6} />
            </svg>
            <span>{it.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function levelName(a) {
  return a.level === 'numerical' ? `numerical (${a.sub})` : a.level;
}

function verdict(a, vv) {
  let r = RATING[vv][a.level];
  const n = a.cats ? a.cats.length : 0;
  const notes = [];
  if (vv === 'size' && a.level === 'nominal') notes.push('Bigger symbols read as "more", so the map suggests that one category outranks another when it does not.');
  if (vv === 'size' && a.sub === 'interval') {
    r = 'marginal';
    notes.push('Years have no true zero, so sizes can only show order here. A well from 2010 is not "twice" one from 1990, but areas invite that reading.');
  }
  if (vv === 'size' && a.sub === 'ratio') notes.push('Depth has a true zero, so symbol area in proportion to the value lets readers compare amounts. Springs (0 m) shrink to dots.');
  if (vv === 'size' && a.level === 'ordinal') notes.push('Three sizes show three ranked classes clearly.');
  if (vv === 'value' && a.level === 'nominal') notes.push('Light to dark reads as low to high, which invents an order the categories do not have.');
  if (vv === 'value' && a.level === 'ordinal') notes.push('Light to dark is read as low to high without a legend, which is exactly what ordered classes need.');
  if (vv === 'value' && a.level === 'numerical') notes.push('Readers rank lightness well but cannot judge how much darker means how much more, so lightness works best after the data are put into a few classes.');
  if (vv === 'hue' && a.level === 'nominal') notes.push(n > 6 ? `${n} hues are about the most readers can keep apart; with more, colours start to look alike.` : 'Different hues say "different kind" without saying "more", and they stand out at a glance.');
  if (vv === 'hue' && a.level === 'ordinal') notes.push('Hues have no built-in order: is green more than orange? A hue sequence only works when lightness changes with it.');
  if (vv === 'hue' && a.level === 'numerical') notes.push('A rainbow of hues has no natural order, so readers must check the legend for every point, and some neighbouring hues look alike.');
  if (vv === 'shape' && a.level === 'nominal') {
    if (n > 5) {
      r = 'marginal';
      notes.push(`Telling ${n} small shapes apart takes effort, and readers cannot pick out one shape quickly in a crowd.`);
    } else notes.push('Shapes separate a few categories without implying order. They are harder to spot at a glance than hues.');
  }
  if (vv === 'shape' && a.level !== 'nominal') notes.push('A triangle is not more than a square. Shape gives no sense of order or amount, and numbers must be cut into arbitrary groups first.');
  if (vv === 'orientation' && a.level === 'nominal') {
    if (n > 4) {
      r = 'marginal';
      notes.push('Beyond about four directions the angles get too close to tell apart.');
    } else notes.push('A few distinct directions separate categories well and need no colour, which helps on black and white maps.');
  }
  if (vv === 'orientation' && a.level !== 'nominal') notes.push('Angles have no obvious low or high end, so readers cannot rank the symbols.');
  return { r, notes };
}

const TASKS = [
  { q: 'Show which water points are springs, hand pumps or tube wells.', attr: 'type', best: ['hue', 'shape'], why: 'Type is nominal: kinds with no order. Hue and shape tell kinds apart without suggesting that one is more than another.' },
  { q: 'Show how deep each well is, so readers can compare depths.', attr: 'depth', best: ['size'], why: 'Depth is a ratio quantity with a true zero. Size is the variable readers judge as "more" and roughly "how much more".' },
  { q: 'Show nitrate as low, raised and over the guideline.', attr: 'nitrate', best: ['value', 'size'], why: 'Three ranked classes are ordinal. Light to dark, or small to large, reads as low to high at once.' },
  { q: 'Make broken water points jump out among the working ones.', attr: 'status', best: ['hue'], why: 'Hue is the most selective variable: an orange symbol among green ones is found almost instantly. Shape and orientation need a closer look.' },
  { q: 'Show the year each well was drilled, oldest to newest.', attr: 'built', best: ['value'], why: 'Years are ordered but have no true zero (interval data). Light to dark shows older to newer without implying that one year is "twice" another, as size would.' },
];

function Quiz({ onTry }) {
  const [answers, setAnswers] = useState({});
  const score = TASKS.filter((t, k) => answers[k] && t.best.includes(answers[k])).length;
  const done = Object.keys(answers).length;
  return (
    <div className="space-y-3">
      <div className="text-sm text-stone-600">
        Pick the visual variable you would use for each job. {done > 0 && <span className="font-semibold text-stone-800">{score} of {done} answered well so far.</span>}
      </div>
      {TASKS.map((t, k) => {
        const pick = answers[k];
        const ok = pick && t.best.includes(pick);
        return (
          <div key={t.q} className="rounded-xl border border-stone-200 p-3 space-y-2">
            <div className="text-sm font-medium text-stone-800">
              {k + 1}. {t.q} <span className="text-xs text-stone-500">({levelName(attrInfo(t.attr))} data)</span>
            </div>
            <Segmented options={VARS} value={pick} onChange={(v) => setAnswers({ ...answers, [k]: v })} wrap />
            {pick && (
              <Callout tone={ok ? 'tip' : 'bad'} title={ok ? 'Good choice' : `Better: ${t.best.map((b) => VARS.find((v) => v.value === b).label.toLowerCase()).join(' or ')}`}>
                {t.why}{' '}
                <button type="button" className="underline font-medium" onClick={() => onTry(t.attr, pick)}>
                  See your choice on the map
                </button>
              </Callout>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function VisualVariables() {
  const v = getValley();
  const W = points();
  const [tab, setTab] = useState('map');
  const [attr, setAttr] = useState('type');
  const [vv, setVv] = useState('hue');
  const [second, setSecond] = useState(false);
  const [attr2, setAttr2] = useState('depth');
  const [vv2, setVv2] = useState('size');

  const a = attrInfo(attr);
  const a2 = attrInfo(attr2);
  const channels = [{ a, vv }];
  if (second && !(attr2 === attr) && vv2 !== vv) channels.push({ a: a2, vv: vv2 });
  const clash = second && (attr2 === attr || vv2 === vv);
  const syms = W.map((w) => combine(channels, w));
  const ver = verdict(a, vv);
  const ver2 = channels[1] ? verdict(a2, vv2) : null;

  const base = (i) => {
    const g = 214 + 36 * v.hill.data[i];
    const lc = v.landcover.data[i];
    if (lc === 0) return [196, 220, 236];
    return [g, g - 2, g - 8];
  };

  const tryIt = (key, pick) => {
    setAttr(key);
    setVv(pick);
    setSecond(false);
    setTab('map');
  };

  const matrixRows = VARS.map((x) => ({ key: x.value, name: x.label, ...RATING[x.value] }));
  const cell = (lvl) => (row) => {
    const here = row.key === vv && a.level === lvl;
    return <span className={`${RATING_CLASS[row[lvl]]} ${here ? 'underline decoration-2' : ''}`}>{RATING_WORD[row[lvl]]}</span>;
  };

  return (
    <Lab
      aside={
        tab === 'map' ? (
          <>
            <Panel title="Attribute of the water points">
              <Segmented options={Object.entries(ATTRS).map(([value, x]) => ({ value, label: x.label }))} value={attr} onChange={setAttr} wrap />
              <div className="text-xs text-stone-500">
                Level of measurement: <span className="font-semibold text-stone-700">{levelName(a)}</span>
              </div>
            </Panel>
            <Panel title="Show it with">
              <Segmented options={VARS} value={vv} onChange={setVv} wrap />
            </Panel>
            <Panel title="Second attribute">
              <Toggle label="Show a second attribute at the same time" checked={second} onChange={setSecond} />
              {second && (
                <>
                  <Segmented options={Object.entries(ATTRS).map(([value, x]) => ({ value, label: x.label }))} value={attr2} onChange={setAttr2} wrap />
                  <Segmented options={VARS} value={vv2} onChange={setVv2} wrap />
                </>
              )}
            </Panel>
          </>
        ) : (
          <Panel title="The rule of thumb">
            <div className="text-sm text-stone-700 space-y-2">
              <p>Ask first what kind of data it is.</p>
              <p><b>Kinds</b> (nominal): hue or shape.</p>
              <p><b>Ranks</b> (ordinal): lightness or size.</p>
              <p><b>Amounts</b> (numerical): size, or lightness after classing.</p>
              <p>Then ask what the reader must do: spot one group at a glance, compare amounts, or read exact values.</p>
            </div>
          </Panel>
        )
      }
    >
      <Segmented
        options={[
          { value: 'map', label: 'Symbolise the water points' },
          { value: 'quiz', label: 'Choose for the reader' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'map' ? (
        <>
          <Figure caption={`${W.length} water points in the Sarwan Valley. Dashed rings have no value for the attribute (springs have no year built).`}>
            <ValleyMap color={base} deps={[]}>
              <g>
                {W.map((w, k) => (
                  <MapSymbol key={w.id} x={w.c} y={w.r} sym={syms[k]} />
                ))}
              </g>
            </ValleyMap>
            <div className="space-y-2 mt-2">
              <Legend ch={channels[0]} />
              {channels[1] && <Legend ch={channels[1]} />}
            </div>
          </Figure>
          <Callout tone={ver.r === 'good' ? 'tip' : ver.r === 'marginal' ? 'warn' : 'bad'} title={`${RATING_WORD[ver.r]}: ${VARS.find((x) => x.value === vv).label.toLowerCase()} for ${levelName(a)} data`}>
            {ver.notes.join(' ')}
          </Callout>
          {ver2 && (
            <Callout tone={ver2.r === 'good' ? 'tip' : ver2.r === 'marginal' ? 'warn' : 'bad'} title={`${RATING_WORD[ver2.r]}: ${VARS.find((x) => x.value === vv2).label.toLowerCase()} for ${levelName(a2)} data`}>
              {ver2.notes.join(' ')} Two variables on one symbol work when each is easy to see past the other, as size and hue are. Two that both change the look of the fill, such as hue and lightness, get in each other's way.
            </Callout>
          )}
          {clash && (
            <Callout tone="warn" title="Pick something different for the second attribute">
              The second attribute needs its own attribute and its own visual variable, or it simply replaces the first.
            </Callout>
          )}
          <div>
            <div className="text-xs font-semibold text-stone-600 mb-1">How well each visual variable suits each level of measurement</div>
            <MiniTable
              columns={[
                { key: 'name', label: 'Visual variable' },
                { key: 'nominal', label: 'Nominal', render: cell('nominal') },
                { key: 'ordinal', label: 'Ordinal', render: cell('ordinal') },
                { key: 'numerical', label: 'Numerical', render: cell('numerical') },
              ]}
              rows={matrixRows}
              highlight={(row) => row.key === vv}
            />
            <div className="text-[11px] text-stone-500 mt-1">After Bertin (1967) and MacEachren (1995). Position, the most powerful variable of all, is already used by the map itself.</div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => tryIt('nitrate', 'value')}>A good ordinal map</Button>
            <Button onClick={() => tryIt('type', 'size')}>A misleading nominal map</Button>
          </div>
        </>
      ) : (
        <Quiz onTry={tryIt} />
      )}
    </Lab>
  );
}
