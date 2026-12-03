ALTER TABLE tarefas ADD COLUMN version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE tarefas ADD COLUMN recurrence_day INTEGER CHECK(recurrence_day BETWEEN 1 AND 31);
ALTER TABLE tarefas ADD COLUMN recurrence_source INTEGER;
ALTER TABLE tarefas ADD COLUMN recurrence_generated INTEGER NOT NULL DEFAULT 0 CHECK(recurrence_generated IN (0, 1));
CREATE UNIQUE INDEX tarefas_recurrence_source_idx ON tarefas(user_id, recurrence_source)
  WHERE recurrence_source IS NOT NULL;
