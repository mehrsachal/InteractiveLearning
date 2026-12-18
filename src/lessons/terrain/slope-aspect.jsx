import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Toggle, Callout, CategoryLegend, RampLegend, MiniTable, Formula } from '../../course/kit/ui';
import ValleyMap from '../../course/valley/ValleyMap';
import { getValley, N, CELL, LANDCOVER } from '../../course/studyArea';
import { window3, hornGradient, slopeDeg, aspectDeg } from '../../course/kit/terrain';
import { rampRgb, hexToRgb } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const DIRS = [
  { key: 'N', label: 'North', color: '#e11d48' },
  { key: 'NE', label: 'North-east', color: '#f97316' },
  { key: 'E', label: 'East', color: '#eab308' },
  { key: 'SE', label: 'South-east', color: '#84cc16' },
  { key: 'S', label: 'South', color: '#06b6d4' },
  { key: 'SW', label: 'South-west', color: '#3b82f6' },
  { key: 'W', label: 'West', color: '#6366f1' },
  { key: 'NW', label: 'North-west', color: '#d946ef' },
];
const DIR_RGB = DIRS.map((d) => hexToRgb(d.color));
const FLAT = 2; // degrees: below this a cell counts as flat for aspect
const dirIndex = (asp) => Math.round(asp / 45) % 8;

const SLOPE_CLASSES = [
  { upper: 5, label: '0–5°', color: '#fef3c7' },
  { upper: 15, label: '5–15°', color: '#fcd34d' },
  { upper: 25, label: '15–25°', color: '#f59e0b' },
  { upper: 35, label: '25–35°', color: '#c2410c' },
  { upper: 90, label: 'over 35°', color: '#7c2d12' },
];
const CLASS_RGB = SLOPE_CLASSES.map((c) => hexToRgb(c.color));

function Compass({ aspect, slope }) {
  const R = 52;
  const flat = aspect < 0 || slope < FLAT;
  const rad = ((aspect - 90) * Math.PI) / 180;
  const len = Math.min(1, slope / 45) * (R - 8) + 8;
  return (
    <svg viewBox="-70 -70 140 140" className="w-36 h-36 mx-auto">
      <circle r={R} fill="#fafaf9" stroke="#d6d3d1" />
      {DIRS.map((d, k) => {
        const a = ((k * 45 - 90) * Math.PI) / 180;
        return (
          <text key={d.key} x={Math.cos(a) * (R + 10)} y={Math.sin(a) * (R + 10)} fontSize={k % 2 ? 8 : 10} fontWeight={k % 2 ? 400 : 700} textAnchor="middle" dominantBaseline="middle" fill="#57534e">
            {d.key}
          </text>
        );
      })}
      {flat ? (
        <text textAnchor="middle" dominantBaseline="middle" fontSize={11} fill="#78716c">
          flat
        </text>
      ) : (
        <>
          <line x1={0} y1={0} x2={Math.cos(rad) * len} y2={Math.sin(rad) * len} stroke={DIRS[dirIndex(aspect)].color} strokeWidth={4} strokeLinecap="round" />
          <circle cx={Math.cos(rad) * len} cy={Math.sin(rad) * len} r={4} fill={DIRS[dirIndex(aspect)].color} />
        </>
      )}
      <circle r={3} fill="#44403c" />
    </svg>
  );
}

function ByHand({ v }) {
  const [cell, setCell] = useState([88, 41]);
  const [forget, setForget] = useState(false);
  const size = forget ? 1 : CELL;
  const w = window3(v.dem, cell[0], cell[1]);
  const { dzdx, dzdy } = hornGradient(w, size);
  const rise = Math.hypot(dzdx, dzdy);
  const s = slopeDeg(dzdx, dzdy);
  const asp = aspectDeg(dzdx, dzdy);
  const z = (k) => fmt(w[k], 0);
  return (
    <Lab
      aside={
        <>
          <Panel title={`3 × 3 window at cell (${cell[0]}, ${cell[1]})`}>
            <div className="grid grid-cols-3 gap-1">
              {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((k) => (
                <div key={k} className={`rounded-md text-center py-1.5 ${k === 'e' ? 'bg-amber-200' : 'bg-amber-50'}`}>
                  <div className="text-[10px] text-stone-500">{k}</div>
                  <div className="font-mono text-sm">{z(k)}</div>
                </div>
              ))}
            </div>
            <div className="text-xs text-stone-500">North is up. Heights in metres. Click the map to pick another cell.</div>
            <Toggle label="Forget the cell size" checked={forget} onChange={setForget} hint="divide by 8 × 1 instead of 8 × 100 m" />
          </Panel>
          <Panel title="Downhill direction">
            <Compass aspect={asp} slope={s} />
            <div className="text-center text-sm">
              {asp < 0 || s < FLAT ? 'Flat' : `${DIRS[dirIndex(asp)].label}-facing, ${fmt(asp, 0)}°`}
            </div>
          </Panel>
        </>
      }
    >
      <Figure caption="Click a cell. Slope and aspect come from its eight neighbours, using Horn’s method.">
        <ValleyMap base="hillshade" onCell={(c, r) => setCell([c, r])}>
          <rect x={cell[0] - 1} y={cell[1] - 1} width={3} height={3} fill="none" stroke="#f59e0b" strokeWidth={2} vectorEffect="non-scaling-stroke" pointerEvents="none" />
        </ValleyMap>
      </Figure>
      <Formula>
        {`rise east  dz/dx = ((c + 2f + i) − (a + 2d + g)) / (8 × ${size})
            = ((${z('c')} + 2×${z('f')} + ${z('i')}) − (${z('a')} + 2×${z('d')} + ${z('g')})) / ${8 * size}
            = ${fmt(dzdx, 4)}
rise north dz/dy = ((a + 2b + c) − (g + 2h + i)) / (8 × ${size})
            = ((${z('a')} + 2×${z('b')} + ${z('c')}) − (${z('g')} + 2×${z('h')} + ${z('i')})) / ${8 * size}
            = ${fmt(dzdy, 4)}

steepest rise = √(dz/dx² + dz/dy²) = ${fmt(rise, 4)}
slope  = atan(${fmt(rise, 4)}) = ${fmt(s, 1)}°   or   ${fmt(rise * 100, 1)}%
aspect = the direction of (−dz/dx, −dz/dy), clockwise from north = ${asp < 0 ? 'flat' : `${fmt(asp, 0)}°`}`}
      </Formula>
      {forget && (
        <Callout tone="bad" title="Every slope looks like a cliff">
          Without the cell size, a 30 m rise across the window reads as 30 m up for every 1 m across, and the slope comes out close to 90°. The same thing happens when a DEM stored in latitude and longitude is used without converting degrees to metres. That is what the z-factor in slope tools is for.
        </Callout>
      )}
    </Lab>
  );
}

function Maps({ v, mode }) {
  const [units, setUnits] = useState('deg');
  const [classes, setClasses] = useState(true);
  const [fade, setFade] = useState(false);
  const [hover, setHover] = useState(null);
  const slope = v.slope.data;
  const aspect = v.aspect.data;

  const slopeTable = useMemo(() => {
    const n = SLOPE_CLASSES.map(() => 0);
    for (const s of slope) n[SLOPE_CLASSES.findIndex((c) => s < c.upper)]++;
    return SLOPE_CLASSES.map((c, k) => ({ key: c.label, label: c.label, color: c.color, n: n[k] }));
  }, [slope]);

  const aspectTable = useMemo(() => {
    const rows = DIRS.map((d) => ({ key: d.key, label: d.label, color: d.color, n: 0, snow: 0, forest: 0 }));
    let flat = 0;
    for (let i = 0; i < N * N; i++) {
      if (slope[i] < FLAT || aspect[i] < 0) {
        flat++;
        continue;
      }
      const row = rows[dirIndex(aspect[i])];
      row.n++;
      if (v.landcover.data[i] === 6) row.snow++;
      if (v.landcover.data[i] === 3) row.forest++;
    }
    return { rows, flat };
  }, [slope, aspect, v]);

  const color = (i) => {
    if (mode === 'slope') {
      if (classes) return CLASS_RGB[SLOPE_CLASSES.findIndex((c) => slope[i] < c.upper)];
      return rampRgb(Math.min(1, slope[i] / 50), 'oranges');
    }
    if (slope[i] < FLAT || aspect[i] < 0) return [214, 211, 209];
    const rgb = DIR_RGB[dirIndex(aspect[i])];
    if (!fade) return rgb;
    const t = Math.min(1, slope[i] / 35);
    return rgb.map((x) => 245 + (x - 245) * t);
  };

  const hi = hover ? hover[1] * N + hover[0] : null;
  const total = N * N;
  return (
    <Lab
      aside={
        <>
          {mode === 'slope' ? (
            <Panel title="Slope">
              <Segmented options={[{ value: 'deg', label: 'Degrees' }, { value: 'pct', label: 'Percent' }]} value={units} onChange={setUnits} />
              <Toggle label="Show as classes" checked={classes} onChange={setClasses} />
              <div className="text-xs text-stone-500">45° is a 100% slope: one metre up for every metre across. 90° would be infinite percent.</div>
            </Panel>
          ) : (
            <Panel title="Aspect">
              <Toggle label="Fade gentle slopes" checked={fade} onChange={setFade} hint="aspect matters less where the ground is nearly flat" />
              <div className="text-xs text-stone-500">Cells under {FLAT}° are shown as flat. Aspect is a direction, so 359° and 1° are neighbours, not opposites.</div>
            </Panel>
          )}
          <Panel title={hover ? `Cell (${hover[0]}, ${hover[1]})` : 'Hover over the map'}>
            {hi != null && (
              <div className="text-sm font-mono space-y-0.5">
                <div>{fmt(v.dem.data[hi], 0)} m</div>
                <div>
                  slope {units === 'pct' && mode === 'slope' ? `${fmt(Math.tan((slope[hi] * Math.PI) / 180) * 100, 0)}%` : `${fmt(slope[hi], 1)}°`}
                </div>
                <div>aspect {slope[hi] < FLAT ? 'flat' : `${fmt(aspect[hi], 0)}° (${DIRS[dirIndex(aspect[hi])].key})`}</div>
                <div className="font-sans text-xs text-stone-500">{LANDCOVER[v.landcover.data[hi]].name}</div>
              </div>
            )}
          </Panel>
        </>
      }
    >
      <Figure caption={mode === 'slope' ? 'Slope: the steepest rise at each cell.' : 'Aspect: the compass direction each slope faces, downhill.'}>
        <ValleyMap color={color} deps={[mode, classes, fade]} onHover={(c, r) => setHover(c == null ? null : [c, r])} />
      </Figure>
      {mode === 'slope' && !classes && <RampLegend ramp="oranges" min={0} max={units === 'pct' ? 119 : 50} label={units === 'pct' ? 'Slope (%)' : 'Slope (°)'} format={(x) => fmt(x, 0)} />}
      {mode === 'slope' ? (
        <MiniTable
          rows={slopeTable}
          columns={[
            { key: 'label', label: units === 'pct' ? 'slope (degrees, % in brackets)' : 'slope', render: (r) => (
              <span className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ background: r.color }} />
                {units === 'pct' ? `${r.label} (${pctLabel(r.label)})` : r.label}
              </span>
            ) },
            { key: 'km', label: 'km²', align: 'right', mono: true, render: (r) => fmt((r.n * CELL * CELL) / 1e6, 1) },
            { key: 'pct', label: 'share', align: 'right', mono: true, render: (r) => `${fmt((100 * r.n) / total, 0)}%` },
          ]}
        />
      ) : (
        <>
          <CategoryLegend columns={3} items={[...DIRS.map((d) => ({ color: d.color, label: d.label })), { color: '#d6d3d1', label: 'Flat' }]} />
          <MiniTable
            rows={aspectTable.rows}
            columns={[
              { key: 'label', label: 'facing', render: (r) => r.label },
              { key: 'n', label: 'share of slopes', align: 'right', mono: true, render: (r) => `${fmt((100 * r.n) / (total - aspectTable.flat), 0)}%` },
              { key: 'snow', label: 'snow and ice', align: 'right', mono: true, render: (r) => `${fmt((100 * r.snow) / r.n, 0)}%` },
              { key: 'forest', label: 'forest', align: 'right', mono: true, render: (r) => `${fmt((100 * r.forest) / r.n, 0)}%` },
            ]}
          />
          <Callout tone="tip">The sunny side of the valley looks different. North-facing slopes stay in shade for much of the winter, so they keep more snow and stay moist enough for forest: about 55% of north-west-facing slopes are forested, against 17% of south-facing ones. In the southern hemisphere the pattern flips.</Callout>
        </>
      )}
    </Lab>
  );
}

function pctLabel(label) {
  const nums = label.match(/\d+/g).map(Number);
  const p = (d) => Math.round(Math.tan((d * Math.PI) / 180) * 100);
  return nums.length === 2 ? `${p(nums[0])}–${p(nums[1])}%` : `over ${p(nums[0])}%`;
}

export default function SlopeAspect() {
  const v = getValley();
  const [tab, setTab] = useState('hand');
  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { value: 'hand', label: 'Work it out' },
          { value: 'slope', label: 'Slope map' },
          { value: 'aspect', label: 'Aspect map' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'hand' ? <ByHand v={v} /> : <Maps key={tab} v={v} mode={tab} />}
    </div>
  );
}
