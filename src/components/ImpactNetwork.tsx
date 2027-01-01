import { useEffect, useId, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  type Transition,
} from "motion/react";
import type { Step } from "../data/steps";
import { useDimensions } from "../hooks/use-dimensions";
import { computeLayout, type Cut, type Focus, type Hub, type ImpactPeople, type Vote } from "../lib/layout";
import {
  bgCol,
  dotPt,
  focusMinFontRatio,
  font,
  labelCol,
  hubLabelPt,
  labelPt,
  labelTop,
  lossColours,
  panelPt,
  ringPt,
  sharedMin,
  statusPt,
  textCol,
  threadFullAt,
  threadMaxPt,
  threadMinPt,
} from "../lib/theme";

type ImpactNetworkProps = {
  width: number;
  height: number;
  cuts: Cut[];
  votes: Vote[];
  people: ImpactPeople[];
  step: Step;
  highlight?: string;
};

type Hovered = { type: "impact" | "loss"; name: string } | null;

type HubShapeProps = {
  hub: Hub;
  r: number;
  initialR: number;
  strokeWidth: number;
  stiffness: number;
  damping: number;
  instant: boolean;
};

const HubShape = ({ hub, r, initialR, strokeWidth, stiffness, damping, instant }: HubShapeProps) => {
  const radius = useSpring(initialR, { stiffness, damping });
  const [currentR, setCurrentR] = useState(initialR);
  useMotionValueEvent(radius, "change", setCurrentR);

  useEffect(() => {
    if (instant) {
      radius.jump(r);
    } else {
      radius.set(r);
    }
  }, [r, instant, radius]);

  const losses = hub.losses.length > 0 ? hub.losses : [""];
  return (
    <>
      <circle r={currentR} fill={bgCol} />
      {losses.map((loss, i) => (
        <circle
          key={loss}
          r={currentR}
          fill="none"
          stroke={lossColours[loss] ?? labelCol}
          strokeWidth={strokeWidth}
          pathLength={1}
          strokeDasharray={
            losses.length > 1 ? `${1 / losses.length} ${1 - 1 / losses.length}` : undefined
          }
          strokeDashoffset={-i / losses.length}
          transform="rotate(-90)"
        />
      ))}
    </>
  );
};

const labelLines = (hub: Hub) => [...hub.lines, hub.people.toLocaleString()];

const HubLabel = ({ hub, fontSize }: { hub: Hub; fontSize: number }) => {
  const lines = labelLines(hub);
  return (
    <text textAnchor="middle" dominantBaseline="middle" fill={textCol} fontSize={fontSize}>
      {lines.map((line, i) => (
        <tspan
          key={i}
          x={0}
          y={`${(i - (lines.length - 1) / 2) * 1.05}em`}
          fontWeight={i === lines.length - 1 ? 700 : 400}
        >
          {line}
        </tspan>
      ))}
    </text>
  );
};

const labelRadius = (hub: Hub, fontSize: number) => {
  const lines = labelLines(hub);
  const halfWidth = (d3.max(lines, (l) => l.length) ?? 0) * 0.55 * fontSize * 0.5;
  const halfHeight = lines.length * 1.05 * fontSize * 0.5;
  return Math.hypot(halfWidth, halfHeight) + fontSize * 0.3;
};

export const ImpactNetwork = ({ width, height, cuts, votes, people, step, highlight }: ImpactNetworkProps) => {
  const [hovered, setHovered] = useState<Hovered>(null);
  const [pick, setPick] = useState<{ step: Step; focus: Focus }>({ step, focus: null });
  const selected = pick.step === step ? pick.focus : null;
  const setSelected = (focus: Focus) => setPick({ step, focus });
  const reduceMotion = useReducedMotion();
  const idPrefix = useId();
  const explore = !!step.explore;
  const reveal = step.reveal;
  const groupStep = step.focus?.type === "loss";
  const pickable = explore || groupStep;
  const focus = explore ? selected : groupStep && selected?.type === "cut" ? selected : step.focus;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPick((p) => ({ ...p, focus: null }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const layout = useMemo(
    () => computeLayout(cuts, votes, people, focus),
    [cuts, votes, people, focus],
  );

  const labelThreshold = useMemo(() => {
    const counts = layout.hubs.map((h) => h.people).sort((a, b) => b - a);
    return counts[labelTop - 1] ?? 0;
  }, [layout]);

  if (width === 0 || height === 0) {
    return null;
  }

  const size = Math.min(width, height);
  const k = size / (2 * layout.lim);
  const pt = size / panelPt;
  const fontSize = labelPt * pt;
  const hubFont = hubLabelPt * pt;
  const fitFont = (h: Hub) => Math.min(hubFont, (hubFont * h.r * k) / labelRadius(h, hubFont));
  const maxLink = d3.max(layout.threads, (t) => t.agree) ?? 1;
  const threadWidth = (n: number) =>
    Math.max(threadMinPt, (threadMaxPt * n) / Math.max(maxLink, threadFullAt));
  const spring: Transition = reduceMotion
    ? { duration: 0 }
    : { type: "spring", stiffness: 100, damping: 18 };

  const bandArc = d3
    .arc<{ startAngle: number; endAngle: number }>()
    .innerRadius(layout.bandInner * k)
    .outerRadius(layout.bandOuter * k);

  const arcPoint = (g: number, r: number) => [r * Math.sin(g), -r * Math.cos(g)];

  const bandTextPath = (start0: number, end0: number, flip: boolean, text: string) => {
    const r = layout.bandTextR * k;
    const pad = Math.max(0, (text.length * 0.55 * fontSize) / r - (end0 - start0)) / 2;
    const start = start0 - pad;
    const end = end0 + pad;
    const [sx, sy] = arcPoint(flip ? end : start, r);
    const [ex, ey] = arcPoint(flip ? start : end, r);
    const large = end - start > Math.PI ? 1 : 0;
    return `M${sx},${sy} A${r},${r} 0 ${large} ${flip ? 0 : 1} ${ex},${ey}`;
  };

  const selectedLoss = focus?.type === "loss" ? focus.name : null;
  const selectedCut = focus?.type === "cut" ? focus.name : null;
  const sharedOnly = focus?.type === "shared";
  const selectedCutLoss = selectedCut ? layout.outer.find((c) => c.cut === selectedCut)?.loss : null;
  const hoverLoss = explore && !selected && hovered?.type === "loss" ? hovered.name : null;
  const activeLoss = selectedLoss ?? hoverLoss;

  const spotlight = focus?.type === "saved" || focus?.type === "kept" || focus?.type === "reduced";
  const marked = focus?.type === "reduced";
  const isSaved = (c: { saved: boolean; kept: boolean; reduced: string }) =>
    focus?.type === "reduced" ? !!c.reduced : focus?.type === "kept" ? c.kept : c.saved || (!!step.explore && c.kept);
  const outcome = (c: { saved: boolean; kept: boolean; reduced: string; status: string }) =>
    c.reduced === "yes" ? "reduced budget" : c.reduced ? c.status : c.saved || c.kept ? "saved" : c.status;
  const savedCuts = new Set(layout.outer.filter(isSaved).map((c) => c.cut));
  const ticked = spotlight || !!step.explore;
  const sharedImpacts = new Set(
    layout.hubs.filter((h) => h.losses.length >= sharedMin).map((h) => h.impact),
  );

  const inFocus = (h: Hub) => {
    if (sharedOnly) return sharedImpacts.has(h.impact);
    if (selectedCut) return h.cuts.includes(selectedCut);
    return !activeLoss || h.losses.includes(activeLoss);
  };

  const pointedImpact =
    reveal && hovered?.type === "impact" && layout.hubs.some((h) => h.impact === hovered.name && inFocus(h))
      ? hovered.name
      : null;
  const hoverImpact = sharedOnly ? (highlight ?? pointedImpact) : pointedImpact;

  const cutFaded = (c: { cut: string; loss: string }) => {
    if (!focus) return false;
    if (sharedOnly) return false;
    if (spotlight) return !savedCuts.has(c.cut);
    return selectedCut ? c.cut !== selectedCut : c.loss !== selectedLoss;
  };

  const cutHidden = (c: { loss: string }) => !!step.showGroups && !step.showGroups.includes(c.loss);

  const toggle = (f: NonNullable<Focus>) => {
    if (!pickable || (!explore && f.type !== "cut")) return;
    setSelected(selected?.type === f.type && selected.name === f.name ? null : f);
  };
  const fadedHub = groupStep || sharedOnly ? 0 : focus ? 0.05 : 0.1;
  const fadedThread = groupStep || sharedOnly ? 0 : focus ? 0.04 : 0.08;

  const isActive = (t: { cut: string; impact: string; loss: string }) =>
    (!sharedOnly || sharedImpacts.has(t.impact)) &&
    (!activeLoss || t.loss === activeLoss) &&
    (!selectedCut || t.cut === selectedCut) &&
    (!hoverImpact || t.impact === hoverImpact);

  const hubShown = (h: Hub) => inFocus(h) && (!hoverImpact || h.impact === hoverImpact);

  const labelShown = (h: Hub) =>
    sharedOnly ? inFocus(h) : focus ? inFocus(h) && fitFont(h) >= hubFont * focusMinFontRatio : h.people >= labelThreshold;

  const popped = hoverImpact && !sharedOnly
    ? layout.hubs.find((h) => h.impact === hoverImpact && !labelShown(h))
    : undefined;

  return (
    <svg
      width={width}
      height={height}
      style={{ overflow: "visible", fontFamily: font }}
      onClick={(e) => {
        if (e.target === e.currentTarget) setSelected(null);
      }}
    >
      <defs>
        <filter id={`${idPrefix}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx={0} dy={fontSize * 0.15} stdDeviation={fontSize * 0.3} floodColor={textCol} floodOpacity={0.25} />
        </filter>
      </defs>
      {explore && selected && (
        <text x={0} y={fontSize} fontSize={fontSize} fill={labelCol} style={{ pointerEvents: "none" }}>
          Showing: {selected.name}. Click it again, or press Esc, to show all.
        </text>
      )}
      <g transform={`translate(${width / 2}, ${height / 2})`}>
        <g fill="none" strokeLinecap="round">
          {layout.threads.map((t) => (
            <motion.path
              key={`${t.cut}|${t.impact}`}
              initial={false}
              animate={{
                d: `M${t.x1 * k},${t.y1 * k} Q${t.cx * k},${t.cy * k} ${t.x3 * k},${t.y3 * k}`,
                strokeWidth: threadWidth(t.agree) * pt,
              }}
              transition={step.dimmed ? { duration: 0 } : spring}
              stroke={lossColours[t.loss]}
              strokeOpacity={!reveal || step.hideLinks ? 0 : step.dimmed ? (isActive(t) ? 0.12 : 0) : isActive(t) ? (hoverImpact || hoverLoss || focus ? 0.85 : 0.6) : fadedThread}
              style={{ transition: `stroke-opacity ${step.dimmed ? 0 : step.corners || step.tour || groupStep ? 800 : 150}ms` }}
            />
          ))}
        </g>

        {layout.bands.map((b) => (
          <g
            key={b.loss}
            role={explore ? "button" : undefined}
            tabIndex={explore ? 0 : undefined}
            aria-pressed={explore ? selectedLoss === b.loss : undefined}
            aria-label={explore ? `${b.loss}: show only the impacts linked to this group of cuts` : undefined}
            opacity={focus && !sharedOnly && (selectedLoss ?? selectedCutLoss) !== b.loss ? 0.3 : 1}
            style={{ cursor: explore ? "pointer" : "default", transition: "opacity 150ms", outline: "none" }}
            onMouseEnter={() => setHovered({ type: "loss", name: b.loss })}
            onMouseLeave={() => setHovered(null)}
            onClick={() => toggle({ type: "loss", name: b.loss })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggle({ type: "loss", name: b.loss });
              }
            }}
          >
            <path
              d={bandArc({ startAngle: b.start, endAngle: b.end }) ?? ""}
              fill={lossColours[b.loss]}
              fillOpacity={0.25}
            />
            <path
              id={`${idPrefix}-${b.loss}`}
              d={bandTextPath(b.start, b.end, b.flip, b.loss)}
              fill="none"
            />
            <text fill={textCol} fontSize={fontSize} dominantBaseline="middle">
              <textPath href={`#${idPrefix}-${b.loss}`} startOffset="50%" textAnchor="middle">
                {b.loss}
              </textPath>
            </text>
          </g>
        ))}

        {reveal && (groupStep || (sharedOnly && step.dimmed)) && layout.hubs.filter(hubShown).map((h) => (
          <circle key={h.impact} cx={h.x * k} cy={h.y * k} r={h.r * k + ringPt * pt} fill={bgCol} />
        ))}

        {layout.hubs.map((h) => (
          <g
            key={h.impact}
            opacity={!reveal ? 0 : step.dimmed ? (inFocus(h) ? 0.15 : 0) : hubShown(h) ? 1 : fadedHub}
            style={{
              transition: `opacity ${step.dimmed ? 0 : step.corners || step.tour || groupStep ? 800 : 150}ms`,
              cursor: sharedOnly || (step.hideLinks && labelShown(h)) ? "default" : "pointer",
              pointerEvents: !reveal || step.dimmed || (focus && !inFocus(h)) || (step.hideLinks && labelShown(h)) ? "none" : "auto",
            }}
            onMouseEnter={() => setHovered({ type: "impact", name: h.impact })}
            onMouseLeave={() => setHovered(null)}
          >
            <motion.g initial={false} animate={{ x: h.x * k, y: h.y * k }} transition={step.dimmed ? { duration: 0 } : spring}>
              <HubShape
                hub={h}
                r={h.r * k}
                initialR={h.r * k}
                strokeWidth={ringPt * pt}
                stiffness={100}
                damping={18}
                instant={!!reduceMotion || !!step.dimmed}
              />
            </motion.g>
          </g>
        ))}

        {layout.outer.map((c) => (
          <g
            key={c.cut}
            role={pickable ? "button" : undefined}
            aria-pressed={pickable ? selectedCut === c.cut : undefined}
            aria-label={pickable ? `${c.cut}: show only the impacts linked to this cut` : undefined}
            opacity={cutHidden(c) ? 0 : cutFaded(c) ? 0.25 : 1}
            style={{
              cursor: pickable ? "pointer" : "default",
              transition: "opacity 500ms",
              outline: "none",
              pointerEvents: cutHidden(c) || (cutFaded(c) && !(groupStep && c.loss === step.focus?.name)) ? "none" : "auto",
            }}
            tabIndex={pickable && !cutHidden(c) && (!cutFaded(c) || (groupStep && c.loss === step.focus?.name)) ? 0 : undefined}
            onClick={() => toggle({ type: "cut", name: c.cut })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggle({ type: "cut", name: c.cut });
              }
            }}
          >
            <g transform={`translate(${c.x * k}, ${c.y * k})`}>
              <circle
                r={(ticked && isSaved(c) ? dotPt * 1.7 : dotPt) * pt}
                fill={lossColours[c.loss]}
              />
              {ticked && !marked && isSaved(c) && (
                <path
                  d="M-4.5,0 L-1.5,3.2 L4.8,-3.4"
                  transform={`scale(${pt})`}
                  fill="none"
                  stroke={bgCol}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
            <text
              transform={`translate(${c.lx * k}, ${c.ly * k}) rotate(${-c.textAngle})`}
              textAnchor={c.anchor}
              fill={lossColours[c.loss]}
              fontSize={fontSize}
            >
              <tspan x={0} dy="-0.15em" fontWeight={700}>
                {c.cut}
              </tspan>
              <tspan x={0} dy="1.2em" fontSize={statusPt * pt}>
                ({marked || step.outcomes ? outcome(c) : ticked && (c.saved || (c.kept && (focus?.type === "kept" || !!step.explore))) ? "saved" : c.status})
              </tspan>
            </text>
          </g>
        ))}

        {reveal && !step.dimmed && step.corners && !step.hideLines && (
          <foreignObject
            x={layout.bandInner * k * 0.08}
            y={layout.bandInner * k * 0.29}
            width={layout.bandInner * k * 0.42}
            height={layout.bandInner * k * 0.45}
            style={{ pointerEvents: "none" }}
          >
            <div style={{ fontSize: fontSize * 0.95, lineHeight: 1.4, color: textCol, fontFamily: font, textAlign: "left" }}>
              {step.corners[0]}
            </div>
          </foreignObject>
        )}

        {reveal && !step.dimmed && step.corners && !selected && !step.hideClick && (() => {
          const first = layout.outer
            .filter((c) => c.loss === step.focus?.name)
            .sort((p, q) => Math.atan2(p.x, -p.y) - Math.atan2(q.x, -q.y))[0];
          if (!first) return null;
          const inner = layout.bandInner * k;
          const w = inner * 0.45;
          return (
            <foreignObject
              x={first.x * k - 30 - w}
              y={first.y * k + inner * 0.14}
              width={w}
              height={inner * 0.3}
              style={{ pointerEvents: "none" }}
            >
              <div style={{ fontSize: fontSize * 0.95, lineHeight: 1.4, color: textCol, fontFamily: font, textAlign: "right" }}>
                {step.corners[1]}
              </div>
            </foreignObject>
          );
        })()}

        {reveal && !step.dimmed && step.hint && !step.hideLines && (() => {
          const shown = layout.hubs.filter(inFocus);
          const smallest = d3.min(shown, (h) => h.r) ?? 0;
          const lowest = shown
            .filter((h) => h.r <= smallest * 1.05)
            .sort((p, q) => q.y + q.r - (p.y + p.r))[0];
          if (!lowest) return null;
          const w = layout.bandInner * k * 0.8;
          return (
            <foreignObject
              x={lowest.x * k - w / 2}
              y={(lowest.y + lowest.r) * k + fontSize * 0.6}
              width={w}
              height={fontSize * 3}
              style={{ pointerEvents: "none" }}
            >
              <div style={{ fontSize: fontSize * 0.95, lineHeight: 1.4, color: textCol, fontFamily: font, textAlign: "center" }}>
                {step.hint}
              </div>
            </foreignObject>
          );
        })()}

        {reveal && !step.dimmed && step.tour && (() => {
          const R = layout.bandInner * k;
          const part = step.tourPart ?? 0;
          const find = (target?: string) => {
            if (!target) return undefined;
            if (target === "@biggest") return [...layout.hubs].sort((a, b) => b.r - a.r)[0];
            if (target === "@smallest") {
              const minR = d3.min(layout.hubs, (h) => h.r) ?? 0;
              return layout.hubs.filter((h) => h.r <= minR * 1.35).sort((a, b) => a.y - b.y)[0];
            }
            return layout.hubs.find((h) => h.impact === target);
          };
          const notes = step.tour.map((n, i) => ({ n, i, t: find(n.target) })).filter(({ i }) => i + 1 <= part && part <= step.tour!.length);
          return (
            <g style={{ pointerEvents: "none" }}>
              {notes.map(({ n, i, t }) => {
                const w = n.place === "above" ? R * 0.34 : n.place === "tr" ? R * 0.4 : n.place === "beside" ? R * 0.36 : R * 0.34;
                const h = R * 0.4;
                let x = -R * 0.72;
                let y = -R * 0.58;
                let align: "left" | "right" | "center" = "left";
                if (t && n.place === "beside") {
                  x = t.x * k - t.r * k - 8 - w;
                  y = t.y * k - R * 0.17;
                  align = "right";
                } else if (t && n.place === "above") {
                  x = t.x * k - w * 0.7;
                  y = (t.y - t.r) * k - R * 0.24;
                  align = "center";
                } else if (n.place === "tr") {
                  x = R * 0.14;
                  y = -R * 0.84;
                }
                const current = i + 1 === part;
                let line = null;
                if (t && n.place === "tr") {
                  const sx = x + w / 2;
                  const sy = y + R * 0.13;
                  const dx = t.x * k - sx;
                  const dy = t.y * k - sy;
                  const len = Math.hypot(dx, dy) || 1;
                  const stop = t.r * k + 4;
                  line = <line x1={sx} y1={sy} x2={t.x * k - (dx / len) * stop} y2={t.y * k - (dy / len) * stop} stroke={textCol} strokeWidth={1} />;
                }
                let arcLines = null;
                if (t && n.place === "beside") {
                  const sx = x + w + 2;
                  const sy = y + R * 0.09;
                  const cx0 = t.x * k;
                  const cy0 = t.y * k;
                  const rr = t.r * k;
                  const facing = Math.atan2(sx - cx0, -(sy - cy0));
                  const nLoss = t.losses.length;
                  arcLines = t.losses.map((loss, j) => {
                    let best = 0;
                    let bestDist = Infinity;
                    for (let step = 0; step <= 20; step++) {
                      const theta = ((j + step / 20) / nLoss) * 2 * Math.PI;
                      const diff = Math.abs(Math.atan2(Math.sin(theta - facing), Math.cos(theta - facing)));
                      if (diff < bestDist) {
                        bestDist = diff;
                        best = theta;
                      }
                    }
                    const ex = cx0 + Math.sin(best) * (rr + ringPt * pt + 2);
                    const ey = cy0 - Math.cos(best) * (rr + ringPt * pt + 2);
                    const curved = loss === "Public spaces & wildlife" || loss === "Community hubs";
                    const len = Math.hypot(ex - sx, ey - sy) || 1;
                    const px = -(ey - sy) / len;
                    const py = (ex - sx) / len;
                    const mx = (sx + ex) / 2;
                    const my = (sy + ey) / 2;
                    const sign = (mx + px - cx0) ** 2 + (my + py - cy0) ** 2 > (mx - px - cx0) ** 2 + (my - py - cy0) ** 2 ? 1 : -1;
                    const d = curved
                      ? `M${sx},${sy} Q${mx + px * sign * len * 0.3},${my + py * sign * len * 0.3} ${ex},${ey}`
                      : `M${sx},${sy} L${ex},${ey}`;
                    return <path key={loss} d={d} fill="none" stroke={lossColours[loss] ?? textCol} strokeWidth={1.5} />;
                  });
                }
                return (
                  <g key={n.text}>
                    {arcLines}
                    {current && t && n.place !== "beside" && (
                      <circle cx={t.x * k} cy={t.y * k} r={t.r * k + ringPt * pt + 3} fill="none" stroke={textCol} strokeWidth={2} />
                    )}
                    {line}
                    <foreignObject x={x} y={y} width={w} height={h}>
                      <div style={{ fontSize: fontSize * 0.95, lineHeight: 1.4, color: textCol, fontFamily: font, textAlign: align }}>
                        {n.text}
                      </div>
                    </foreignObject>
                  </g>
                );
              })}
            </g>
          );
        })()}

        {layout.hubs.map((h) => (
          <motion.g
            key={h.impact}
            initial={false}
            animate={{ x: h.x * k, y: h.y * k }}
            transition={step.dimmed ? { duration: 0 } : spring}
            opacity={reveal && !step.dimmed && labelShown(h) && hubShown(h) ? 1 : 0}
            style={{ pointerEvents: "none", transition: "opacity 150ms" }}
          >
            <HubLabel hub={h} fontSize={fitFont(h)} />
          </motion.g>
        ))}

        {popped && (
          <g
            key={popped.impact}
            transform={`translate(${popped.x * k}, ${popped.y * k})`}
            style={{ pointerEvents: "none" }}
          >
            <g filter={`url(#${idPrefix}-shadow)`}>
              <HubShape
                hub={popped}
                r={Math.max(popped.r * k, labelRadius(popped, hubFont))}
                initialR={popped.r * k}
                strokeWidth={ringPt * pt}
                stiffness={400}
                damping={25}
                instant={!!reduceMotion}
              />
            </g>
            <HubLabel hub={popped} fontSize={hubFont} />
          </g>
        )}
      </g>
    </svg>
  );
};

export const ResponsiveImpactNetwork = (
  props: Omit<ImpactNetworkProps, "width" | "height">,
) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartSize = useDimensions(chartRef);

  console.log(chartSize);
  
  return (
    <div ref={chartRef} style={{ width: "100%", height: "100%" }}>
      <ImpactNetwork width={chartSize.width} height={chartSize.height} {...props} />
    </div>
  );
};
