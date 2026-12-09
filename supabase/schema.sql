-- =====================================================================
-- Normalizador de labores · base de datos (Supabase)
-- Ejecutar UNA vez en Supabase → SQL Editor → New query → Run.
-- Crea: colaboradores autorizados, registros web de otros destajos,
-- corridas (descargas TXSTA/TXTA/PLQU con su archivo de entrada),
-- historial de cambios y el bucket privado "cargues".
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Colaboradores autorizados ----------
-- Solo los correos de esta tabla (activos) pueden leer y escribir.
create table if not exists public.colaboradores (
  email   text primary key,
  nombre  text,
  activo  boolean not null default true,
  creado_en timestamptz not null default now()
);

create or replace function public.es_colaborador()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.colaboradores
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) and activo
  );
$$;
grant execute on function public.es_colaborador() to authenticated;

-- ---------- Registros web de otros destajos ----------
create table if not exists public.otros_destajos (
  id          uuid primary key default gen_random_uuid(),
  fecha       date not null,
  cc          bigint not null,
  nombre      text,
  labor       text not null,
  cod         text not null,                       -- DPN, DPH5, DPH7, DPHAAP
  valor       numeric(14,2) not null,
  unidad      text not null default 'COP',         -- COP, HORAS, DIAS, HECTAREAS
  clave       text,                                -- clave de la LT (DPH5, DPH7 o criterio)
  descripcion text,
  concepto    text,
  estado      text not null default 'pendiente' check (estado in ('pendiente', 'exportado')),
  eliminado   boolean not null default false,
  corrida_id  uuid,
  creado_por      uuid default auth.uid(),
  creado_email    text default (auth.jwt() ->> 'email'),
  creado_en       timestamptz not null default now(),
  modificado_por  uuid,
  modificado_email text,
  modificado_en   timestamptz not null default now()
);
create index if not exists otros_destajos_estado_idx on public.otros_destajos (estado, eliminado);
create index if not exists otros_destajos_cc_idx on public.otros_destajos (cc, fecha);

-- ---------- Corridas: cada descarga de TXSTA/TXTA o PLQU ----------
create table if not exists public.corridas (
  id             uuid primary key default gen_random_uuid(),
  labor          text not null,
  nombre_labor   text,
  tipo           text not null,                    -- TXSTA (incluye TXTA) o PLQU
  archivo_nombre text,
  archivo_ruta   text,                             -- ruta en el bucket "cargues"
  base           text,
  stamp          text,
  n              integer default 0,
  nombres        text[],
  txsta          text,
  txta           text,
  plqu           text,
  registros_web  integer default 0,
  creado_por     uuid default auth.uid(),
  creado_email   text default (auth.jwt() ->> 'email'),
  creado_en      timestamptz not null default now()
);
create index if not exists corridas_fecha_idx on public.corridas (creado_en desc);

-- ---------- Historial de cambios ----------
create table if not exists public.historial (
  id          bigint generated always as identity primary key,
  tabla       text not null,
  registro_id uuid,
  accion      text not null,                       -- INSERT, UPDATE
  antes       jsonb,
  despues     jsonb,
  usuario     uuid default auth.uid(),
  email       text default (auth.jwt() ->> 'email'),
  fecha       timestamptz not null default now()
);
create index if not exists historial_registro_idx on public.historial (tabla, registro_id, fecha);

-- Quién y cuándo modificó
create or replace function public.marcar_modificado()
returns trigger language plpgsql as $$
begin
  new.modificado_por := auth.uid();
  new.modificado_email := auth.jwt() ->> 'email';
  new.modificado_en := now();
  new.creado_por := old.creado_por; new.creado_email := old.creado_email; new.creado_en := old.creado_en;
  return new;
end $$;
drop trigger if exists otros_destajos_modificado on public.otros_destajos;
create trigger otros_destajos_modificado before update on public.otros_destajos
  for each row execute function public.marcar_modificado();

-- Copia de cada cambio en el historial (los textos grandes de las corridas no se copian)
create or replace function public.guardar_historial()
returns trigger language plpgsql security definer set search_path = public as $$
declare a jsonb; d jsonb;
begin
  a := case when tg_op = 'INSERT' then null else to_jsonb(old) - 'txsta' - 'txta' - 'plqu' end;
  d := to_jsonb(new) - 'txsta' - 'txta' - 'plqu';
  insert into public.historial (tabla, registro_id, accion, antes, despues)
  values (tg_table_name, new.id, tg_op, a, d);
  return new;
end $$;
drop trigger if exists otros_destajos_historial on public.otros_destajos;
create trigger otros_destajos_historial after insert or update on public.otros_destajos
  for each row execute function public.guardar_historial();
drop trigger if exists corridas_historial on public.corridas;
create trigger corridas_historial after insert on public.corridas
  for each row execute function public.guardar_historial();

-- ---------- Permisos (RLS): solo colaboradores; nadie borra (borrado lógico) ----------
alter table public.colaboradores  enable row level security;
alter table public.otros_destajos enable row level security;
alter table public.corridas       enable row level security;
alter table public.historial      enable row level security;

drop policy if exists colab_lee on public.colaboradores;
create policy colab_lee on public.colaboradores for select to authenticated using (public.es_colaborador());

drop policy if exists od_lee on public.otros_destajos;
drop policy if exists od_crea on public.otros_destajos;
drop policy if exists od_edita on public.otros_destajos;
create policy od_lee   on public.otros_destajos for select to authenticated using (public.es_colaborador());
create policy od_crea  on public.otros_destajos for insert to authenticated with check (public.es_colaborador());
create policy od_edita on public.otros_destajos for update to authenticated using (public.es_colaborador()) with check (public.es_colaborador());

drop policy if exists co_lee on public.corridas;
drop policy if exists co_crea on public.corridas;
create policy co_lee  on public.corridas for select to authenticated using (public.es_colaborador());
create policy co_crea on public.corridas for insert to authenticated with check (public.es_colaborador());

drop policy if exists hi_lee on public.historial;
create policy hi_lee on public.historial for select to authenticated using (public.es_colaborador());

-- Acceso de la API a las tablas (solo usuarios con sesión; las reglas RLS de arriba deciden qué filas)
grant usage on schema public to authenticated;
grant select on public.colaboradores to authenticated;
grant select, insert, update on public.otros_destajos to authenticated;
grant select, insert on public.corridas to authenticated;
grant select on public.historial to authenticated;
revoke all on public.colaboradores, public.otros_destajos, public.corridas, public.historial from anon;

-- ---------- Archivos de entrada (bucket privado) ----------
insert into storage.buckets (id, name, public) values ('cargues', 'cargues', false)
on conflict (id) do nothing;
drop policy if exists cargues_lee on storage.objects;
drop policy if exists cargues_sube on storage.objects;
create policy cargues_lee  on storage.objects for select to authenticated using (bucket_id = 'cargues' and public.es_colaborador());
create policy cargues_sube on storage.objects for insert to authenticated with check (bucket_id = 'cargues' and public.es_colaborador());

-- ---------- Tiempo real: ver al instante lo que registran otros ----------
do $$ begin
  alter publication supabase_realtime add table public.otros_destajos;
exception when duplicate_object then null; end $$;

-- ---------- Primer colaborador (cambia el correo por el tuyo) ----------
-- insert into public.colaboradores (email, nombre) values ('tu-correo@empresa.com', 'Tu nombre');

-- ---------- Roles de colaboradores (2026-12-09) ----------
alter table public.colaboradores add column if not exists cedula text, add column if not exists cargo text, add column if not exists rol text not null default 'ANALISTAS DE DATOS';
alter table public.colaboradores drop constraint if exists colaboradores_rol_chk;
alter table public.colaboradores add constraint colaboradores_rol_chk check (rol in ('SUPER ADMINISTRADOR','ADMINISTRADOR','INGENIERIA DE DATOS','ANALISTAS DE DATOS'));

-- ---------- Personal (base de cédulas, nombres y labor) ----------
create table if not exists public.personal (
  id          uuid not null unique default gen_random_uuid(),
  cedula      text primary key check (cedula ~ '^[0-9]{5,12}$'),
  nombre      text not null,
  labor       text not null,
  activo      boolean not null default true,
  creado_por      uuid default auth.uid(),
  creado_email    text default (auth.jwt() ->> 'email'),
  creado_en       timestamptz not null default now(),
  modificado_por  uuid,
  modificado_email text,
  modificado_en   timestamptz not null default now()
);
alter table public.personal enable row level security;
drop policy if exists per_lee on public.personal;
drop policy if exists per_crea on public.personal;
drop policy if exists per_edita on public.personal;
create policy per_lee   on public.personal for select to authenticated using (public.es_colaborador());
create policy per_crea  on public.personal for insert to authenticated with check (public.es_colaborador());
create policy per_edita on public.personal for update to authenticated using (public.es_colaborador()) with check (public.es_colaborador());
grant select, insert, update on public.personal to authenticated;
revoke all on public.personal from anon;
drop trigger if exists personal_modificado on public.personal;
create trigger personal_modificado before update on public.personal for each row execute function public.marcar_modificado();
drop trigger if exists personal_historial on public.personal;
create trigger personal_historial after insert or update on public.personal for each row execute function public.guardar_historial();

-- ---------- Arrendamiento y Descuentos (registros web en la misma tabla) ----------
-- estructura: otros (ET_OTROS_DESTAJOS) · arrendamiento (ET_TCO_ARRENDAMIENTO) · descuentos (ET_TCO_DESCUENTOS)
-- Arrendamiento: cod = MS…, valor = días, unidad DIAS, clave = código de la LT.
-- Descuentos: cod = artículo, valor = valor total, cuotas = quincenas diferidas, clave = marca de creación (AAMMDDHHMMSS, va en la llave).
alter table public.otros_destajos add column if not exists estructura text not null default 'otros';
alter table public.otros_destajos add column if not exists cuotas int;
alter table public.otros_destajos drop constraint if exists otros_destajos_estructura_chk;
alter table public.otros_destajos add constraint otros_destajos_estructura_chk check (estructura in ('otros','arrendamiento','descuentos'));

-- ---------- Artículos para descuentos (PRODUCTID = código, PRODUCTNAME = nombre) ----------
create table if not exists public.articulos (
  id          uuid not null unique default gen_random_uuid(),
  codigo      text primary key check (codigo ~ '^[A-Z0-9]{2,10}$'),
  nombre      text not null,
  activo      boolean not null default true,
  creado_por      uuid default auth.uid(),
  creado_email    text default (auth.jwt() ->> 'email'),
  creado_en       timestamptz not null default now(),
  modificado_por  uuid,
  modificado_email text,
  modificado_en   timestamptz not null default now()
);
alter table public.articulos enable row level security;
drop policy if exists art_lee on public.articulos;
drop policy if exists art_crea on public.articulos;
drop policy if exists art_edita on public.articulos;
create policy art_lee   on public.articulos for select to authenticated using (public.es_colaborador());
create policy art_crea  on public.articulos for insert to authenticated with check (public.es_colaborador());
create policy art_edita on public.articulos for update to authenticated using (public.es_colaborador()) with check (public.es_colaborador());
grant select, insert, update on public.articulos to authenticated;
revoke all on public.articulos from anon;
drop trigger if exists articulos_modificado on public.articulos;
create trigger articulos_modificado before update on public.articulos for each row execute function public.marcar_modificado();
drop trigger if exists articulos_historial on public.articulos;
create trigger articulos_historial after insert or update on public.articulos for each row execute function public.guardar_historial();
insert into public.articulos (codigo, nombre) values
  ('MAC','MACHETE'),('PLI','PIEDRA LIMA'),('FMA','FUNDA DE MACHETE'),('PEI','PEINILLA'),('CHU','CHUZO'),('ROD','RODAMIENTO'),('TEX','TEXTIL')
on conflict (codigo) do nothing;
do $$ begin
  alter publication supabase_realtime add table public.articulos;
exception when others then null; end $$;
