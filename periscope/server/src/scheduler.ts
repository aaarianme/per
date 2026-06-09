import cron from "node-cron";
import { runCollectors } from "./collectors/index.js";
import { runAssessments } from "./intelligence/pipeline.js";
import { setMeta, getMeta } from "./db/index.js";

let task: cron.ScheduledTask | null = null;

export async function runCycle(opts: { force?: boolean } = {}) {
  const collect = await runCollectors(opts);
  const assess = await runAssessments();
  setMeta("lastRunAt", new Date().toISOString());
  return { collect, assess };
}

/** Daily at 06:00 local — the "Presidential Daily Brief" delivery time. */
export function startScheduler() {
  if (task) return;
  // Compute a human-readable next run for the header.
  setMeta("nextRunAt", computeNextSix());
  task = cron.schedule("0 6 * * *", async () => {
    await runCycle();
    setMeta("nextRunAt", computeNextSix());
  });
}

export function schedulerActive(): boolean {
  return task !== null;
}

export function nextRunAt(): string | null {
  return getMeta("nextRunAt");
}

function computeNextSix(): string {
  const d = new Date();
  d.setHours(6, 0, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d.toISOString();
}
