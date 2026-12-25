CREATE TABLE app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
CREATE TABLE locations (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL UNIQUE, icon TEXT NOT NULL, kind TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1, favorite INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL,
  last_scan_at TEXT, last_organized_at TEXT, last_auto_run_at TEXT,
  file_count INTEGER NOT NULL DEFAULT 0, total_size INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE location_settings (location_id TEXT PRIMARY KEY REFERENCES locations(id) ON DELETE CASCADE, value TEXT NOT NULL) STRICT;
CREATE TABLE authorized_destinations (id TEXT PRIMARY KEY, path TEXT NOT NULL UNIQUE, label TEXT NOT NULL, kind TEXT NOT NULL, created_at TEXT NOT NULL) STRICT;
CREATE TABLE protection_profiles (id TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
CREATE TABLE categories (
  id TEXT PRIMARY KEY, parent_id TEXT REFERENCES categories(id), name_pt TEXT NOT NULL, name_en TEXT NOT NULL, custom_name TEXT,
  icon TEXT NOT NULL, color TEXT NOT NULL, builtin INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 1000
) STRICT;
CREATE TABLE managed_folders (path TEXT PRIMARY KEY, category_id TEXT, created_at TEXT NOT NULL) STRICT;
CREATE TABLE extension_mappings (
  extension TEXT PRIMARY KEY, category_id TEXT NOT NULL, ignored INTEGER NOT NULL DEFAULT 0, protected INTEGER NOT NULL DEFAULT 0,
  local_content INTEGER NOT NULL DEFAULT 1, ai_allowed INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE TABLE rules (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, enabled INTEGER NOT NULL, priority INTEGER NOT NULL, location_ids TEXT NOT NULL,
  match_mode TEXT NOT NULL, conditions TEXT NOT NULL, actions TEXT NOT NULL, created_at TEXT NOT NULL, last_run_at TEXT, affected_count INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE file_index (
  id INTEGER PRIMARY KEY, location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE, path TEXT NOT NULL UNIQUE, parent TEXT NOT NULL,
  name TEXT NOT NULL, extension TEXT NOT NULL, kind TEXT NOT NULL, size INTEGER NOT NULL, allocated INTEGER NOT NULL, created_at TEXT, modified_at TEXT, accessed_at TEXT,
  dev INTEGER NOT NULL, ino INTEGER NOT NULL, nlink INTEGER NOT NULL, mtime_ns INTEGER NOT NULL, category_id TEXT NOT NULL, protected_reason TEXT, hash TEXT, scan_id TEXT NOT NULL
) STRICT;
CREATE INDEX idx_file_location ON file_index(location_id);
CREATE INDEX idx_file_size ON file_index(size);
CREATE INDEX idx_file_modified ON file_index(modified_at);
CREATE INDEX idx_file_parent ON file_index(parent);
CREATE VIRTUAL TABLE file_fts USING fts5(name, content='file_index', content_rowid='id', tokenize='trigram');
CREATE TRIGGER file_index_ai AFTER INSERT ON file_index BEGIN INSERT INTO file_fts(rowid, name) VALUES (new.id, new.name); END;
CREATE TRIGGER file_index_ad AFTER DELETE ON file_index BEGIN INSERT INTO file_fts(file_fts, rowid, name) VALUES ('delete', old.id, old.name); END;
CREATE TRIGGER file_index_au AFTER UPDATE OF name ON file_index BEGIN
  INSERT INTO file_fts(file_fts, rowid, name) VALUES ('delete', old.id, old.name);
  INSERT INTO file_fts(rowid, name) VALUES (new.id, new.name);
END;
CREATE TABLE organization_sessions (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, location_id TEXT, location_name TEXT NOT NULL, started_at TEXT NOT NULL, finished_at TEXT, state TEXT NOT NULL,
  analyzed INTEGER NOT NULL DEFAULT 0, moved INTEGER NOT NULL DEFAULT 0, skipped INTEGER NOT NULL DEFAULT 0, errors INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL DEFAULT 0, rules_version TEXT NOT NULL, config TEXT NOT NULL
) STRICT;
CREATE INDEX idx_sessions_started ON organization_sessions(started_at);
-- Estado atual de cada operação; o histórico de transições fica em operation_journal.
CREATE TABLE file_operations (
  id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES organization_sessions(id), seq INTEGER NOT NULL, source_root TEXT NOT NULL, dest_root TEXT NOT NULL,
  source_path TEXT NOT NULL, dest_path TEXT NOT NULL, temp_path TEXT, original_name TEXT NOT NULL, final_name TEXT NOT NULL, size INTEGER NOT NULL,
  dev INTEGER NOT NULL, ino INTEGER NOT NULL, mtime_ns INTEGER NOT NULL, dest_dev INTEGER, dest_ino INTEGER, hash TEXT, category_id TEXT, confidence REAL, source TEXT, rule_id TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, state TEXT NOT NULL, error TEXT, reverts_op_id TEXT, renamed INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX idx_ops_session ON file_operations(session_id, seq);
CREATE INDEX idx_ops_state ON file_operations(state);
CREATE INDEX idx_ops_dest ON file_operations(dest_path);
CREATE INDEX idx_ops_source ON file_operations(source_path);
CREATE INDEX idx_ops_updated ON file_operations(updated_at);
CREATE TABLE operation_journal (id INTEGER PRIMARY KEY, operation_id TEXT NOT NULL, state TEXT NOT NULL, at TEXT NOT NULL, detail TEXT) STRICT;
CREATE INDEX idx_journal_op ON operation_journal(operation_id);
CREATE TABLE classification_cache (key TEXT PRIMARY KEY, value TEXT NOT NULL, model TEXT NOT NULL, created_at TEXT NOT NULL) STRICT;
CREATE TABLE duplicate_groups (id TEXT PRIMARY KEY, size INTEGER NOT NULL, hash TEXT NOT NULL, reclaimable INTEGER NOT NULL) STRICT;
CREATE TABLE duplicate_entries (
  group_id TEXT NOT NULL REFERENCES duplicate_groups(id) ON DELETE CASCADE, path TEXT NOT NULL, location_id TEXT NOT NULL, created_at TEXT, modified_at TEXT, hard_link INTEGER NOT NULL
) STRICT;
CREATE INDEX idx_dup_group ON duplicate_entries(group_id);
CREATE TABLE notifications (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, severity TEXT NOT NULL, params TEXT NOT NULL, location_id TEXT, route TEXT, read INTEGER NOT NULL DEFAULT 0,
  count INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
) STRICT;
CREATE TABLE reports (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, value TEXT NOT NULL) STRICT;
CREATE TABLE ai_usage (day TEXT PRIMARY KEY, requests INTEGER NOT NULL DEFAULT 0, files INTEGER NOT NULL DEFAULT 0, failures INTEGER NOT NULL DEFAULT 0, input_tokens INTEGER NOT NULL DEFAULT 0, output_tokens INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE TABLE ai_request_metadata (id INTEGER PRIMARY KEY, at TEXT NOT NULL, model TEXT NOT NULL, privacy_level INTEGER NOT NULL, files INTEGER NOT NULL, bytes_sent INTEGER NOT NULL, outcome TEXT NOT NULL, duration_ms INTEGER NOT NULL) STRICT;
CREATE TABLE search_history (query TEXT PRIMARY KEY, at TEXT NOT NULL) STRICT;
