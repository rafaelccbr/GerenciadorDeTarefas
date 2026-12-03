ALTER TABLE tarefas ADD COLUMN create_key TEXT;
CREATE UNIQUE INDEX tarefas_create_key_idx ON tarefas(user_id, create_key);

-- Older versions may already have created these occurrences through the client.
UPDATE tarefas SET recurrence_generated = 1
WHERE status = 'concluido' AND (
  instr(nome, '~~daily~~') > 0 OR instr(nome, '~~weekly~~') > 0 OR instr(nome, '~~monthly~~') > 0
);
