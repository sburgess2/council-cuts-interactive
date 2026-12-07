import fs from "fs";
import * as d3 from "d3";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);

try {
  const res = await fetch(`${env.VITE_SUPABASE_URL.replace(/\/$/, "")}/rest/v1/rpc/get_link_counts`, {
    method: "POST",
    headers: {
      apikey: env.VITE_SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (!res.ok) throw new Error(`Supabase replied ${res.status}`);

  const rows = (await res.json()).map((d) => ({ cut: d.cut, impact: d.impact, agree: d.n }));
  if (rows.length === 0) throw new Error("No links came back");

  fs.writeFileSync("src/data/snapshot.csv", d3.csvFormat(rows, ["cut", "impact", "agree"]) + "\n");
  console.log(`Snapshot saved: ${rows.length} links`);
} catch (e) {
  console.log(`Snapshot not updated (${e.message}). The previous snapshot is kept.`);
}
