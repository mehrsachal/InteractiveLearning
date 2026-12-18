import { useMemo, useState } from "react";
import polygonClipping from "polygon-clipping";
import {
  Lab,
  Figure,
  Panel,
  Segmented,
  Slider,
  Stat,
  StatGrid,
  Toggle,
  Callout,
  CategoryLegend,
  MiniTable,
} from "../../course/kit/ui";
import { PARCELS } from "../../course/studyArea";
import { bufferLines } from "../../course/kit/buffer";
import {
  multiPolygonPath,
  multiPolygonArea,
  ringPath,
  perimeter,
  fmt,
} from "../../course/kit/geom";

const close = (r) => [...r, r[0]];
const FRAME = [
  [
    [0, 0],
    [600, 0],
    [600, 400],
    [0, 400],
    [0, 0],
  ],
];
const PARCEL_POLYS = PARCELS.map((p) => ({ ...p, geom: [[close(p.ring)]] }));

const OPS = [
  {
    value: "intersect",
    label: "Intersect",
    note: "Only where both layers have features. Output carries the fields of both.",
  },
  {
    value: "union",
    label: "Union",
    note: "Everything in either layer, split wherever boundaries cross. Missing fields are null.",
  },
  {
    value: "identity",
    label: "Identity",
    note: "All of the parcels, split by the second layer and given its fields where they overlap.",
  },
  {
    value: "clip",
    label: "Clip",
    note: "The parts of the parcels inside the second layer, keeping only the parcels’ own fields.",
  },
  {
    value: "erase",
    label: "Erase",
    note: "The parts of the parcels outside the second layer. Also called difference.",
  },
  {
    value: "symdiff",
    label: "Symmetrical difference",
    note: "Areas in one layer or the other, but not both.",
  },
];

const SURVEY = [
  {
    name: "Wheat",
    ring: [
      [1, 108],
      [152, 121],
      [149, 401],
      [-1, 399],
    ],
  },
  {
    name: "Maize",
    ring: [
      [292, 127],
      [459, 132],
      [456, 268],
      [284, 267],
    ],
  },
  {
    name: "Orchard",
    ring: [
      [454, 273],
      [601, 274],
      [598, 401],
      [452, 398],
    ],
  },
  {
    name: "Vegetables",
    ring: [
      [148, 262],
      [286, 266],
      [291, 398],
      [151, 402],
    ],
  },
];

const COLORS = {
  High: "#ef4444",
  Medium: "#f59e0b",
  Wheat: "#eab308",
  Maize: "#84cc16",
  Orchard: "#16a34a",
  Vegetables: "#0ea5e9",
};

function floodZones(shift) {
  const stream = [
    [-60, 330 + shift],
    [120, 300 + shift],
    [260, 250 + shift],
    [380, 235 + shift],
    [500, 180 + shift],
    [660, 150 + shift],
  ];
  const high = bufferLines([stream], 40, 8, "flat");
  const outer = bufferLines([stream], 95, 8, "flat");
  const medium = polygonClipping.difference(outer, high);
  return {
    stream,
    zones: [
      { name: "High", geom: high },
      { name: "Medium", geom: medium },
    ],
  };
}

const areaOf = (mp) => multiPolygonArea(mp);
const nonEmpty = (mp) => mp.length > 0 && areaOf(mp) > 1e-6;

function isSliver(mp) {
  const a = areaOf(mp);
  let p = 0;
  for (const poly of mp) for (const r of poly) p += perimeter(r.slice(0, -1));
  return a < 600 && (a < 25 || (4 * Math.PI * a) / (p * p) < 0.12);
}

export default function Overlay() {
  const [op, setOp] = useState("intersect");
  const [layerB, setLayerB] = useState("flood");
  const [shift, setShift] = useState(0);
  const [showInputs, setShowInputs] = useState(true);
  const [hover, setHover] = useState(null);

  const { stream, bFeatures, field } = useMemo(() => {
    if (layerB === "flood") {
      const f = floodZones(shift);
      return { stream: f.stream, bFeatures: f.zones, field: "zone" };
    }
    return {
      stream: null,
      bFeatures: SURVEY.map((s) => ({ name: s.name, geom: [[close(s.ring)]] })),
      field: "crop",
    };
  }, [layerB, shift]);

  const out = useMemo(() => {
    const bUnion = polygonClipping.union(...bFeatures.map((b) => b.geom));
    const rows = [];
    const add = (geom, parcel, b) => {
      if (!nonEmpty(geom)) return;
      rows.push({
        geom,
        parcel: parcel?.id ?? null,
        use: parcel?.use ?? null,
        b: b?.name ?? null,
      });
    };
    const withA = op === "intersect" || op === "union" || op === "identity";
    const aOnly =
      op === "union" || op === "identity" || op === "erase" || op === "symdiff";
    const bOnly = op === "union" || op === "symdiff";
    for (const p of PARCEL_POLYS) {
      if (withA)
        for (const b of bFeatures)
          add(polygonClipping.intersection(p.geom, b.geom), p, b);
      if (op === "clip")
        add(polygonClipping.intersection(p.geom, bUnion), p, null);
      if (aOnly) add(polygonClipping.difference(p.geom, bUnion), p, null);
    }
    if (bOnly)
      for (const b of bFeatures)
        add(polygonClipping.difference(b.geom, FRAME), null, b);
    return rows.map((r, i) => ({
      ...r,
      key: i + 1,
      fid: i + 1,
      area: areaOf(r.geom),
      sliver: isSliver(r.geom),
    }));
  }, [op, bFeatures]);

  const slivers = out.filter((r) => r.sliver).length;
  const showB =
    op === "intersect" ||
    op === "union" ||
    op === "identity" ||
    op === "symdiff";
  const summary = useMemo(() => {
    const m = new Map();
    for (const r of out) {
      if (!r.use || !r.b) continue;
      const k = `${r.b}|${r.use}`;
      m.set(k, (m.get(k) || 0) + r.area);
    }
    return [...m.entries()]
      .map(([k, a]) => ({
        key: k,
        b: k.split("|")[0],
        use: k.split("|")[1],
        area: a,
      }))
      .sort((x, y) => x.b.localeCompare(y.b) || y.area - x.area);
  }, [out]);

  const fillFor = (r) => (r.b ? COLORS[r.b] : "#d6d3d1");
  const opDef = OPS.find((o) => o.value === op);

  return (
    <Lab
      asideWidth="lg:w-96"
      aside={
        <>
          <Panel title="Layers">
            <div className="text-xs text-stone-600">
              Input: Sarwan town parcels. Overlay layer:
            </div>
            <Segmented
              options={[
                { value: "flood", label: "Flood zones" },
                { value: "survey", label: "Crop survey" },
              ]}
              value={layerB}
              onChange={setLayerB}
            />
            {layerB === "flood" ? (
              <Slider
                label="Move the flood layer north or south"
                value={shift}
                min={-150}
                max={120}
                step={5}
                onChange={setShift}
                unit=" m"
              />
            ) : (
              <div className="text-xs text-stone-500">
                The crop survey was digitised by a different team, straight from
                a satellite image. Its field edges follow the parcel boundaries
                closely, but never exactly.
              </div>
            )}
            <Toggle
              label="Show the input outlines"
              checked={showInputs}
              onChange={setShowInputs}
            />
          </Panel>
          <Panel title="Operation">
            <Segmented
              options={OPS.map((o) => ({ value: o.value, label: o.label }))}
              value={op}
              onChange={setOp}
              wrap
            />
            <div className="text-sm text-stone-700">{opDef.note}</div>
          </Panel>
          <Panel title="Output">
            <StatGrid>
              <Stat
                label="Output features"
                value={out.length}
                hint={`from ${PARCELS.length} parcels and ${bFeatures.length} ${layerB === "flood" ? "zones" : "fields"}`}
              />
              <Stat
                label="Slivers"
                value={slivers}
                hint="thin pieces under 600 m²"
                tone={slivers ? "bad" : "good"}
              />
            </StatGrid>
          </Panel>
        </>
      }
    >
      <Figure caption="Each output polygon is drawn in the colour of its overlay attribute; grey means the field is null. Hover over a row of the table to find its polygon.">
        <svg
          viewBox="-70 -60 740 520"
          className="w-full block rounded-xl bg-stone-50"
        >
          <rect
            x={0}
            y={0}
            width={600}
            height={400}
            fill="#fff"
            stroke="#e7e5e4"
          />
          {out.map((r) => (
            <path
              key={r.key}
              d={multiPolygonPath(r.geom)}
              fill={fillFor(r)}
              fillOpacity={hover === r.key ? 0.9 : 0.55}
              fillRule="evenodd"
              stroke={r.sliver ? "#7c3aed" : "#1c1917"}
              strokeWidth={r.sliver ? 2.2 : hover === r.key ? 2.4 : 0.9}
              onMouseEnter={() => setHover(r.key)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
          {showInputs && (
            <g fill="none" pointerEvents="none">
              {PARCELS.map((p) => (
                <path
                  key={p.id}
                  d={ringPath(p.ring)}
                  stroke="#57534e"
                  strokeWidth={0.8}
                  strokeDasharray="4 3"
                />
              ))}
              {bFeatures.map((b) => (
                <path
                  key={b.name}
                  d={multiPolygonPath(b.geom)}
                  stroke={COLORS[b.name]}
                  strokeWidth={1.6}
                  fillRule="evenodd"
                />
              ))}
            </g>
          )}
          {PARCELS.map((p) => {
            const c = p.ring.reduce(
              (s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4],
              [0, 0],
            );
            return (
              <text
                key={p.id}
                x={c[0]}
                y={c[1]}
                fontSize={13}
                textAnchor="middle"
                fill="#292524"
                opacity={0.75}
                pointerEvents="none"
                fontWeight={600}
              >
                {p.id}
              </text>
            );
          })}
          {stream && showB && (
            <path
              d={ringPath(stream, false)}
              fill="none"
              stroke="#1d4ed8"
              strokeWidth={3}
              pointerEvents="none"
            />
          )}
        </svg>
      </Figure>
      <CategoryLegend
        columns={3}
        items={[
          ...bFeatures.map((b) => ({
            color: COLORS[b.name],
            label: `${field} = ${b.name}`,
          })),
          { color: "#d6d3d1", label: `${field} is null` },
          { color: "#7c3aed", label: "Sliver (outline)" },
        ]}
      />
      {layerB === "survey" && slivers > 0 && op !== "erase" && (
        <Callout tone="bad" title={`${slivers} slivers`}>
          The survey’s field edges sit a metre or two off the parcel boundaries,
          so every overlay cuts thin strips along them. Each strip is a real row
          in the output, with a parcel and a crop that do not belong together.
          Typical fixes are to snap the layers to each other before overlaying,
          or to merge pieces below a minimum area into their neighbours
          afterwards (eliminate).
        </Callout>
      )}
      <MiniTable
        maxHeight={240}
        rows={out}
        highlight={(r) => r.key === hover}
        columns={[
          { key: "fid", label: "FID", mono: true },
          {
            key: "parcel",
            label: "parcel_id",
            render: (r) =>
              r.parcel ?? <span className="text-stone-400">null</span>,
          },
          {
            key: "use",
            label: "use",
            render: (r) =>
              r.use ?? <span className="text-stone-400">null</span>,
          },
          ...(op !== "clip" && op !== "erase"
            ? [
                {
                  key: "b",
                  label: field,
                  render: (r) =>
                    r.b ?? <span className="text-stone-400">null</span>,
                },
              ]
            : []),
          {
            key: "area",
            label: "area m²",
            align: "right",
            render: (r) => (
              <span className={r.sliver ? "text-violet-700 font-semibold" : ""}>
                {fmt(r.area, 0)}
              </span>
            ),
          },
        ]}
      />
      {summary.length > 0 && (
        <div>
          <div className="text-sm font-semibold text-stone-700 mb-1">
            Area by {field} and use, from this output
          </div>
          <MiniTable
            rows={summary}
            columns={[
              { key: "b", label: field },
              { key: "use", label: "use" },
              {
                key: "area",
                label: "area m²",
                align: "right",
                render: (r) => fmt(r.area, 0),
              },
            ]}
          />
        </div>
      )}
    </Lab>
  );
}
