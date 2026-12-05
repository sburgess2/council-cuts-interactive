import * as d3 from "d3";
import type { Cut, Vote } from "../lib/layout";
import cutsCsv from "./post_cuts.csv?raw";
import votesCsv from "./votes.csv?raw";

export const cuts: Cut[] = d3.csvParse(cutsCsv, (d) => ({
  cut: d.cut!,
  status: d.status!,
  loss: d.loss!,
}));

export const votes: Vote[] = d3.csvParse(votesCsv, (d) => ({
  cut: d.cut!,
  impact: d.impact!,
  agree: +d.agree!,
}));
