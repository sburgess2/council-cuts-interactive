import { useEffect, useId, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  type Transition,
} from "motion/react";
import { useDimensions } from "../hooks/use-dimensions";
import { computeLayout, type Cut, type Hub, type ImpactPeople, type Vote } from "../lib/layout";
import {
  bgCol,
  dotPt,
  font,
  labelCol,
  hubLabelPt,
  labelPt,
  labelTop,
  lossColours,
  panelPt,
  ringPt,
  statusPt,
  textCol,
  threadMaxPt,
  threadMinPt,
  threadPt,
} from "../lib/theme";

type ImpactNetworkProps = {
  width: number;
  height: number;
  cuts: Cut[];
  votes: Vote[];
  people: ImpactPeople[];
};

type Hovered = { type: "cut" | "impact" | "loss"; name: string } | null;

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

export const ImpactNetwork = ({ width, height, cuts, votes, people }: ImpactNetworkProps) => {
  const [hovered, setHovered] = useState<Hovered>(null);
  const reduceMotion = useReducedMotion();
  const idPrefix = useId();

  const layout = useMemo(() => computeLayout(cuts, votes, people), [cuts, votes, people]);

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
  const threadScale = Math.min(1, threadMaxPt / (threadPt * Math.sqrt(maxLink)));
  const threadWidth = (n: number) => Math.max(threadMinPt, threadPt * Math.sqrt(n) * threadScale);
  const spring: Transition = reduceMotion
    ? { duration: 0 }
    : { type: "spring", stiffness: 100, damping: 18 };

  const bandArc = d3
    .arc<{ startAngle: number; endAngle: number }>()
    .innerRadius(layout.bandInner * k)
    .outerRadius(layout.bandOuter * k);

  const arcPoint = (g: number, r: number) => [r * Math.sin(g), -r * Math.cos(g)];

  const bandTextPath = (start: number, end: number, flip: boolean) => {
    const r = layout.bandTextR * k;
    const [sx, sy] = arcPoint(flip ? end : start, r);
    const [ex, ey] = arcPoint(flip ? start : end, r);
    const large = end - start > Math.PI ? 1 : 0;
    return `M${sx},${sy} A${r},${r} 0 ${large} ${flip ? 0 : 1} ${ex},${ey}`;
  };

  const isActive = (t: { cut: string; impact: string; loss: string }) => {
    if (hovered === null) return true;
    if (hovered.type === "cut") return t.cut === hovered.name;
    if (hovered.type === "impact") return t.impact === hovered.name;
    return t.loss === hovered.name;
  };

  const hubShown = (h: Hub) => {
    if (hovered?.type === "loss") return h.losses.includes(hovered.name);
    if (hovered?.type === "impact") return h.impact === hovered.name;
    return true;
  };

  const labelShown = (h: Hub) => h.people >= labelThreshold;

  const popped =
    hovered?.type === "impact"
      ? layout.hubs.find((h) => h.impact === hovered.name && !labelShown(h))
      : undefined;

  return (
    <svg width={width} height={height} style={{ overflow: "visible", fontFamily: font }}>
      <defs>
        <filter id={`${idPrefix}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx={0} dy={fontSize * 0.15} stdDeviation={fontSize * 0.3} floodColor={textCol} floodOpacity={0.25} />
        </filter>
      </defs>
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
              transition={spring}
              stroke={lossColours[t.loss]}
              strokeOpacity={isActive(t) ? (hovered ? 0.9 : 0.6) : 0.08}
              style={{ transition: "stroke-opacity 150ms" }}
            />
          ))}
        </g>

        {layout.bands.map((b) => (
          <g
            key={b.loss}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHovered({ type: "loss", name: b.loss })}
            onMouseLeave={() => setHovered(null)}
          >
            <path
              d={bandArc({ startAngle: b.start, endAngle: b.end }) ?? ""}
              fill={lossColours[b.loss]}
              fillOpacity={0.25}
            />
            <path
              id={`${idPrefix}-${b.loss}`}
              d={bandTextPath(b.start, b.end, b.flip)}
              fill="none"
            />
            <text fill={textCol} fontSize={fontSize} dominantBaseline="middle">
              <textPath href={`#${idPrefix}-${b.loss}`} startOffset="50%" textAnchor="middle">
                {b.loss}
              </textPath>
            </text>
          </g>
        ))}

        {layout.hubs.map((h) => (
          <g
            key={h.impact}
            opacity={hubShown(h) ? 1 : 0.1}
            style={{ transition: "opacity 150ms", cursor: "pointer" }}
            onMouseEnter={() => setHovered({ type: "impact", name: h.impact })}
            onMouseLeave={() => setHovered(null)}
          >
            <motion.g initial={false} animate={{ x: h.x * k, y: h.y * k }} transition={spring}>
              <HubShape
                hub={h}
                r={h.r * k}
                initialR={h.r * k}
                strokeWidth={ringPt * pt}
                stiffness={100}
                damping={18}
                instant={!!reduceMotion}
              />
            </motion.g>
          </g>
        ))}

        {layout.outer.map((c) => (
          <g
            key={c.cut}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHovered({ type: "cut", name: c.cut })}
            onMouseLeave={() => setHovered(null)}
          >
            <circle cx={c.x * k} cy={c.y * k} r={dotPt * pt} fill={lossColours[c.loss]} />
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
                ({c.status})
              </tspan>
            </text>
          </g>
        ))}

        {layout.hubs.map((h) => (
          <motion.g
            key={h.impact}
            initial={false}
            animate={{ x: h.x * k, y: h.y * k }}
            transition={spring}
            opacity={labelShown(h) && hubShown(h) ? 1 : 0}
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

  return (
    <div ref={chartRef} style={{ width: "100%", height: "100%" }}>
      <ImpactNetwork width={chartSize.width} height={chartSize.height} {...props} />
    </div>
  );
};
