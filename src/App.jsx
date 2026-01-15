import React from 'react';
import GanttPlanner from './GanttPlanner.jsx';
import { createClient } from '@supabase/supabase-js';

// ============================================
// CONFIGURACIÓN DE SUPABASE
// ============================================

const supabaseUrl = 'https://ugyervduoaksjzwkhfps.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVneWVydmR1b2Frc2p6d2toZnBzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcwMDE1MDMsImV4cCI6MjA3MjU3NzUwM30.SrTFIdfQLnS2hy0ixWnWTN03aTuEdnHOfmSyUQFU_DA';

// Crear cliente de Supabase
const supabase = createClient(supabaseUrl, supabaseAnonKey);

function App() {
    // Pasar el cliente como prop
    return <GanttPlanner supabaseClient={supabase} />;
}

export default App;
