import * as d3 from "d3";
import type { Cut, ImpactPeople, Vote } from "../lib/layout";
import cutsCsv from "./post_cuts.csv?raw";
import votesCsv from "./votes.csv?raw";
import peopleCsv from "./people.csv?raw";
import respondentsCsv from "./respondents.csv?raw";
import impactsCsv from "./impacts.csv?raw";
import optionsCsv from "./cut_options.csv?raw";

export type Impact = { id: number; label: string };
export type CutOption = { cut: string; impact_id: number };

export const cuts: Cut[] = d3.csvParse(cutsCsv, (d) => ({
  cut: d.cut!,
  status: d.status!,
  loss: d.loss!,
  saved: d.saved === "yes",
  kept: d.kept === "yes",
  reduced: d.reduced ?? "",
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

export const people: ImpactPeople[] = d3.csvParse(peopleCsv, (d) => ({ impact: d.impact!, n: +d.n! }));

export const count: number = +(d3.csvParse(respondentsCsv)[0]?.respondents ?? 0);

export const impacts: Impact[] = d3.csvParse(impactsCsv, (d) => ({ id: +d.id!, label: d.label! }));

export const options: CutOption[] = d3.csvParse(optionsCsv, (d) => ({ cut: d.cut!, impact_id: +d.impact_id! }));
