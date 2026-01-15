-- ============================================
-- TABLA DE COMENTARIOS PARA TAREAS
-- ============================================
-- Ejecuta este script en Supabase SQL Editor

-- Tabla: task_comments (Comentarios de órdenes de trabajo)
CREATE TABLE IF NOT EXISTS task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índice para búsquedas por tarea
CREATE INDEX IF NOT EXISTS idx_task_comments_task_id ON task_comments(task_id);

-- Índice para ordenar por fecha
CREATE INDEX IF NOT EXISTS idx_task_comments_created_at ON task_comments(created_at DESC);

-- ============================================
-- POLÍTICAS RLS (Row Level Security)
-- ============================================

-- Habilitar RLS
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;

-- Política: Permitir lectura pública
CREATE POLICY "Allow public read access on task_comments"
  ON task_comments FOR SELECT
  USING (true);

-- Política: Permitir inserción pública
CREATE POLICY "Allow public insert access on task_comments"
  ON task_comments FOR INSERT
  WITH CHECK (true);

-- Política: Permitir eliminación pública
CREATE POLICY "Allow public delete access on task_comments"
  ON task_comments FOR DELETE
  USING (true);
