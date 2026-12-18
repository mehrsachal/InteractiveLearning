import { useMemo, useState } from 'react';
import { Lab, Figure, Panel, Slider, Segmented, Stat, StatGrid, Callout } from '../../course/kit/ui';
import { clamp } from '../../course/kit/interact';
import DragSvg from '../../course/kit/DragSvg';
import { getValley, N, CELL } from '../../course/studyArea';
import { baseColor } from '../../course/valley/colors';
import { rasterUrl } from '../../course/valley/rasterUrl';
import { fmt } from '../../course/kit/geom';

const SHEET_CM = 10; // the frame stands for a 10 cm square of paper
const SCALES = [10000, 15000, 20000, 25000, 40000, 50000, 75000, 100000, 120000];
const BAR_STEPS = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];

export default function MapScale() {
  const v = getValley();
  const [k, setK] = useState(5); // index into SCALES, 1:50 000
  const [print, setPrint] = useState(1);
  const [centre, setCentre] = useState([v.town.c, v.town.r + 14]);
  const [ruler, setRuler] = useState(() => [
    [v.villages[0].c, v.villages[0].r],
    [v.villages[2].c, v.villages[2].r],
  ]);

  const scale = SCALES[k];
  const groundM = (SHEET_CM / 100) * scale; // metres across the sheet
  const ext = groundM / CELL; // in cells
  const x0 = clamp(centre[0] - ext / 2, ext >= N ? (N - ext) / 2 : 0, ext >= N ? (N - ext) / 2 : N - ext);
  const y0 = clamp(centre[1] - ext / 2, ext >= N ? (N - ext) / 2 : 0, ext >= N ? (N - ext) / 2 : N - ext);
  const mm = ext / (SHEET_CM * 10); // cells per paper millimetre

  const url = useMemo(() => rasterUrl(N, N, (i) => baseColor(v, 'relief', i)), [v]);

  const onDrag = (id, [x, y]) =>
    setRuler((r) => {
      const next = r.slice();
      next[Number(id)] = [clamp(x, 0, N), clamp(y, 0, N)];
      return next;
    });

  const groundDist = Math.hypot(ruler[1][0] - ruler[0][0], ruler[1][1] - ruler[0][1]) * CELL;
  const mapMm = (groundDist / scale) * 1000;
  const bar = BAR_STEPS.reduce((best, s) => (Math.abs(s - groundM / 4) < Math.abs(best - groundM / 4) ? s : best), BAR_STEPS[0]);
  const realScale = scale / print;
  const minFeature = 0.0005 * scale; // 0.5 mm line

  return (
    <Lab
      aside={
        <>
          <Panel title="Scale">
            <Slider label="Representative fraction" value={k} min={0} max={SCALES.length - 1} onChange={setK} format={(i) => `1 : ${fmt(SCALES[i], 0)}`} />
            <div className="flex justify-between text-[11px] text-stone-500 -mt-1">
              <span>larger scale, more detail</span>
              <span>smaller scale</span>
            </div>
            <StatGrid>
              <Stat label="1 cm on the map" value={groundM / SHEET_CM >= 1000 ? `${fmt(groundM / SHEET_CM / 1000, 2)} km` : `${fmt(groundM / SHEET_CM, 0)} m`} hint="on the ground" />
              <Stat label="Sheet covers" value={`${fmt(groundM / 1000, 1)} km`} hint="on each side" />
              <Stat label="Thinnest drawable" value={`${fmt(minFeature, 0)} m`} hint="a 0.5 mm line" tone={minFeature > 25 ? 'warn' : 'neutral'} />
              <Stat label="One data cell" value={`${fmt((CELL / scale) * 1000, 1)} mm`} hint="100 m on the map" tone={(CELL / scale) * 1000 > 4 ? 'warn' : 'neutral'} />
            </StatGrid>
          </Panel>
          <Panel title="Ruler">
            <StatGrid>
              <Stat label="On the map" value={`${fmt(mapMm, 1)} mm`} tone="accent" />
              <Stat label="On the ground" value={groundDist >= 1000 ? `${fmt(groundDist / 1000, 2)} km` : `${fmt(groundDist, 0)} m`} tone="accent" />
            </StatGrid>
            <p className="text-xs text-stone-500">
              {fmt(mapMm / 10, 2)} cm x {fmt(scale, 0)} = {fmt((mapMm / 10) * scale, 0)} cm = {fmt(groundDist, 0)} m. Drag the two orange handles.
            </p>
          </Panel>
          <Panel title="Printed at">
            <Segmented
              size="md"
              value={print}
              onChange={setPrint}
              options={[
                { value: 0.5, label: '50 %' },
                { value: 1, label: '100 %' },
                { value: 1.5, label: '150 %' },
              ]}
            />
            {print !== 1 ? (
              <Callout tone="bad">
                The margin still says 1 : {fmt(scale, 0)}, but this copy is really 1 : {fmt(realScale, 0)}. The scale bar was resized with the map, so it is still right.
              </Callout>
            ) : (
              <p className="text-xs text-stone-500">Maps are often enlarged or shrunk when copied or shown on a screen.</p>
            )}
          </Panel>
        </>
      }
    >
      <div className="grid md:grid-cols-[minmax(0,1fr)_180px] gap-4 items-start">
        <Figure caption={`A ${SHEET_CM} cm by ${SHEET_CM} cm sheet. Symbols and labels keep the same size on paper at every scale.`}>
          <div className="overflow-hidden flex justify-center items-start" style={{ height: 'min(80vw, 470px)' }}>
            <div className="transition-all origin-top" style={{ width: `${(100 * print) / 1.5}%`, maxWidth: 460 * print, minWidth: 0 }}>
              <div className="bg-white border-2 border-stone-800 shadow-md">
                <DragSvg onDrag={onDrag} viewBox={`${x0} ${y0} ${ext} ${ext}`} className="w-full block" style={{ aspectRatio: '1 / 1' }}>
                  <rect x={x0} y={y0} width={ext} height={ext} fill="#e7e5e4" />
                  <image href={url} x={0} y={0} width={N} height={N} preserveAspectRatio="none" style={{ imageRendering: 'pixelated' }} />
                  <path d={pathOf(v.river)} fill="none" stroke="#1d4ed8" strokeWidth={0.5 * mm} />
                  <path d={pathOf(v.tributary)} fill="none" stroke="#1d4ed8" strokeWidth={0.35 * mm} />
                  <path d={pathOf(v.roadMain)} fill="none" stroke="#3f3f46" strokeWidth={0.8 * mm} />
                  <path d={pathOf(v.roadMain)} fill="none" stroke="#fde68a" strokeWidth={0.4 * mm} />
                  {v.villages.map((p) => (
                    <g key={p.id}>
                      <circle cx={p.c} cy={p.r} r={(p.type === 'Town' ? 1.4 : 1) * mm} fill="#fff" stroke="#111" strokeWidth={0.3 * mm} />
                      <text x={p.c + 1.8 * mm} y={p.r + 1 * mm} fontSize={(p.type === 'Town' ? 3.4 : 2.7) * mm} fontWeight={600} fill="#111" stroke="#fff" strokeWidth={0.5 * mm} paintOrder="stroke" style={{ fontFamily: 'Inter, sans-serif' }}>
                        {p.name}
                      </text>
                    </g>
                  ))}
                  <line x1={ruler[0][0]} y1={ruler[0][1]} x2={ruler[1][0]} y2={ruler[1][1]} stroke="#ea580c" strokeWidth={0.6 * mm} strokeDasharray={`${2 * mm} ${1 * mm}`} />
                  {ruler.map((p, i) => (
                    <circle key={i} cx={p[0]} cy={p[1]} r={2.2 * mm} fill="#ea580c" fillOpacity={0.85} stroke="#fff" strokeWidth={0.5 * mm} data-handle={i} style={{ cursor: 'grab' }} />
                  ))}
                  {/* Scale bar and ratio, in paper units */}
                  <g transform={`translate(${x0 + 5 * mm} ${y0 + ext - 9 * mm})`}>
                    <rect x={-2 * mm} y={-6 * mm} width={bar / CELL + 26 * mm} height={13 * mm} fill="#fff" fillOpacity={0.88} rx={1 * mm} />
                    {[0, 1, 2, 3].map((q) => (
                      <rect key={q} x={(q * bar) / CELL / 4} y={0} width={bar / CELL / 4} height={1.6 * mm} fill={q % 2 ? '#fff' : '#111'} stroke="#111" strokeWidth={0.25 * mm} />
                    ))}
                    <text x={0} y={-1.5 * mm} fontSize={2.4 * mm} style={{ fontFamily: 'Inter, sans-serif' }}>
                      0
                    </text>
                    <text x={bar / CELL} y={-1.5 * mm} fontSize={2.4 * mm} textAnchor="middle" style={{ fontFamily: 'Inter, sans-serif' }}>
                      {bar >= 1000 ? `${bar / 1000} km` : `${bar} m`}
                    </text>
                    <text x={bar / CELL + 4 * mm} y={1.6 * mm} fontSize={2.6 * mm} fontWeight={700} style={{ fontFamily: 'Inter, sans-serif' }}>
                      1 : {fmt(scale, 0)}
                    </text>
                    <text x={0} y={5.2 * mm} fontSize={2.1 * mm} fill="#444" style={{ fontFamily: 'Inter, sans-serif' }}>
                      1 cm to {groundM / SHEET_CM >= 1000 ? `${fmt(groundM / SHEET_CM / 1000, 2)} km` : `${fmt(groundM / SHEET_CM, 0)} m`}
                    </text>
                  </g>
                </DragSvg>
              </div>
            </div>
          </div>
        </Figure>
        <Figure caption="Where the sheet sits. Click to move it.">
          <svg
            viewBox={`0 0 ${N} ${N}`}
            className="w-full block cursor-crosshair rounded"
            onClick={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              setCentre([((e.clientX - b.left) / b.width) * N, ((e.clientY - b.top) / b.height) * N]);
            }}
          >
            <image href={url} x={0} y={0} width={N} height={N} preserveAspectRatio="none" />
            <rect x={Math.max(0, x0)} y={Math.max(0, y0)} width={Math.min(N, ext)} height={Math.min(N, ext)} fill="rgba(234,88,12,0.12)" stroke="#ea580c" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
        </Figure>
      </div>
    </Lab>
  );
}

const pathOf = (pts) => pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('');
