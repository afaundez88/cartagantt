-- ============================================
-- SCHEMA PARA GANTTMASTER EN SUPABASE
-- ============================================
-- 
-- Este script crea las tablas necesarias para el 
-- sistema de planificación Gantt
--
-- Instrucciones de uso:
-- 1. Ve a tu proyecto en Supabase Dashboard
-- 2. Navega a SQL Editor
-- 3. Crea una nueva query
-- 4. Copia y pega este script completo
-- 5. Ejecuta el script
-- ============================================

-- Tabla: tasks (Órdenes de trabajo/tareas)
-- Almacena todas las tareas/órdenes del diagrama Gantt
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  duration INTEGER NOT NULL CHECK (duration > 0),
  priority TEXT NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla: holidays (Días feriados/no laborables)
-- Almacena los días marcados como feriados
CREATE TABLE IF NOT EXISTS holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  holiday_date DATE NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ÍNDICES PARA MEJORAR RENDIMIENTO
-- ============================================

-- Índice para búsquedas por fecha de inicio
CREATE INDEX IF NOT EXISTS idx_tasks_start_date ON tasks(start_date);

-- Índice para búsquedas por prioridad
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);

-- Índice para ordenar por fecha de creación
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at DESC);

-- Índice para búsquedas de feriados por fecha
CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(holiday_date);

-- ============================================
-- FUNCIÓN PARA ACTUALIZAR updated_at AUTOMÁTICAMENTE
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar updated_at en tasks
DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- POLÍTICAS RLS (Row Level Security)
-- ============================================
-- Habilita RLS si quieres control de acceso por usuario
-- Por ahora configuramos acceso público para desarrollo

-- Habilitar RLS en las tablas
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

-- Política: Permitir lectura pública de tasks
CREATE POLICY "Allow public read access on tasks"
  ON tasks FOR SELECT
  USING (true);

-- Política: Permitir inserción pública de tasks
CREATE POLICY "Allow public insert access on tasks"
  ON tasks FOR INSERT
  WITH CHECK (true);

-- Política: Permitir actualización pública de tasks
CREATE POLICY "Allow public update access on tasks"
  ON tasks FOR UPDATE
  USING (true);

-- Política: Permitir eliminación pública de tasks
CREATE POLICY "Allow public delete access on tasks"
  ON tasks FOR DELETE
  USING (true);

-- Política: Permitir lectura pública de holidays
CREATE POLICY "Allow public read access on holidays"
  ON holidays FOR SELECT
  USING (true);

-- Política: Permitir inserción pública de holidays
CREATE POLICY "Allow public insert access on holidays"
  ON holidays FOR INSERT
  WITH CHECK (true);

-- Política: Permitir eliminación pública de holidays
CREATE POLICY "Allow public delete access on holidays"
  ON holidays FOR DELETE
  USING (true);

-- ============================================
-- DATOS DE EJEMPLO (OPCIONAL)
-- ============================================
-- Descomenta las siguientes líneas si quieres datos de prueba

-- INSERT INTO tasks (name, start_date, duration, priority) VALUES
--   ('Instalación Eléctrica', '2025-01-15', 5, 'high'),
--   ('Pintura Interior', '2025-01-20', 3, 'medium'),
--   ('Instalación de Pisos', '2025-01-25', 7, 'low');

-- INSERT INTO holidays (holiday_date) VALUES
--   ('2025-01-01'),  -- Año Nuevo
--   ('2025-12-25');  -- Navidad

-- ============================================
-- VERIFICACIÓN
-- ============================================
-- Ejecuta estas queries para verificar que todo se creó correctamente:

-- SELECT * FROM tasks;
-- SELECT * FROM holidays;
-- SELECT tablename FROM pg_tables WHERE schemaname = 'public';
