-- Ficheiros semelhantes, sempre separados dos duplicados exatos.
CREATE TABLE similar_groups (id TEXT PRIMARY KEY, kind TEXT NOT NULL, score REAL) STRICT;
CREATE TABLE similar_entries (
  group_id TEXT NOT NULL REFERENCES similar_groups(id) ON DELETE CASCADE, position INTEGER NOT NULL, path TEXT NOT NULL, location_id TEXT NOT NULL,
  size INTEGER NOT NULL, modified_at TEXT, score REAL
) STRICT;
CREATE INDEX idx_similar_group ON similar_entries(group_id);
-- Assinaturas irreversíveis: não guardam texto nem imagens.
CREATE TABLE file_signatures (path TEXT PRIMARY KEY, size INTEGER NOT NULL, mtime_ns INTEGER NOT NULL, kind TEXT NOT NULL, data BLOB NOT NULL) STRICT;
