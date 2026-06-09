// snapshot-to-seed — exports the current live database into a portable JSON
// seed file (data/seed-export.json). Run after a LIVE collection cycle to
// "freeze" real intelligence into a deterministic seed you can ship/demo.
//
// Usage:  npm run snapshot   (after `npm run build`)
//   or:   tsx server/src/scripts/snapshot-to-seed.ts

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initSchema } from "../db/index.js";
import { companies, signals, jobs, snapshots, assessments, actions } from "../db/repo.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function main() {
  initSchema();
  const out = {
    exportedAt: new Date().toISOString(),
    companies: companies.all(),
    signals: signals.list({ limit: 10000 }),
    jobs: jobs.all(),
    snapshots: companies.all().flatMap((c) => snapshots.forCompany(c.id)),
    assessments: assessments.all(),
    actions: actions.all(),
  };
  const target = path.resolve(__dirname, "../../../data/seed-export.json");
  fs.writeFileSync(target, JSON.stringify(out, null, 2));
  // eslint-disable-next-line no-console
  console.log(
    `[snapshot-to-seed] wrote ${target} — ${out.companies.length} companies, ${out.signals.length} signals, ${out.assessments.length} assessments`,
  );
}

main();
