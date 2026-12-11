export const GITIGNORE_ENTRIES = [
  "node_modules",
  "docs/",
  ".tmp",
  ".sda-cache",
  ".journalism-cache",
  "sda/data",
  "sda/output",
  ".env",
  ".DS_Store",
];

export const INVESTIGATIVE_GITIGNORE_ENTRIES = [
  // Older investigations may still have registered originals here.
  "/originals/",
  "/evidence.duckdb",
  "/evidence.duckdb.wal",
  "/evidence.duckdb.tmp/",
  "/.env.*",
  "!/.env.example",
];
