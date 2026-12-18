import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Segmented, Slider, Toggle, Stat, StatGrid, Callout } from '../../course/kit/ui';
import ValleyMap, { Places } from '../../course/valley/ValleyMap';
import { getValley, N, LANDCOVER } from '../../course/studyArea';
import { zoneOutline } from '../../course/zones';
import { getDistricts, equalInterval, classOf, schemeColors, SCHEMES, simulateCvd, lightness, deltaE } from '../../course/cartography';
import { hexToRgb, rgbToHex } from '../../course/kit/ramps';
import { fmt } from '../../course/kit/geom';

const LC_SHARE = 5586 / (120 * 120); // valley-wide forest share, as a fraction

const DATA = {
  elev: { label: 'Mean elevation', kind: 'sequential', unit: 'm', help: 'An amount that runs from low to high.' },
  forestDiff: { label: 'Forest compared with the valley', kind: 'diverging', unit: 'points', help: `Forest cover minus the valley-wide ${fmt(LC_SHARE * 100, 0)}%, so zero is a meaningful middle.` },
  cover: { label: 'Main land cover', kind: 'qualitative', unit: '', help: 'The most common land cover in each district: kinds, not amounts.' },
};

const SCHEME_LIST = [...Object.entries(SCHEMES).map(([value, s]) => ({ value, label: s.label, kind: s.kind })), { value: 'conventional', label: 'Conventional land cover', kind: 'qualitative' }];

const VISION = [
  { value: 'normal', label: 'Typical vision' },
  { value: 'deutan', label: 'Deuteranopia' },
  { value: 'protan', label: 'Protanopia' },
  { value: 'tritan', label: 'Tritanopia' },
  { value: 'grey', label: 'Greyscale print' },
];

const VERDICTS = {
  sequential: {
    sequential: ['good', 'Light to dark follows low to high, so readers can rank districts without the legend.'],
    diverging: ['marginal', 'A diverging scheme suggests that the middle class is a special value with two kinds of departure from it. Elevation has no such middle, so the light band in the centre means nothing.'],
    qualitative: ['poor', 'Unrelated hues hide the order: nothing tells the reader that purple is higher than green. Every district needs a trip to the legend.'],
    rainbow: ['poor', 'The rainbow runs from dark blue through bright greens and yellow to a darker red. Lightness goes up and down, so the brightest band in the middle stands out as if it were special, and neighbouring hues blur together for many readers.'],
  },
  diverging: {
    sequential: ['marginal', 'One hue from light to dark ranks the districts, but the crossing from below to above the valley average disappears.'],
    diverging: ['good', 'Two hues meet at a light neutral colour, so districts below and above the valley average read as two different stories, and darker means further from it.'],
    qualitative: ['poor', 'Unordered hues hide both the order and the split at zero.'],
    rainbow: ['poor', 'A rainbow has no neutral middle and its lightness jumps around, so zero does not stand out and the order is hard to read.'],
  },
  qualitative: {
    sequential: ['poor', 'Light to dark suggests that one land cover is "more" than another. Kinds need hues that differ without ranking.'],
    diverging: ['poor', 'A diverging scheme invents a middle category and two directions away from it. Land cover kinds have neither.'],
    qualitative: ['good', 'Hues of similar lightness tell kinds apart without suggesting an order.'],
    rainbow: ['marginal', 'The hues are distinct, but their lightness differs a lot, so some categories look more important than others.'],
  },
};

function schemeKind(name) {
  return name === 'conventional' ? 'qualitative' : SCHEMES[name].kind;
}

function useDistrictData() {
  const D = getDistricts();
  const v = getValley();
  return useMemo(() => {
    const cnt = D.list.map(() => new Array(LANDCOVER.length).fill(0));
    for (let i = 0; i < N * N; i++) cnt[D.zones.id[i]][v.landcover.data[i]]++;
    const mode = cnt.map((c) => c.indexOf(Math.max(...c)));
    const used = [...new Set(mode)].sort((a, b) => a - b);
    return {
      elev: D.list.map((d) => d.elev),
      forestDiff: D.list.map((d) => d.forest - LC_SHARE * 100),
      cover: mode.map((m) => used.indexOf(m)),
      coverClasses: used,
    };
  }, [D, v]);
}

function Profile({ colors, vision }) {
  const W = 300;
  const H = 150;
  const k = colors.length;
  const X = (j) => 30 + (j * (W - 50)) / Math.max(1, k - 1);
  const Y = (L) => H - 20 - (L / 100) * (H - 34);
  const Ls = colors.map((c) => lightness(simulateCvd(c, vision)));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm">
      {[0, 50, 100].map((L) => (
        <g key={L}>
          <line x1={26} x2={W - 14} y1={Y(L)} y2={Y(L)} stroke="#e7e5e4" />
          <text x={22} y={Y(L) + 3} fontSize={9} textAnchor="end" fill="#78716c">
            {L}
          </text>
        </g>
      ))}
      <polyline points={Ls.map((L, j) => `${X(j)},${Y(L)}`).join(' ')} fill="none" stroke="#57534e" strokeWidth={1.5} />
      {Ls.map((L, j) => (
        <circle key={j} cx={X(j)} cy={Y(L)} r={6} fill={rgbToHex(simulateCvd(colors[j], vision))} stroke="#1c1917" strokeWidth={0.8} />
      ))}
      <text x={W / 2} y={H - 4} fontSize={9} textAnchor="middle" fill="#78716c">
        class, from first to last
      </text>
      <text x={8} y={12} fontSize={9} fill="#78716c">
        Lightness L*
      </text>
    </svg>
  );
}

export default function ColorSchemes() {
  const v = getValley();
  const D = getDistricts();
  const values = useDistrictData();
  const [data, setData] = useState('elev');
  const [scheme, setScheme] = useState('blues');
  const [k, setK] = useState(5);
  const [vision, setVision] = useState('normal');
  const [zeroMid, setZeroMid] = useState(true);
  const outline = useMemo(() => zoneOutline(D.zones), [D]);

  const info = DATA[data];
  const vals = values[data];
  const nClasses = info.kind === 'qualitative' ? values.coverClasses.length : k;

  let breaks = null;
  if (info.kind !== 'qualitative') {
    if (info.kind === 'diverging' && zeroMid) {
      const m = Math.max(...vals.map(Math.abs));
      breaks = Array.from({ length: k + 1 }, (_, j) => -m + (2 * m * j) / k);
    } else breaks = equalInterval(vals, k);
  }
  const colors =
    scheme === 'conventional' ? values.coverClasses.map((c) => hexToRgb(LANDCOVER[c].color)) : schemeColors(scheme, nClasses);
  const classIdx = vals.map((x) => (breaks ? classOf(x, breaks) : x));
  const shown = colors.map((c) => simulateCvd(c, vision));

  const color = (i) => {
    const c = shown[classIdx[D.zones.id[i]]];
    const h = 0.9 + 0.1 * v.hill.data[i];
    return c.map((x) => x * h);
  };

  const [rating, text] = VERDICTS[info.kind][schemeKind(scheme) === 'rainbow' ? 'rainbow' : schemeKind(scheme)];
  let minDE = Infinity;
  for (let a = 0; a < shown.length; a++)
    for (let b = a + 1; b < shown.length; b++) {
      if (info.kind !== 'qualitative' && b !== a + 1) continue;
      minDE = Math.min(minDE, deltaE(shown[a], shown[b]));
    }
  const Ls = shown.map(lightness);
  let monotonic = true;
  for (let j = 2; j < Ls.length; j++) if (Math.sign(Ls[j] - Ls[j - 1]) !== Math.sign(Ls[1] - Ls[0])) monotonic = false;

  const labels = breaks
    ? colors.map((_, j) => `${fmt(breaks[j], 0)} to ${fmt(breaks[j + 1], 0)}`)
    : values.coverClasses.map((c) => LANDCOVER[c].name);
  const counts = colors.map((_, j) => classIdx.filter((x) => x === j).length);

  // For a diverging scheme on diverging data: districts whose colour sits on
  // the wrong side of the neutral middle.
  let wrongSide = 0;
  if (info.kind === 'diverging' && schemeKind(scheme) === 'diverging') {
    const mid = (k - 1) / 2;
    vals.forEach((x, d) => {
      const j = classIdx[d];
      if ((x > 0 && j < mid) || (x < 0 && j > mid)) wrongSide++;
    });
  }

  const pickData = (d) => {
    setData(d);
    setScheme(d === 'elev' ? 'blues' : d === 'forestDiff' ? 'brbg' : 'dark');
  };

  return (
    <Lab
      aside={
        <>
          <Panel title="Data">
            <Segmented options={Object.entries(DATA).map(([value, x]) => ({ value, label: x.label }))} value={data} onChange={pickData} wrap />
            <div className="text-xs text-stone-500">{info.help}</div>
            {info.kind === 'diverging' && <Toggle label="Put the neutral colour at zero" checked={zeroMid} onChange={setZeroMid} hint="otherwise the middle class falls wherever the data's middle is" />}
            {info.kind !== 'qualitative' && <Slider label="Classes" value={k} min={3} max={7} onChange={(x) => setK(Math.round(x))} />}
          </Panel>
          <Panel title="Colour scheme">
            <Segmented
              options={SCHEME_LIST.filter((x) => x.value !== 'conventional' || data === 'cover').map(({ value, label }) => ({ value, label }))}
              value={scheme}
              onChange={setScheme}
              wrap
            />
          </Panel>
          <Panel title="View the map as">
            <Segmented options={VISION} value={vision} onChange={setVision} wrap />
          </Panel>
          <StatGrid>
            <Stat
              label={info.kind === 'qualitative' ? 'Closest pair of colours' : 'Closest neighbouring classes'}
              value={`ΔE ${fmt(minDE, 0)}`}
              hint={minDE < 10 ? 'hard to tell apart' : minDE < 20 ? 'distinct up close' : 'easy to tell apart'}
              tone={minDE < 10 ? 'bad' : minDE < 20 ? 'neutral' : 'good'}
            />
            <Stat
              label="Lightness order"
              value={info.kind === 'qualitative' ? 'not needed' : monotonic ? 'steady' : 'up and down'}
              hint={info.kind === 'sequential' ? 'should change in one direction' : info.kind === 'diverging' ? 'should rise to the middle, then fall' : 'similar lightness is best'}
              tone={info.kind === 'sequential' ? (monotonic ? 'good' : 'bad') : 'neutral'}
            />
          </StatGrid>
        </>
      }
    >
      <Figure caption={`${info.label} for 60 districts${vision !== 'normal' ? `, as seen with ${VISION.find((x) => x.value === vision).label.toLowerCase()}` : ''}.`}>
        <ValleyMap color={color} deps={[data, scheme, k, vision, zeroMid]}>
          <g pointerEvents="none">
            <path d={outline} fill="none" stroke="#1c1917" strokeOpacity={0.35} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
            <Places />
          </g>
        </ValleyMap>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
          {labels.map((l, j) => (
            <div key={l} className="flex items-center gap-1.5 text-xs text-stone-700">
              <span className="inline-block w-5 h-3.5 rounded-sm border border-black/10" style={{ background: rgbToHex(shown[j]) }} />
              {l}
              {info.unit === 'm' ? ' m' : info.unit === 'points' ? ' pts' : ''}
              <span className="text-stone-400">({counts[j]})</span>
            </div>
          ))}
        </div>
      </Figure>
      <Callout tone={rating === 'good' ? 'tip' : rating === 'marginal' ? 'warn' : 'bad'} title={`${rating === 'good' ? 'Good fit' : rating === 'marginal' ? 'Workable, with a catch' : 'Poor fit'}: a ${SCHEME_LIST.find((s) => s.value === scheme).kind} scheme for ${info.kind} data`}>
        {text}
        {scheme === 'conventional' && info.kind === 'qualitative' && ' Conventional colours (green for forest, yellow for crops, grey for rock) also let readers guess the categories before they look at the legend.'}
      </Callout>
      <div className="grid gap-4 sm:grid-cols-2 items-start">
        <div>
          <div className="text-xs font-semibold text-stone-600 mb-1">Lightness of each class colour</div>
          <Profile colors={colors} vision={vision} />
        </div>
        <div className="space-y-2">
          {vision !== 'normal' && vision !== 'grey' && (
            <Callout tone="info" title="Colour vision deficiency">
              About 1 man in 12 and 1 woman in 200 of northern European ancestry has a red-green deficiency (deuteranomaly is the most common form); blue-yellow tritanopia is rare. This simulation shows the most severe form of each, after Machado and colleagues (2009).
            </Callout>
          )}
          {vision === 'grey' && (
            <Callout tone="info" title="Printed in black and white">
              Only lightness survives. A scheme whose lightness changes steadily still works; hues of equal lightness become the same grey.
            </Callout>
          )}
          {scheme === 'rainbow' && (
            <Callout tone="warn" title="Why cartographers avoid the rainbow">
              Its green and yellow bands are much lighter than its blue and red ends, so the eye sees false boundaries and a bright middle. Under deuteranopia its green, yellow-green and orange classes become hard to separate. Perceptually ordered schemes such as viridis were designed to fix this.
            </Callout>
          )}
          {data === 'forestDiff' && !zeroMid && schemeKind(scheme) === 'diverging' && (
            <Callout tone="warn" title="The neutral colour is in the wrong place">
              With classes spread evenly from the lowest to the highest value, the middle of the scheme falls at {fmt((Math.min(...vals) + Math.max(...vals)) / 2, 0)} points instead of zero.{' '}
              {wrongSide > 0
                ? `${wrongSide} district${wrongSide > 1 ? 's are' : ' is'} now shown in the colours meant for the other side of the valley average.`
                : 'The pale colour no longer means "about average", so readers misjudge which districts are above or below it.'}
            </Callout>
          )}
        </div>
      </div>
    </Lab>
  );
}
