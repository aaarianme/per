import { snapshots } from "../db/repo.js";
import type { DiffResult } from "@periscope/shared";

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Sentence-level diff between the two most recent snapshots of a URL. */
export function diffLatest(companyId: number, url: string): DiffResult | null {
  const history = snapshots.history(companyId, url);
  if (history.length < 2) return null;
  const [newer, older] = history; // history is DESC
  const newSet = sentences(newer.text);
  const oldSet = sentences(older.text);
  const oldSetLower = new Set(oldSet.map((s) => s.toLowerCase()));
  const newSetLower = new Set(newSet.map((s) => s.toLowerCase()));
  const added = newSet.filter((s) => !oldSetLower.has(s.toLowerCase()));
  const removed = oldSet.filter((s) => !newSetLower.has(s.toLowerCase()));
  return {
    companyId,
    url,
    fromAt: older.capturedAt,
    toAt: newer.capturedAt,
    added,
    removed,
    changedSummary: `${added.length} added, ${removed.length} removed`,
  };
}
