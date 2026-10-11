-- Dynamic template pricing overrides configured by admin.
CREATE TABLE IF NOT EXISTS template_pricing (
  variant_id TEXT PRIMARY KEY,
  price INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL
);

