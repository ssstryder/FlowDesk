-- Índices de cobertura para o dashboard, o armazenamento e as categorias.
CREATE INDEX idx_file_physical ON file_index(dev, ino, size, allocated, kind, category_id, extension, location_id);
CREATE INDEX idx_file_category ON file_index(category_id, size);
CREATE INDEX idx_file_kind_modified ON file_index(kind, modified_at, size);
CREATE INDEX idx_file_kind_size ON file_index(kind, size);
