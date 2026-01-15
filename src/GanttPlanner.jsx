import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Calendar, AlertCircle, X, Check, ChevronLeft, ChevronRight, Settings, Cloud, Loader2, Pencil, MessageSquare, Send } from 'lucide-react';

const GanttPlanner = ({ supabaseClient }) => {
    // Usar el cliente de Supabase pasado como prop
    const supabase = supabaseClient;

    // --- Estados de Carga ---
    const [loading, setLoading] = useState(true);
    const [connected, setConnected] = useState(false);

    // --- Funciones Auxiliares de Fecha ---
    const parseLocalDate = (dateString) => {
        if (!dateString) return new Date();
        const [year, month, day] = dateString.split('-').map(Number);
        return new Date(year, month - 1, day);
    };

    const formatLocalDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // --- Estados de Datos ---
    const [tasks, setTasks] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [showWeekends, setShowWeekends] = useState(true);

    // Formulario nueva tarea
    const [newTask, setNewTask] = useState({
        name: '',
        start: formatLocalDate(new Date()),
        duration: 1,
        priority: 'medium',
    });

    // Estado para editar tarea (null = modo agregar, objeto = modo editar)
    const [editingTask, setEditingTask] = useState(null);

    // Estados para comentarios
    const [commentsModalTask, setCommentsModalTask] = useState(null); // Tarea del modal de comentarios
    const [taskComments, setTaskComments] = useState([]); // Comentarios de la tarea actual
    const [newComment, setNewComment] = useState(''); // Nuevo comentario a agregar
    const [loadingComments, setLoadingComments] = useState(false);

    // Configuración de vista
    const [cellWidth, setCellWidth] = useState(50);
    // Iniciar la vista en el día actual
    const [viewStartDate, setViewStartDate] = useState(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    });
    // Mostrar 90 días para tener más espacio de scroll
    const [daysToRender, setDaysToRender] = useState(90);

    // --- Efectos de Supabase (Data Loading) ---

    // 1. Cargar tareas inicialmente
    useEffect(() => {
        loadTasks();
        loadHolidays();
        setConnected(true);
    }, []);

    // 2. Suscripción en tiempo real a Tareas
    useEffect(() => {
        const tasksSubscription = supabase
            .channel('tasks_changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'tasks' },
                (payload) => {
                    console.log('Cambio en tasks:', payload);
                    loadTasks(); // Recargar datos cuando hay cambios
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(tasksSubscription);
        };
    }, []);

    // 3. Suscripción en tiempo real a Holidays
    useEffect(() => {
        const holidaysSubscription = supabase
            .channel('holidays_changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'holidays' },
                (payload) => {
                    console.log('Cambio en holidays:', payload);
                    loadHolidays();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(holidaysSubscription);
        };
    }, []);

    // --- Funciones de carga de datos ---

    const loadTasks = async () => {
        try {
            const { data, error } = await supabase
                .from('tasks')
                .select('*')
                .order('start_date', { ascending: true });

            if (error) throw error;

            // Mapear campos de Supabase a formato del componente
            const mappedTasks = data.map(task => ({
                id: task.id,
                name: task.name,
                start: task.start_date, // start_date -> start
                duration: task.duration,
                priority: task.priority,
                progress: task.progress || 0,
                createdAt: task.created_at
            }));

            setTasks(mappedTasks);
            setLoading(false);
        } catch (error) {
            console.error('Error cargando tareas:', error);
            setLoading(false);
        }
    };

    const loadHolidays = async () => {
        try {
            const { data, error } = await supabase
                .from('holidays')
                .select('holiday_date')
                .order('holiday_date', { ascending: true });

            if (error) throw error;

            // Extraer solo las fechas
            const holidayDates = data.map(h => h.holiday_date);
            setHolidays(holidayDates);
        } catch (error) {
            console.error('Error cargando feriados:', error);
        }
    };

    // --- Lógica y Cálculos ---

    const getPriorityColor = (priority, isCompleted = false, isOverdue = false) => {
        // Si está finalizada, mostrar en verde
        if (isCompleted) {
            return 'bg-emerald-500 hover:bg-emerald-600';
        }

        // Si está vencida (pasó la fecha pero no completada), mostrar en gris/rojo oscuro
        if (isOverdue) {
            return 'bg-rose-700 hover:bg-rose-800';
        }

        switch (priority) {
            case 'high': return 'bg-red-500 hover:bg-red-600';
            case 'medium': return 'bg-amber-500 hover:bg-amber-600';
            case 'low': return 'bg-blue-500 hover:bg-blue-600';
            default: return 'bg-slate-500';
        }
    };

    // Agregar o actualizar tarea (Supabase)
    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!newTask.name) return;

        try {
            if (editingTask) {
                // Modo edición: actualizar tarea existente
                const { error } = await supabase
                    .from('tasks')
                    .update({
                        name: newTask.name,
                        start_date: newTask.start,
                        duration: parseInt(newTask.duration),
                        priority: newTask.priority,
                    })
                    .eq('id', editingTask.id);

                if (error) throw error;

                // Limpiar modo edición
                setEditingTask(null);
            } else {
                // Modo agregar: crear nueva tarea
                const { data, error } = await supabase
                    .from('tasks')
                    .insert([{
                        name: newTask.name,
                        start_date: newTask.start,
                        duration: parseInt(newTask.duration),
                        priority: newTask.priority,
                        progress: 0
                    }])
                    .select();

                if (error) throw error;
            }

            setNewTask({ ...newTask, name: '', duration: 1 });
            // Recargar datos inmediatamente
            await loadTasks();
        } catch (error) {
            console.error('Error al guardar tarea:', error);
            alert('Error al guardar la tarea: ' + error.message);
        }
    };

    // Iniciar edición de una tarea
    const handleEditTask = (task) => {
        setEditingTask(task);
        setNewTask({
            name: task.name,
            start: task.start,
            duration: task.duration,
            priority: task.priority,
        });
    };

    // Cancelar edición
    const handleCancelEdit = () => {
        setEditingTask(null);
        setNewTask({
            name: '',
            start: formatLocalDate(new Date()),
            duration: 1,
            priority: 'medium',
        });
    };

    // Marcar/Desmarcar tarea como completada
    const handleToggleComplete = async (task) => {
        try {
            const newProgress = task.progress === 100 ? 0 : 100;
            const { error } = await supabase
                .from('tasks')
                .update({ progress: newProgress })
                .eq('id', task.id);

            if (error) throw error;
            await loadTasks();
        } catch (error) {
            console.error('Error al cambiar estado:', error);
            alert('Error al cambiar el estado de la tarea');
        }
    };

    // Eliminar tarea (Supabase)
    const handleDeleteTask = async (id) => {
        try {
            const { error } = await supabase
                .from('tasks')
                .delete()
                .eq('id', id);

            if (error) throw error;
            // Recargar datos inmediatamente
            await loadTasks();
        } catch (error) {
            console.error('Error al borrar tarea:', error);
        }
    };

    // --- Funciones de Comentarios ---

    // Cargar comentarios de una tarea
    const loadComments = async (taskId) => {
        setLoadingComments(true);
        try {
            const { data, error } = await supabase
                .from('task_comments')
                .select('*')
                .eq('task_id', taskId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setTaskComments(data || []);
        } catch (error) {
            console.error('Error cargando comentarios:', error);
            setTaskComments([]);
        } finally {
            setLoadingComments(false);
        }
    };

    // Abrir modal de comentarios
    const handleOpenComments = async (task) => {
        setCommentsModalTask(task);
        setNewComment('');
        await loadComments(task.id);
    };

    // Cerrar modal de comentarios
    const handleCloseComments = () => {
        setCommentsModalTask(null);
        setTaskComments([]);
        setNewComment('');
    };

    // Agregar comentario
    const handleAddComment = async () => {
        if (!newComment.trim() || !commentsModalTask) return;

        try {
            const { error } = await supabase
                .from('task_comments')
                .insert([{
                    task_id: commentsModalTask.id,
                    comment: newComment.trim()
                }]);

            if (error) throw error;

            setNewComment('');
            await loadComments(commentsModalTask.id);
        } catch (error) {
            console.error('Error al agregar comentario:', error);
            alert('Error al agregar el comentario');
        }
    };

    // Eliminar comentario
    const handleDeleteComment = async (commentId) => {
        try {
            const { error } = await supabase
                .from('task_comments')
                .delete()
                .eq('id', commentId);

            if (error) throw error;
            await loadComments(commentsModalTask.id);
        } catch (error) {
            console.error('Error al eliminar comentario:', error);
        }
    };

    // Agregar feriado (Supabase)
    const [newHoliday, setNewHoliday] = useState('');
    const handleAddHoliday = async () => {
        if (!newHoliday) return;

        try {
            const { error } = await supabase
                .from('holidays')
                .insert([{ holiday_date: newHoliday }])
                .select();

            if (error) {
                // Si el error es por duplicado, mostrarlo al usuario
                if (error.code === '23505') {
                    alert('Este feriado ya está registrado');
                } else {
                    throw error;
                }
                return;
            }

            setNewHoliday('');
            // Recargar datos inmediatamente
            await loadHolidays();
        } catch (error) {
            console.error('Error guardando feriado:', error);
            alert('Error al guardar el feriado');
        }
    };

    // Borrar feriado (Supabase)
    const handleDeleteHoliday = async (dateStr) => {
        try {
            const { error } = await supabase
                .from('holidays')
                .delete()
                .eq('holiday_date', dateStr);

            if (error) throw error;
            // Recargar datos inmediatamente
            await loadHolidays();
        } catch (error) {
            console.error('Error borrando feriado:', error);
        }
    };

    // Generación de fechas
    const dates = useMemo(() => {
        const dateArray = [];
        const currentDate = new Date(viewStartDate);
        // Mostrar 14 días hacia atrás para ver historial
        currentDate.setDate(currentDate.getDate() - 14);

        for (let i = 0; i < daysToRender; i++) {
            dateArray.push(new Date(currentDate));
            currentDate.setDate(currentDate.getDate() + 1);
        }
        return dateArray;
    }, [viewStartDate, daysToRender]);

    const isWeekend = (date) => {
        const day = date.getDay();
        return day === 0 || day === 6;
    };

    const isHoliday = (date) => {
        const str = formatLocalDate(date);
        return holidays.includes(str);
    };

    // Verificar si un día es laboral (no es fin de semana ni feriado)
    const isWorkingDay = (date) => {
        return !isWeekend(date) && !isHoliday(date);
    };

    // Calcular la fecha fin real considerando solo días hábiles
    // workingDays = duración en días hábiles
    const getWorkingEndDate = (startDate, workingDays) => {
        const start = parseLocalDate(startDate);
        let currentDate = new Date(start);
        let daysRemaining = workingDays;

        // El primer día cuenta si es laboral
        while (daysRemaining > 0) {
            if (isWorkingDay(currentDate)) {
                daysRemaining--;
            }
            if (daysRemaining > 0) {
                currentDate.setDate(currentDate.getDate() + 1);
            }
        }

        return currentDate;
    };

    // Calcular cuántos días calendario representa una tarea
    // (desde inicio hasta fin, incluyendo fines de semana para el ancho visual)
    const getCalendarDaysForTask = (task) => {
        const startDate = parseLocalDate(task.start);
        const endDate = getWorkingEndDate(task.start, task.duration);

        const diffTime = endDate.getTime() - startDate.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

        return diffDays + 1; // +1 porque incluye el día de inicio
    };

    // Verificar si una tarea está finalizada (progress = 100)
    // Ahora es basado en el campo progress, no en fechas
    const isTaskCompleted = (task) => {
        return task.progress === 100;
    };

    // Verificar si una tarea está vencida (pasó la fecha pero no está completada)
    const isTaskOverdue = (task) => {
        if (task.progress === 100) return false; // Si está completada, no está vencida

        const taskEnd = getWorkingEndDate(task.start, task.duration);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return taskEnd < today;
    };

    const getTaskStyle = (task) => {
        const taskStart = parseLocalDate(task.start);
        const startDate = dates[0];
        const diffTime = taskStart.getTime() - startDate.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

        // Usar días calendario para el ancho (incluye fines de semana visualmente)
        const calendarDays = getCalendarDaysForTask(task);

        if (diffDays + calendarDays < 0) return { display: 'none' };

        return {
            left: `${diffDays * cellWidth}px`,
            width: `${calendarDays * cellWidth}px`,
        };
    };

    return (
        <div className="flex flex-col h-screen bg-slate-50 text-slate-800 font-sans">
            {/* --- HEADER --- */}
            <header className="bg-white border-b border-slate-200 p-4 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <Calendar className="w-6 h-6 text-indigo-600" />
                        Gantt St. Andrews
                        {loading && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
                        {!loading && connected && <Cloud className="w-4 h-4 text-green-500" title="Conectado a Supabase" />}
                    </h1>
                    <p className="text-sm text-slate-500">Visualizador de OT (Equipo Tecnológia)</p>
                </div>

                <div className="flex items-center gap-4 bg-slate-100 p-2 rounded-lg">
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold uppercase text-slate-500">Zoom:</label>
                        <input
                            type="range"
                            min="30"
                            max="100"
                            value={cellWidth}
                            onChange={(e) => setCellWidth(Number(e.target.value))}
                            className="w-24 accent-indigo-600"
                        />
                    </div>
                    <div className="h-6 w-px bg-slate-300 mx-2"></div>
                    <button
                        onClick={() => {
                            const d = new Date(viewStartDate);
                            d.setDate(d.getDate() - 7);
                            setViewStartDate(d);
                        }}
                        className="p-1 hover:bg-white rounded shadow-sm"
                        title="Semana anterior"
                    >
                        <ChevronLeft size={18} />
                    </button>
                    <button
                        onClick={() => {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            setViewStartDate(today);
                        }}
                        className="px-2 py-1 bg-indigo-600 text-white text-xs font-semibold rounded hover:bg-indigo-700 transition-colors"
                        title="Ir a hoy"
                    >
                        HOY
                    </button>
                    <span className="text-sm font-mono capitalize min-w-[120px] text-center">
                        {viewStartDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                    </span>
                    <button
                        onClick={() => {
                            const d = new Date(viewStartDate);
                            d.setDate(d.getDate() + 7);
                            setViewStartDate(d);
                        }}
                        className="p-1 hover:bg-white rounded shadow-sm"
                        title="Semana siguiente"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>
            </header>

            <div className="flex flex-1 overflow-hidden">

                {/* --- SIDEBAR: PANEL DE CONTROL --- */}
                <aside className="w-80 bg-white border-r border-slate-200 overflow-y-auto flex-shrink-0 p-4 shadow-lg z-10">

                    {/* Formulario Agregar/Editar Tarea */}
                    <div className="mb-8">
                        <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                            {editingTask ? (
                                <><Pencil className="w-4 h-4 text-amber-500" /> Editar Orden</>
                            ) : (
                                <><Plus className="w-4 h-4" /> Nueva Orden</>
                            )}
                        </h2>
                        <form onSubmit={handleAddTask} className={`space-y-3 p-3 rounded-lg border ${editingTask ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Nombre del Trabajo</label>
                                <input
                                    type="text"
                                    required
                                    value={newTask.name}
                                    onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                                    className="w-full text-sm border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 p-2 border"
                                    placeholder="Ej. Instalación Eléctrica"
                                    disabled={loading}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Inicio</label>
                                    <input
                                        type="date"
                                        required
                                        value={newTask.start}
                                        onChange={(e) => setNewTask({ ...newTask, start: e.target.value })}
                                        className="w-full text-sm border-slate-300 rounded-md shadow-sm p-2 border"
                                        disabled={loading}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Días</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={newTask.duration}
                                        onChange={(e) => setNewTask({ ...newTask, duration: e.target.value })}
                                        className="w-full text-sm border-slate-300 rounded-md shadow-sm p-2 border"
                                        disabled={loading}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Prioridad</label>
                                <select
                                    value={newTask.priority}
                                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                                    className="w-full text-sm border-slate-300 rounded-md shadow-sm p-2 border"
                                    disabled={loading}
                                >
                                    <option value="high">Alta (Urgente)</option>
                                    <option value="medium">Media (Normal)</option>
                                    <option value="low">Baja (Flexible)</option>
                                </select>
                            </div>

                            <div className={editingTask ? 'flex gap-2' : ''}>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={`${editingTask ? 'flex-1' : 'w-full'} bg-indigo-600 text-white text-sm font-medium py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50`}
                                >
                                    {loading ? 'Conectando...' : editingTask ? 'Guardar Cambios' : 'Agregar Orden'}
                                </button>
                                {editingTask && (
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        className="flex-1 bg-slate-200 text-slate-700 text-sm font-medium py-2 px-4 rounded-md hover:bg-slate-300 transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    {/* Configuración Feriados */}
                    <div className="mb-6 border-t border-slate-200 pt-6">
                        <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                            <Settings className="w-4 h-4" /> Configuración
                        </h2>

                        <div className="flex items-center gap-2 mb-4">
                            <input
                                type="checkbox"
                                id="showWeekends"
                                checked={!showWeekends}
                                onChange={() => setShowWeekends(!showWeekends)}
                                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                            />
                            <label htmlFor="showWeekends" className="text-sm text-slate-600 select-none">Ocultar Fines de Semana visualmente</label>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-xs font-medium text-slate-500">Agregar Feriado / Día No Laboral</label>
                            <div className="flex gap-2">
                                <input
                                    type="date"
                                    value={newHoliday}
                                    onChange={(e) => setNewHoliday(e.target.value)}
                                    className="flex-1 text-sm border-slate-300 rounded-md shadow-sm p-2 border"
                                    disabled={loading}
                                />
                                <button
                                    onClick={handleAddHoliday}
                                    disabled={loading}
                                    className="bg-slate-200 text-slate-700 px-3 rounded-md hover:bg-slate-300 disabled:opacity-50"
                                >
                                    <Plus size={16} />
                                </button>
                            </div>

                            {/* Lista de Feriados */}
                            <div className="mt-2 flex flex-wrap gap-2">
                                {holidays.map(h => (
                                    <span key={h} className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                        {h}
                                        <button onClick={() => handleDeleteHoliday(h)} className="hover:text-red-900"><X size={12} /></button>
                                    </span>
                                ))}
                                {holidays.length === 0 && <span className="text-xs text-slate-400 italic">No hay feriados guardados.</span>}
                            </div>
                        </div>
                    </div>

                    {/* Lista Rápida de Tareas */}
                    <div className="border-t border-slate-200 pt-6">
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Lista de Órdenes</h3>
                        <ul className="space-y-2">
                            {tasks.map(task => {
                                const completed = isTaskCompleted(task);
                                const overdue = isTaskOverdue(task);
                                return (
                                    <li key={task.id} className={`flex justify-between items-center p-2 rounded border shadow-sm ${editingTask?.id === task.id ? 'bg-amber-50 border-amber-300' : completed ? 'bg-emerald-50 border-emerald-200' : overdue ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-100'}`}>
                                        <div className="truncate pr-2">
                                            <p className={`text-sm font-medium truncate flex items-center gap-1 ${completed ? 'text-emerald-700' : overdue ? 'text-rose-700' : 'text-slate-700'}`}>
                                                {completed && <span className="text-emerald-500">✓</span>}
                                                {overdue && <span className="text-rose-500">⚠</span>}
                                                {task.name}
                                            </p>
                                            <p className={`text-xs ${completed ? 'text-emerald-500' : overdue ? 'text-rose-500' : 'text-slate-400'}`}>
                                                {task.start} ({task.duration}d) {completed ? '• Finalizado' : overdue ? '• Vencida' : ''}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={() => handleToggleComplete(task)}
                                                className={`transition-colors p-1 ${completed ? 'text-emerald-500 hover:text-slate-400' : 'text-slate-400 hover:text-emerald-500'}`}
                                                title={completed ? 'Marcar como pendiente' : 'Marcar como completado'}
                                            >
                                                <Check size={14} />
                                            </button>
                                            <button
                                                onClick={() => handleOpenComments(task)}
                                                className="text-slate-400 hover:text-indigo-500 transition-colors p-1"
                                                title="Ver comentarios"
                                            >
                                                <MessageSquare size={14} />
                                            </button>
                                            <button
                                                onClick={() => handleEditTask(task)}
                                                className="text-slate-400 hover:text-amber-500 transition-colors p-1"
                                                title="Editar orden"
                                            >
                                                <Pencil size={14} />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteTask(task.id)}
                                                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                                                title="Eliminar orden"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                            {tasks.length === 0 && (
                                <div className="text-sm text-slate-400 italic text-center py-4">
                                    {loading ? 'Cargando datos...' : 'Sin tareas activas.'}
                                </div>
                            )}
                        </ul>
                    </div>

                </aside>

                {/* --- MAIN: GANTT CHART --- */}
                <main className="flex-1 overflow-x-auto overflow-y-auto bg-white relative custom-scrollbar">

                    <div className="min-w-max relative pb-20"> {/* Contenedor ancho */}

                        {/* Header Fechas */}
                        <div className="flex border-b border-slate-200 sticky top-0 bg-white z-20 shadow-sm h-12">
                            <div className="sticky left-0 w-72 bg-white border-r border-slate-200 z-30 flex items-center px-4 font-bold text-xs text-slate-500 uppercase tracking-wider shadow-[4px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                Tarea
                            </div>
                            {dates.map((date, index) => {
                                const isWknd = isWeekend(date);
                                const isHoly = isHoliday(date);
                                return (
                                    <div
                                        key={index}
                                        style={{ width: `${cellWidth}px`, minWidth: `${cellWidth}px` }}
                                        className={`
                      border-r border-slate-100 flex flex-col items-center justify-center text-xs
                      ${isHoly ? 'bg-red-50 text-red-600 font-bold' : isWknd ? 'bg-slate-50 text-slate-400' : 'text-slate-600'}
                    `}
                                    >
                                        <span className="font-bold">{date.getDate()}</span>
                                        <span className="text-[10px] uppercase">{date.toLocaleDateString('es-ES', { weekday: 'short' }).slice(0, 2)}</span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Grid de Fondo (Columnas) */}
                        <div className="absolute top-12 bottom-0 left-72 right-0 flex z-0 pointer-events-none h-full">
                            {dates.map((date, index) => {
                                const isWknd = isWeekend(date);
                                const isHoly = isHoliday(date);
                                return (
                                    <div
                                        key={`grid-${index}`}
                                        style={{ width: `${cellWidth}px`, minWidth: `${cellWidth}px` }}
                                        className={`
                      border-r border-slate-100 h-full
                      ${isHoly ? 'bg-red-50/50' : (isWknd && !showWeekends) ? 'bg-slate-100/50' : ''}
                    `}
                                    />
                                );
                            })}
                        </div>

                        {/* Filas de Tareas */}
                        <div className="relative z-10">
                            {tasks.map(task => {
                                const completed = isTaskCompleted(task);
                                const overdue = isTaskOverdue(task);
                                return (
                                    <div key={task.id} className="flex group hover:bg-indigo-50/30 transition-colors h-12 border-b border-slate-100 relative">

                                        {/* Nombre Tarea (Columna Fija) */}
                                        <div className="sticky left-0 w-72 bg-white/95 backdrop-blur-sm border-r border-slate-200 z-20 flex items-center px-4 text-sm font-medium text-slate-700 truncate shadow-[4px_0_5px_-2px_rgba(0,0,0,0.05)] group-hover:bg-indigo-50/80">
                                            <span className={`w-2 h-2 rounded-full mr-2 ${completed ? 'bg-emerald-500' : overdue ? 'bg-rose-700' : task.priority === 'high' ? 'bg-red-500' : task.priority === 'medium' ? 'bg-amber-500' : 'bg-blue-500'}`}></span>
                                            {task.name}
                                            {completed && <span className="ml-2 text-xs text-emerald-600">✓</span>}
                                            {overdue && <span className="ml-2 text-xs text-rose-600">⚠ Vencida</span>}
                                        </div>

                                        {/* Barra Gantt */}
                                        <div className="relative flex-1 h-12">
                                            <div
                                                className={`absolute top-2.5 h-7 rounded-md shadow-sm border border-white/20 flex items-center px-2 text-xs text-white font-medium whitespace-nowrap overflow-hidden transition-all duration-300 cursor-pointer ${getPriorityColor(task.priority, completed, overdue)}`}
                                                style={getTaskStyle(task)}
                                                title={`Clic para editar | Inicio: ${task.start} | Duración: ${task.duration} días${completed ? ' | ✓ Finalizado' : overdue ? ' | ⚠ Vencida' : ''}`}
                                                onClick={() => handleEditTask(task)}
                                            >
                                                {task.duration * cellWidth > 40 && (
                                                    <span className="drop-shadow-md">{completed ? '✓' : overdue ? '⚠' : `${task.duration}d`}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}

                            {tasks.length === 0 && !loading && (
                                <div className="p-10 text-center text-slate-400">
                                    <p>La base de datos está vacía. Agrega tu primera orden.</p>
                                </div>
                            )}
                        </div>

                        {/* Línea de "Hoy" */}
                        {(() => {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);

                            const startDate = dates[0];
                            const diffTime = today.getTime() - startDate.getTime();
                            const diffDays = diffTime / (1000 * 60 * 60 * 24);

                            const leftOffset = 288;
                            const position = leftOffset + (diffDays * cellWidth);

                            if (diffDays >= 0 && diffDays < daysToRender) {
                                return (
                                    <div
                                        className="absolute top-0 bottom-0 border-l-2 border-indigo-500 border-dashed z-40 pointer-events-none opacity-50"
                                        style={{ left: `${position}px` }}
                                    >
                                        <div className="bg-indigo-500 text-white text-[9px] px-1 py-0.5 rounded absolute top-0 -left-6">HOY</div>
                                    </div>
                                )
                            }
                        })()}

                    </div>
                </main>
            </div>

            <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          height: 10px;
          width: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>

            {/* Modal de Comentarios */}
            {commentsModalTask && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col">
                        {/* Header del Modal */}
                        <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                    <MessageSquare className="w-5 h-5 text-indigo-600" />
                                    Comentarios
                                </h2>
                                <p className="text-sm text-slate-500 truncate">{commentsModalTask.name}</p>
                            </div>
                            <button
                                onClick={handleCloseComments}
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Lista de Comentarios */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {loadingComments ? (
                                <div className="text-center py-8 text-slate-400">
                                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                                    Cargando comentarios...
                                </div>
                            ) : taskComments.length === 0 ? (
                                <div className="text-center py-8 text-slate-400">
                                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <p>No hay comentarios aún.</p>
                                    <p className="text-xs">Sé el primero en agregar uno.</p>
                                </div>
                            ) : (
                                taskComments.map(comment => (
                                    <div key={comment.id} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                        <div className="flex justify-between items-start gap-2">
                                            <p className="text-sm text-slate-700 flex-1 whitespace-pre-wrap">{comment.comment}</p>
                                            <button
                                                onClick={() => handleDeleteComment(comment.id)}
                                                className="text-slate-400 hover:text-red-500 transition-colors p-1 flex-shrink-0"
                                                title="Eliminar comentario"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-2">
                                            {new Date(comment.created_at).toLocaleDateString('es-CL', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Input para nuevo comentario */}
                        <div className="p-4 border-t border-slate-200">
                            <div className="flex gap-2">
                                <textarea
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    placeholder="Escribe un comentario..."
                                    rows={2}
                                    className="flex-1 text-sm border-slate-300 rounded-lg shadow-sm p-2 border resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleAddComment();
                                        }
                                    }}
                                />
                                <button
                                    onClick={handleAddComment}
                                    disabled={!newComment.trim()}
                                    className="px-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    <Send size={16} />
                                </button>
                            </div>
                            <p className="text-xs text-slate-400 mt-2">Presiona Enter para enviar, Shift+Enter para nueva línea</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GanttPlanner;