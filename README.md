# Normalizador de labores · Palmas de Tumaco (SAP IM · TCO6)

Web para normalizar los cargues de Aplicadores, Mantenimiento, Sanidad, Otros destajos y Cosecha y generar los TXSTA/TXTA y PLQU de SAP Commissions.

- **Publicación:** GitHub Pages. Cada cambio subido a la rama `main` se publica solo, en 1 a 2 minutos. Quien tenga la página abierta ve el aviso **"Hay una versión nueva · Actualizar"**.
- **Login y datos:** Supabase. Solo entran los correos autorizados en la tabla `colaboradores`.
- **Histórico:** el botón **🕘 Histórico** tiene dos pestañas:
  - *Corridas y descargas:* cada TXSTA/TXTA/PLQU descargado, con quién, cuándo y el archivo de entrada. Ahí puedes volver a descargar los archivos o **↺ Retomar** la corrida.
  - *Registros web de otros destajos:* todos los registros (pendientes, cargados a SAP y eliminados), con **✎ Editar**, **↺ Retomar/Restaurar** y **Cambios** (quién cambió qué y cuándo). Nada se borra: los eliminados quedan marcados.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | El normalizador |
| `app.js` | Login, guardado en la base, histórico y aviso de versión nueva |
| `config.js` | URL y llave pública de Supabase (se llena una vez) |
| `supabase/schema.sql` | Tablas, permisos e historial (se ejecuta una vez en Supabase) |
| `.github/workflows/pages.yml` | Publicación automática en GitHub Pages |

## Puesta en marcha (una sola vez)

### 1. Supabase (base de datos y login)
1. Entra a https://supabase.com, crea una cuenta y un proyecto nuevo (región: São Paulo o la más cercana). Guarda la contraseña de la base.
2. **SQL Editor → New query**: pega todo `supabase/schema.sql` y dale **Run**.
3. En la misma consulta, agrega tu correo como primer colaborador:
   ```sql
   insert into public.colaboradores (email, nombre) values ('tu-correo@empresa.com', 'Tu nombre');
   ```
4. **Authentication → Sign In / Providers → Email**: deja activo *Email*, **desactiva "Allow new users to sign up"** (nadie se registra solo).
5. **Authentication → URL Configuration**: en *Site URL* pon la dirección de GitHub Pages (paso 2), por ejemplo `https://TU-USUARIO.github.io/normalizador-palmas/`, y agrégala también en *Redirect URLs*.
6. **Project Settings → API Keys**: copia la **Project URL** y la llave **publishable** (sb_publishable_…) y pégalas en `config.js`. Nunca uses una llave secreta (`sb_secret_…` o `service_role`).

### 2. GitHub (publicación)
1. En github.com crea un repositorio **público** vacío llamado `normalizador-palmas` (sin README).
2. Sube esta carpeta (ver "Subir cambios").
3. En el repositorio: **Settings → Pages → Source: GitHub Actions**.
4. En la pestaña **Actions** verás "Publicar en GitHub Pages". Cuando termine, la web queda en `https://TU-USUARIO.github.io/normalizador-palmas/`.

### 3. Dar acceso a un colaborador
1. Supabase → **Table Editor → colaboradores → Insert row**: correo, cédula, nombre, cargo y rol (SUPER ADMINISTRADOR, ADMINISTRADOR, INGENIERIA DE DATOS o ANALISTAS DE DATOS).
2. Supabase → **Authentication → Users → Add user → Create new user**: el mismo correo, la contraseña inicial y marca **Auto Confirm User**. (La opción *Send invitation* solo funciona si se configura un servidor de correo propio en *Authentication → Emails → SMTP*.)
3. Cada colaborador puede cambiar su contraseña desde la pantalla de ingreso con *¿Olvidaste tu contraseña?* (también requiere el servidor de correo).
3. Para quitar el acceso: en `colaboradores` pon `activo = false`.

## Subir cambios (actualizar la web)
Desde esta carpeta, en PowerShell:
```powershell
git add -A
git commit -m "Describe el cambio"
git push
```
GitHub publica sola la versión nueva y los usuarios ven el aviso para actualizar.

## Qué se guarda en la base
- **personal:** base de cédulas, nombres y labor. En *Otros destajos* al escribir el nombre (o iniciales) sale la lista de coincidencias y al elegir se llenan cédula y labor; al escribir la cédula se llenan nombre y labor. Si la cédula no existe sale un aviso con el botón **➕ Agregar a la base**.
- **otros_destajos:** cada registro web (fecha, cédula, labor, código, valor, unidad, clave, descripción), con estado *pendiente* o *cargado a SAP*, quién lo creó y quién lo modificó por última vez.
- **corridas:** cada descarga de TXSTA/TXTA/PLQU con su contenido y el archivo Excel de entrada (en el bucket privado `cargues`).
- **historial:** cada creación o cambio, con los valores de antes y después, quién y cuándo.

La llave de `config.js` es pública: los datos quedan protegidos por el login y por los permisos de la base (solo colaboradores activos, y nadie puede borrar).


## Arrendamiento y Descuentos

- **Arrendamiento** (`ET_TCO_ARRENDAMIENTO`): una línea por persona y equipo con los días de uso. `PRODUCTID` = código (MS = MAQUINA STIHL CORTADORA DE PALMA), `VALUE` = días (quantity), GA8 = DIAS, GA9 = código. SAP paga días × valor día de `LT_ARRENDAMIENTO_VALOR_UNITARIO` (MS ≈ 9.980, tentativo; la tarifa de la web es solo para el estimado, en `TIPOS_ARR`).
- **Descuentos** (`ET_TCO_DESCUENTOS`): una línea por artículo con valor total y número de cuotas quincenales. Se genera una transacción por cuota desde la quincena de la fecha de entrega (21 del mes anterior al 5 = Q1; 6 al 20 = Q2), con `COMPENSATIONDATE` = fecha inicial del corte. Llave `72_2_D<AAMMDDHHMMSS de creación>_<ARTÍCULO>_C<cuota>`: un descuento nuevo nunca reemplaza a otro; volver a montar el mismo archivo sí.
- Los registros web de las dos quedan en la tabla `otros_destajos` (columna `estructura`, y `cuotas` para descuentos). Los artículos están en la tabla `articulos` y se agregan desde la web.
