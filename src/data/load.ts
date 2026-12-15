import * as d3 from "d3";
import type { Cut, Vote } from "../lib/layout";
import cutsCsv from "./post_cuts.csv?raw";
import votesCsv from "./votes.csv?raw";

export const cuts: Cut[] = d3.csvParse(cutsCsv, (d) => ({
  cut: d.cut!,
  status: d.status!,
  loss: d.loss!,
  saved: d.saved === "yes",
}));

const snapshotFiles = import.meta.glob("./snapshot.csv", {
  query: "?raw",
  import: "default",
  eager: true,
});

const parseVotes = (csv: string): Vote[] =>
  d3.csvParse(csv, (d) => ({
    cut: d.cut!,
    impact: d.impact!,
    agree: +d.agree!,
  }));

const snapshotVotes = parseVotes((Object.values(snapshotFiles)[0] as string | undefined) ?? "");

export const votes: Vote[] = snapshotVotes.length > 0 ? snapshotVotes : parseVotes(votesCsv);
