import * as d3 from "d3";
import { bandPad, clusterPull, flipTolerance, focusMargin, focusMaxScale, hubGap, hubPacking, labelGap, lossLevels, nodeMax, nodeMin, rightBands, sharedMin } from "./theme";

export type Cut = { cut: string; status: string; loss: string; saved: boolean; kept: boolean; reduced: string };
export type Vote = { cut: string; impact: string; agree: number };

export type ImpactPeople = { impact: string; n: number };

export type CutNode = Cut & {
  start: number;
  step: number;
  theta: number;
  x: number;
  y: number;
  lx: number;
  ly: number;
  textAngle: number;
  anchor: "start" | "end";
};

export type Band = { loss: string; start: number; end: number; flip: boolean };

export type Hub = {
  impact: string;
  people: number;
  r: number;
  theta: number;
  x: number;
  y: number;
  lines: string[];
  losses: string[];
  cuts: string[];
};

export type Focus = { type: "loss" | "cut" | "shared" | "saved" | "kept" | "reduced"; name: string } | null;

export type Thread = Vote & {
  loss: string;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x3: number;
  y3: number;
};

export const wrapWords = (text: string, width: number) =>
  text.split(" ").reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= width) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
    return lines;
  }, []);

export const sharedImpacts = (cuts: Cut[], votes: Vote[], people: ImpactPeople[]) => {
  const cutLoss = new Map(cuts.map((c) => [c.cut, c.loss]));
  const peopleByImpact = new Map(people.map((p) => [p.impact, p.n]));
  return d3
    .rollups(
      votes.filter((d) => cutLoss.has(d.cut)),
      (v) => ({
        groups: new Set(v.map((d) => cutLoss.get(d.cut))).size,
        people: peopleByImpact.get(v[0].impact) ?? d3.max(v, (d) => d.agree) ?? 0,
      }),
      (d) => d.impact,
    )
    .filter(([, d]) => d.groups >= sharedMin)
    .sort(([, a], [, b]) => b.groups - a.groups || b.people - a.people)
    .map(([impact]) => impact);
};

export const computeLayout = (
  cuts: Cut[],
  votes: Vote[],
  people: ImpactPeople[],
  focus: Focus = null,
) => {
  const peopleByImpact = new Map(people.map((p) => [p.impact, p.n]));
  const hubSizes = d3
    .rollups(votes, (v) => d3.max(v, (d) => d.agree) ?? 0, (d) => d.impact)
    .map(([impact, mostOnOneCut]) => ({ impact, people: peopleByImpact.get(impact) ?? mostOnOneCut }));
  const maxPeople = d3.max(hubSizes, (d) => d.people) ?? 1;
  const sized = hubSizes.map((d) => ({
    ...d,
    r: Math.max(nodeMin, nodeMax * Math.sqrt(d.people / maxPeople)),
  }));

  const hubRingR = Math.sqrt(d3.sum(sized, (d) => (d.r + hubGap / 2) ** 2) / hubPacking);
  const ringR = hubRingR + (d3.max(sized, (d) => d.r) ?? 0) + 5;
  const bandOuter = ringR + 0.65;
  const bandInner = ringR - 2.6;
  const bandTextR = ringR - 1.65;
  const lim = ringR + 13;

  const sorted = [...cuts].sort(
    (a, b) => lossLevels.indexOf(a.loss) - lossLevels.indexOf(b.loss),
  );
  const isRight = (d: Cut) => lossLevels.indexOf(d.loss) < rightBands;
  const sides = [sorted.filter(isRight), sorted.filter((d) => !isRight(d))];
  const placed = sides.flatMap((side, s) => {
    let pos = -1;
    const withPos = side.map((d, i) => {
      pos += i > 0 && d.loss !== side[i - 1].loss ? 1.5 : 1;
      return { ...d, pos };
    });
    const step = 180 / ((d3.max(withPos, (d) => d.pos) ?? 0) + 1.5);
    return withPos.map(({ pos, ...d }) => ({ ...d, start: s * 180 + pos * step, step }));
  });

  const outer: CutNode[] = placed.map((d) => {
    const fromTop = d.start + bandPad * d.step;
    const angle = 90 - fromTop;
    const theta = (angle * Math.PI) / 180;
    const a = ((((angle + 180) % 360) + 360) % 360) - 180;
    const flipped = fromTop > 180;
    return {
      ...d,
      theta,
      x: ringR * Math.cos(theta),
      y: -ringR * Math.sin(theta),
      lx: (ringR + labelGap) * Math.cos(theta),
      ly: -(ringR + labelGap) * Math.sin(theta),
      textAngle: flipped ? a - 180 * Math.sign(a) : a,
      anchor: flipped ? "end" : "start",
    };
  });

  const bands: Band[] = d3
    .groups(outer, (d) => d.loss)
    .map(([loss, group]) => {
      const start = ((d3.min(group, (d) => d.start) ?? 0) * Math.PI) / 180;
      const end = ((d3.max(group, (d) => d.start + 2 * bandPad * d.step) ?? 0) * Math.PI) / 180;
      const mid = (((start + end) / 2) * 180) / Math.PI;
      return { loss, start, end, flip: mid > 90 + flipTolerance && mid < 270 - flipTolerance };
    });

  const cutTheta = new Map(outer.map((d) => [d.cut, d.theta]));
  const cutLoss = new Map(outer.map((d) => [d.cut, d.loss]));
  const links = votes.filter((d) => cutTheta.has(d.cut));

  const cutPos = new Map(outer.map((d) => [d.cut, d]));

  const hubLosses = d3.rollup(
    links,
    (v) => lossLevels.filter((l) => v.some((d) => cutLoss.get(d.cut) === l)),
    (d) => d.impact,
  );

  const hubCuts = d3.rollup(
    links,
    (v) => v.map((d) => d.cut),
    (d) => d.impact,
  );

  const nodes = sized.map((d) => {
    const linked = links.filter((l) => l.impact === d.impact);
    const total = d3.sum(linked, (l) => l.agree) || 1;
    const tx = (clusterPull * d3.sum(linked, (l) => l.agree * cutPos.get(l.cut)!.x)) / total;
    const ty = (clusterPull * d3.sum(linked, (l) => l.agree * cutPos.get(l.cut)!.y)) / total;
    return { ...d, tx, ty, x: tx, y: ty } as typeof d & d3.SimulationNodeDatum & { tx: number; ty: number };
  });

  d3.forceSimulation(nodes)
    .randomSource(d3.randomLcg(42))
    .force("x", d3.forceX<(typeof nodes)[number]>((d) => d.tx).strength(0.1))
    .force("y", d3.forceY<(typeof nodes)[number]>((d) => d.ty).strength(0.1))
    .force(
      "collide",
      d3.forceCollide<(typeof nodes)[number]>((d) => d.r + hubGap / 2).iterations(3),
    )
    .stop()
    .tick(300);

  const hubs: Hub[] = nodes.map((d) => ({
    impact: d.impact,
    people: d.people,
    r: d.r,
    theta: Math.atan2(-d.y!, d.x!),
    x: d.x!,
    y: d.y!,
    lines: wrapWords(d.impact, 10),
    losses: hubLosses.get(d.impact) ?? [],
    cuts: hubCuts.get(d.impact) ?? [],
  }));

  const focused =
    focus && focus.type !== "shared"
      ? hubs.filter((h) => (focus.type === "loss" ? h.losses.includes(focus.name) : h.cuts.includes(focus.name)))
      : [];
  if (focused.length > 0) {
    const mx = d3.mean(focused, (h) => h.x)!;
    const my = d3.mean(focused, (h) => h.y)!;
    const extent = d3.max(focused, (h) => Math.hypot(h.x - mx, h.y - my) + h.r)!;
    const scale = Math.max(1, Math.min(focusMaxScale, (bandInner - focusMargin) / extent));
    focused.forEach((h) => {
      h.x = (h.x - mx) * scale;
      h.y = (h.y - my) * scale;
      h.r *= scale;
      h.theta = Math.atan2(-h.y, h.x);
    });
  }

  const hubByImpact = new Map(hubs.map((d) => [d.impact, d]));

  const threads: Thread[] = links.map((d) => {
    const tc = cutTheta.get(d.cut)!;
    const hub = hubByImpact.get(d.impact)!;
    const dtheta = Math.atan2(Math.sin(hub.theta - tc), Math.cos(hub.theta - tc));
    const ctrlTheta = tc + dtheta / 2;
    const ctrlR = ((Math.hypot(hub.x, hub.y) + bandInner) / 2) * (1 - Math.abs(dtheta) / Math.PI);
    const cx = ctrlR * Math.cos(ctrlTheta);
    const cy = -ctrlR * Math.sin(ctrlTheta);
    const dist = Math.hypot(cx - hub.x, cy - hub.y);
    return {
      ...d,
      loss: cutLoss.get(d.cut)!,
      x1: bandInner * Math.cos(tc),
      y1: -bandInner * Math.sin(tc),
      cx,
      cy,
      x3: hub.x + (hub.r * (cx - hub.x)) / dist,
      y3: hub.y + (hub.r * (cy - hub.y)) / dist,
    };
  });

  return { lim, ringR, bandInner, bandOuter, bandTextR, outer, bands, hubs, threads };
};
