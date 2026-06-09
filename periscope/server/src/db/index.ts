import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { config } from "../config.js";

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
fs.mkdirSync(config.cacheDir, { recursive: true });

export const db = new Database(config.dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'competitor',
      website TEXT,
      domain TEXT,
      hq TEXT,
      niche TEXT,
      description TEXT,
      rssFeeds TEXT NOT NULL DEFAULT '[]',
      atsBoards TEXT NOT NULL DEFAULT '[]',
      subreddits TEXT NOT NULL DEFAULT '[]',
      sitemap TEXT,
      logoColor TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS signals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      companyId INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      source TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT,
      url TEXT,
      severity TEXT NOT NULL DEFAULT 'info',
      observedAt TEXT NOT NULL DEFAULT (datetime('now')),
      meta TEXT
    );

    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      companyId INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      title TEXT,
      contentHash TEXT NOT NULL,
      text TEXT NOT NULL,
      capturedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      companyId INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      location TEXT,
      department TEXT,
      url TEXT NOT NULL,
      postedAt TEXT NOT NULL,
      firstSeenAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      companyId INTEGER REFERENCES companies(id) ON DELETE CASCADE,
      headline TEXT NOT NULL,
      threatLevel TEXT NOT NULL,
      confidence REAL NOT NULL,
      summary TEXT NOT NULL,
      movements TEXT NOT NULL DEFAULT '[]',
      implications TEXT NOT NULL DEFAULT '[]',
      recommendedActions TEXT NOT NULL DEFAULT '[]',
      evidence TEXT NOT NULL DEFAULT '[]',
      generatedBy TEXT NOT NULL DEFAULT 'seed',
      generatedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      companyId INTEGER REFERENCES companies(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      detail TEXT,
      priority TEXT NOT NULL DEFAULT 'soon',
      status TEXT NOT NULL DEFAULT 'open',
      origin TEXT NOT NULL DEFAULT 'manual',
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS intel_cache (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_signals_company ON signals(companyId);
    CREATE INDEX IF NOT EXISTS idx_signals_observed ON signals(observedAt);
    CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs(companyId);
    CREATE INDEX IF NOT EXISTS idx_snapshots_company_url ON snapshots(companyId, url);
  `);
}

export function getMeta(key: string): string | null {
  const row = db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

export function setMeta(key: string, value: string) {
  db.prepare(
    "INSERT INTO meta(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, value);
}
