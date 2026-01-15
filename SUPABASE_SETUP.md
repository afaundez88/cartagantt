# Configuración de Supabase para GanttMaster

## Pasos para obtener tus credenciales de Supabase

### 1. Crear cuenta y proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com)
2. Click en **Start your project** o **Sign in**
3. Crea una cuenta (puedes usar GitHub, Google, etc.)
4. Click en **New project**
5. Completa la información:
   - **Name**: GanttMaster (o el nombre que prefieras)
   - **Database Password**: Crea una contraseña segura
   - **Region**: Selecciona la región más cercana
6. Click en **Create new project** (tardará 1-2 minutos)

### 2. Ejecutar el script SQL

1. En tu proyecto de Supabase, ve a **SQL Editor** (en el menú lateral izquierdo)
2. Click en **New query**
3. Abre el archivo `supabase_schema.sql` en tu proyecto
4. Copia TODO el contenido del archivo
5. Pégalo en el editor SQL de Supabase
6. Click en **Run** (o presiona `Ctrl+Enter`)
7. Verifica que aparezca el mensaje de éxito

### 3. Obtener las credenciales

1. Ve a **Project Settings** → **API** (ícono de engranaje en el menú lateral)
2. En la sección **Project URL** copia la URL completa
   - Se ve así: `https://xxxxxxxxxxxxx.supabase.co`
3. En la sección **Project API keys**, copia la `anon` `public` key
   - Es una llave larga que empieza con `eyJ...`

### 4. Configurar tu aplicación

Abre el archivo `src/App.jsx` y reemplaza:

```jsx
const supabaseUrl = 'TU_SUPABASE_URL'; // Pega aquí tu Project URL
const supabaseAnonKey = 'TU_SUPABASE_ANON_KEY'; // Pega aquí tu anon/public key
```

Ejemplo de cómo debería verse:

```jsx
const supabaseUrl = 'https://abcdefghijklmnop.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
```

### 5. Reiniciar el servidor

En tu terminal (donde está corriendo `npm run dev`):
- Presiona `Ctrl+C` para detener el servidor
- Ejecuta `npm run dev` nuevamente
- Abre http://localhost:3000

## Verificación

Una vez configurado, deberías poder:

✅ Ver el ícono de nube verde en el header (indica conexión exitosa)  
✅ Agregar tareas desde el formulario  
✅ Ver las tareas en el diagrama Gantt  
✅ Eliminar tareas  
✅ Agregar y eliminar feriados  
✅ Ver cambios en tiempo real (si abres la app en otra pestaña, los cambios se sincronizan automáticamente)

## Troubleshooting

**Si aparece error de conexión:**
- Verifica que las credenciales estén correctas (sin espacios extras)
- Verifica que ejecutaste el script SQL completo
- Verifica que las políticas RLS estén habilitadas

**Si no puedes insertar datos:**
- Ve a Supabase Dashboard → **Table Editor**
- Verifica que existan las tablas `tasks` y `holidays`
- Ve a **Authentication** → **Policies** y verifica que existan políticas de acceso público

**Si los datos no se actualizan en tiempo real:**
- Ve a Supabase Dashboard → **Database** → **Replication**
- Verifica que Realtime esté habilitado para las tablas `tasks` y `holidays`
- Puedes habilitarlo manualmente si es necesario

## Archivos modificados

- ✅ `src/App.jsx` - Configuración de Supabase
- ✅ `src/GanttPlanner.jsx` - Lógica actualizada para Supabase
- ✅ `package.json` - Dependencias actualizadas
- ✅ `supabase_schema.sql` - Script de creación de tablas

---

**Documentación oficial de Supabase:** https://supabase.com/docs
