/* Configuración de la base de datos (Supabase).
   La URL y la llave "anon public" se copian de Supabase → Project Settings → API.
   Esta llave es pública por diseño: los datos quedan protegidos por el login y las reglas de la base (supabase/schema.sql).
   NUNCA pongas aquí la llave "service_role". */
window.APP_CONFIG = {
  supabaseUrl: 'https://TU-PROYECTO.supabase.co',
  supabaseAnonKey: 'PEGA-AQUI-LA-LLAVE-ANON-PUBLIC',
};
