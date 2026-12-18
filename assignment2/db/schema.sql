CREATE TABLE IF NOT EXISTS materials (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT    NOT NULL COLLATE NOCASE,
  course       TEXT    NOT NULL,
  type         TEXT    NOT NULL CHECK (type IN ('Notes','Slides','Past paper','Link')),
  week         INTEGER CHECK (week IS NULL OR week BETWEEN 1 AND 16),
  url          TEXT    NOT NULL,
  author       TEXT    NOT NULL,
  description  TEXT    NOT NULL DEFAULT '',
  base_helpful INTEGER NOT NULL DEFAULT 0,
  owner        TEXT    NOT NULL,          -- random id kept in the creator's session
  created_at   TEXT    NOT NULL,
  UNIQUE (course, title)
);

CREATE TABLE IF NOT EXISTS helpful_votes (
  material_id INTEGER NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  voter       TEXT    NOT NULL,
  PRIMARY KEY (material_id, voter)        -- one vote per session
);
