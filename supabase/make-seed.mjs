import fs from "fs";

const read = (file) => {
  const [head, ...rows] = fs.readFileSync(`src/data/${file}`, "utf8").replace(/^﻿/, "").trim().split(/\r?\n/);
  const keys = head.split(",");
  return rows.map((r) => Object.fromEntries(r.split(",").map((v, i) => [keys[i], v])));
};

const q = (s) => `'${s.replace(/'/g, "''")}'`;

const cuts = read("post_cuts.csv");
const votes = read("votes.csv");
const options = read("options.csv");
const impacts = [...new Set([...votes, ...options].map((v) => v.impact))];

const pairs = (rows) => rows.map((v) => `  (${q(v.cut)}, ${q(v.impact)})`).join(",\n");

export const optionsSql = [
  "insert into cut_options (cut, impact_id)",
  "select v.cut, i.id",
  "from (values",
  pairs(options),
  ") as v (cut, impact)",
  "join impacts i on i.label = v.impact",
  "on conflict do nothing;",
  "",
].join("\n");

const seed = [
  "insert into cuts (name, status, loss, position) values",
  cuts.map((c, i) => `  (${q(c.cut)}, ${q(c.status)}, ${q(c.loss)}, ${i + 1})`).join(",\n") + ";",
  "",
  "insert into impacts (label, approved) values",
  impacts.map((l) => `  (${q(l)}, true)`).join(",\n") + ";",
  "",
  "insert into responses (cut, impact_id, source)",
  "select v.cut, i.id, 'author'",
  "from (values",
  pairs(votes),
  ") as v (cut, impact)",
  "join impacts i on i.label = v.impact;",
  "",
  optionsSql,
].join("\n");

fs.writeFileSync("supabase/seed.sql", seed);
const keepOffered = [
  "insert into cut_options (cut, impact_id)",
  "select distinct r.cut, i.id",
  "from responses r",
  "join impacts i on i.id = r.impact_id",
  "where i.offered",
  "on conflict do nothing;",
  "",
].join("\n");

fs.writeFileSync("supabase/update-options.sql", "delete from cut_options;\n\n" + optionsSql + "\n" + keepOffered);
console.log(`${cuts.length} cuts, ${impacts.length} impacts, ${votes.length} links, ${options.length} options`);
