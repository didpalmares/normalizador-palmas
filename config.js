/* Configuración de la base de datos (Supabase).
   La URL y la llave pública (publishable) se copian de Supabase → Project Settings → API Keys.
   Esta llave es pública por diseño: los datos quedan protegidos por el login y las reglas de la base (supabase/schema.sql).
   NUNCA pongas aquí una llave secreta (sb_secret_ / service_role). */
window.APP_CONFIG = {
  supabaseUrl: 'https://jgvsbsrnavdljmdnkekd.supabase.co',
  supabaseAnonKey: 'sb_publishable_Gw3TBG9tUAJrQ9yfPB5hYQ_0RKRTlMI',
};
