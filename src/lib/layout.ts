import * as d3 from "d3";
import { bandPad, clusterPull, flipTolerance, hubGap, hubPacking, labelGap, lossLevels, nodeMax, nodeMin } from "./theme";

export type Cut = { cut: string; status: string; loss: string };
export type Vote = { cut: string; impact: string; agree: number };

export type ImpactPeople = { impact: string; n: number };

export type CutNode = Cut & {
  pos: number;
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
};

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

export const computeLayout = (cuts: Cut[], votes: Vote[], people: ImpactPeople[]) => {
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
  let pos = -1;
  const withPos = sorted.map((d, i) => {
    pos += i > 0 && d.loss !== sorted[i - 1].loss ? 1.5 : 1;
    return { ...d, pos };
  });
  const maxPos = d3.max(withPos, (d) => d.pos) ?? 0;
  const stepDeg = 360 / (maxPos + 1.5);

  const outer: CutNode[] = withPos.map((d) => {
    const fromTop = (d.pos + bandPad) * stepDeg;
    const angle = 90 - fromTop;
    const theta = (angle * Math.PI) / 180;
    const a = ((((angle + 180) % 360) + 360) % 360) - 180;
    const flipped = fromTop > 180 - flipTolerance && fromTop < 360 - flipTolerance;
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
      const start = ((d3.min(group, (d) => d.pos) ?? 0) * stepDeg * Math.PI) / 180;
      const end = (((d3.max(group, (d) => d.pos) ?? 0) + 2 * bandPad) * stepDeg * Math.PI) / 180;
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
  }));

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
