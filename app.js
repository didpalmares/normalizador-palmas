/* Normalizador de labores · capa de nube
   Login de colaboradores, registros web compartidos, histórico de corridas y de cambios (Supabase),
   y aviso de versión nueva publicada en GitHub Pages. */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const CFG = window.APP_CONFIG || {};
const VERSION = window.APP_VERSION || '';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 0) => Number(n || 0).toLocaleString('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d });
const fechaHora = s => s ? new Date(s).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) : '';
const aviso = msg => { const t = $('toast'); if (!t) return alert(msg); t.textContent = msg; t.hidden = false; clearTimeout(aviso._t); aviso._t = setTimeout(() => t.hidden = true, 4500); };

/* ---------- estilos de la capa ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#nbLogin{position:fixed;inset:0;z-index:9999;display:grid;grid-template-columns:1.15fr 1fr;background:#f4f7f5;font-family:inherit;overflow:auto}
#nbLogin .lg-side{position:relative;overflow:hidden;color:#fff;padding:48px 56px;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(1200px 600px at 10% 0%,#1d6b4f 0%,transparent 60%),linear-gradient(160deg,#0d3b2c 0%,#12503b 45%,#1F4E78 100%)}
#nbLogin .lg-side svg.palm{position:absolute;right:-40px;bottom:-30px;width:520px;opacity:.13;pointer-events:none}
#nbLogin .lg-brand{display:flex;align-items:center;gap:14px;position:relative}
#nbLogin .lg-brand .chip{background:#fff;border-radius:14px;padding:10px 14px;box-shadow:0 8px 24px rgba(0,0,0,.18)}
#nbLogin .lg-brand img{height:46px;display:block}
#nbLogin .lg-hero{position:relative;max-width:520px}
#nbLogin .lg-kicker{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a7e3c4;font-weight:700}
#nbLogin .lg-hero h1{font-size:34px;line-height:1.1;margin:10px 0 14px;font-weight:800}
#nbLogin .lg-hero p{color:#d6e9df;font-size:15px;line-height:1.55;margin:0 0 22px}
#nbLogin .lg-labs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:22px}
#nbLogin .lg-labs span{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:600}
#nbLogin .lg-feat{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
#nbLogin .lg-feat div{background:rgba(0,0,0,.16);border-radius:12px;padding:12px}
#nbLogin .lg-feat b{display:block;font-size:13px;margin-bottom:3px}#nbLogin .lg-feat small{color:#cfe3d8;font-size:12px;line-height:1.4}
#nbLogin .lg-foot{position:relative;font-size:12px;color:#b9d4c6}
#nbLogin .lg-main{display:flex;align-items:center;justify-content:center;padding:32px 20px}
#nbLogin form{background:#fff;border-radius:18px;padding:34px 32px;width:100%;max-width:400px;box-shadow:0 24px 60px rgba(15,59,46,.14);border:1px solid #e3ece7}
#nbLogin .lg-brand .x{font-size:22px;color:#a7e3c4;font-weight:300}#nbLogin .lg-brand .sap img{height:34px}
#nbLogin .lg-minis{display:none;align-items:center;justify-content:center;gap:16px;margin-bottom:16px}#nbLogin .lg-mini{height:38px}
#nbLogin h2{margin:0 0 6px;font-size:23px;color:#0f3b2e;font-weight:800}#nbLogin p{margin:0 0 20px;color:#5b6b64;font-size:13.5px}
#nbLogin label{display:block;font-size:12px;font-weight:700;margin:12px 0 5px;color:#2f3e38}
#nbLogin input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cfdcd5;border-radius:10px;font:inherit;background:#fbfdfc;transition:border-color .15s,box-shadow .15s}
#nbLogin input:focus{outline:none;border-color:#1d6b4f;box-shadow:0 0 0 3px rgba(29,107,79,.15)}
#nbLogin button{width:100%;margin-top:20px;padding:12px;border:0;border-radius:10px;background:linear-gradient(135deg,#1d6b4f,#1F4E78);color:#fff;font-weight:700;cursor:pointer;font:inherit;font-weight:700;box-shadow:0 8px 20px rgba(29,107,79,.25)}
#nbLogin button:hover{filter:brightness(1.07)}
#nbLogin .lnk{background:none;box-shadow:none;color:#1d6b4f;margin-top:10px;padding:4px;font-weight:600}
#nbLogin .err{color:#b91c1c;font-size:12.5px;margin-top:12px;min-height:16px;text-align:center}
#nbLogin .lg-sec{display:flex;align-items:center;gap:6px;justify-content:center;margin-top:14px;font-size:11.5px;color:#7a8a83}
@media (max-width:860px){#nbLogin{grid-template-columns:1fr}#nbLogin .lg-side{display:none}#nbLogin .lg-minis{display:flex}}
#nbBar{position:sticky;top:0;z-index:50;display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap;padding:6px 14px;background:#0f3b2e;color:#e2e8f0;font-size:12px}
#nbBar button{background:#ffffff1a;color:#fff;border:1px solid #ffffff40;border-radius:6px;padding:4px 10px;cursor:pointer;font:inherit}
#nbBar .estado{margin-right:auto;opacity:.85}
#nbNueva{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9998;background:#1F4E78;color:#fff;padding:10px 16px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:13px}
#nbNueva button{margin-left:10px;background:#fff;color:#1F4E78;border:0;border-radius:6px;padding:5px 10px;font-weight:600;cursor:pointer}
#nbHist{position:fixed;inset:0;z-index:9990;background:rgba(15,23,42,.55);display:flex;justify-content:center;align-items:flex-start;padding:24px 12px;overflow:auto}
#nbHist .box{background:#fff;border-radius:12px;width:100%;max-width:1250px;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,.3)}
#nbHist .top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#nbHist h2{margin:0;font-size:19px;color:#1F4E78;margin-right:auto}
#nbHist .tabs button{border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;padding:5px 12px;cursor:pointer;font:inherit}
#nbHist .tabs button.on{background:#1F4E78;color:#fff;border-color:#1F4E78}
#nbHist .fil{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#nbHist .fil input,#nbHist .fil select{padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font:inherit}
#nbHist table{width:100%;border-collapse:collapse;font-size:12.5px}#nbHist th,#nbHist td{border-bottom:1px solid #e2e8f0;padding:5px 6px;text-align:left;vertical-align:top}
#nbHist th{background:#f1f5f9;position:sticky;top:0}#nbHist td.n{text-align:right}
#nbHist .acc button{font-size:11.5px;margin:1px;padding:3px 7px;border:1px solid #cbd5e1;background:#fff;border-radius:5px;cursor:pointer}
#nbHist .chip{display:inline-block;padding:1px 7px;border-radius:9px;font-size:11px;background:#e2e8f0}
#nbHist .chip.pendiente{background:#fef3c7}#nbHist .chip.exportado{background:#dcfce7}#nbHist .chip.eliminado{background:#fee2e2}
#nbHist .cambios{background:#f8fafc;font-family:Consolas,monospace;font-size:11.5px;white-space:pre-wrap}
</style>`);

/* ---------- aviso de versión nueva (GitHub Pages) ---------- */
async function revisarVersion() {
  if (!VERSION || VERSION.startsWith('__')) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = (await r.json()).version;
    if (v && v !== VERSION && !$('nbNueva')) {
      document.body.insertAdjacentHTML('beforeend', `<div id="nbNueva">Hay una versión nueva del normalizador.<button type="button">Actualizar</button></div>`);
      $('nbNueva').querySelector('button').onclick = () => location.replace(location.pathname + '?v=' + encodeURIComponent(v) + location.hash);
    }
  } catch (e) {}
}
revisarVersion(); setInterval(revisarVersion, 5 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) revisarVersion(); });

/* ---------- sin configuración: modo local ---------- */
if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || CFG.supabaseUrl.includes('TU-PROYECTO')) {
  document.body.insertAdjacentHTML('afterbegin', `<div id="nbBar"><span class="estado">⚠ Modo local: falta configurar la base de datos (config.js). Los registros solo se guardan en este navegador.</span></div>`);
  throw new Error('Sin configuración de Supabase: modo local');
}

const sb = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
let USUARIO = null;

/* ---------- login ---------- */
function pantallaLogin(modo = 'entrar', msg = '') {
  $('nbLogin')?.remove();
  const titulos = { entrar: ['Ingresar', 'Normalizador de labores a SAP Incentive Management (IM). Ingresa con tu correo y contraseña de colaborador.'], olvido: ['Recuperar contraseña', 'Te enviamos un enlace a tu correo para crear una contraseña nueva.'], nueva: ['Crea tu contraseña', 'Escribe la contraseña con la que vas a ingresar.'] };
  const [t, s] = titulos[modo];
  const logo = document.querySelector('img[alt="Palmas de Tumaco"]')?.src || '';
  const logoSap = document.querySelector('img[alt="SAP"]')?.src || '';
  const palma = `<svg class="palm" viewBox="0 0 400 420" aria-hidden="true"><g fill="#fff"><path d="M196 420c4-110 2-190 10-250h10c6 60 4 140 8 250z"/><path d="M210 170c-40-60-110-80-180-60 70-10 130 20 170 70zM212 168c30-70 100-110 180-100-80 0-140 40-170 105zM208 172c-60-20-130 10-170 70 50-50 110-70 166-60zM214 170c60-30 130-10 176 50-56-40-116-56-172-40zM210 166c-10-60-50-110-100-130 40 30 70 80 90 135zM212 166c20-60 70-100 130-110-50 20-95 60-120 115z"/></g></svg>`;
  document.body.insertAdjacentHTML('beforeend', `<div id="nbLogin">
    <aside class="lg-side">${palma}
      <div class="lg-brand">${logo ? `<div class="chip"><img src="${logo}" alt="Palmas de Tumaco"></div>` : ''}${logoSap ? `<span class="x">×</span><div class="chip sap"><img src="${logoSap}" alt="SAP"></div>` : ''}</div>
      <div class="lg-hero">
        <div class="lg-kicker">Palmas de Tumaco · TCO6</div>
        <h1>Normalizador de labores a SAP Incentive Management (IM)</h1>
        <p>Sube el cargue de campo, valida y obtén en segundos el normalizado, los TXSTA/TXTA y el PLQU listos para SAP.</p>
        <div class="lg-labs"><span>Aplicadores</span><span>Mantenimiento</span><span>Sanidad</span><span>Otros destajos</span><span>Cosecha</span></div>
        <div class="lg-feat">
          <div><b>Valida</b><small>Horas, traslapes, lotes y llaves 72_2</small></div>
          <div><b>Exporta</b><small>TXSTA, TXTA y PLQU con formato SAP</small></div>
          <div><b>Histórico</b><small>Edita o retoma cualquier registro</small></div>
        </div>
      </div>
      <div class="lg-foot">Palmas de Tumaco · Ingeniería de Datos</div>
    </aside>
    <main class="lg-main"><form autocomplete="on">
    <div class="lg-minis">${logo ? `<img class="lg-mini" src="${logo}" alt="Palmas de Tumaco">` : ''}${logoSap ? `<img class="lg-mini" src="${logoSap}" alt="SAP">` : ''}</div>
    <h2>${t}</h2><p>${s}</p>
    ${modo !== 'nueva' ? `<label for="nbEmail">Correo</label><input id="nbEmail" type="email" autocomplete="username" required>` : ''}
    ${modo !== 'olvido' ? `<label for="nbPass">Contraseña</label><input id="nbPass" type="password" autocomplete="${modo === 'nueva' ? 'new-password' : 'current-password'}" minlength="8" required>` : ''}
    ${modo === 'nueva' ? `<label for="nbPass2">Repite la contraseña</label><input id="nbPass2" type="password" autocomplete="new-password" minlength="8" required>` : ''}
    <button type="submit">${modo === 'entrar' ? 'Ingresar' : modo === 'olvido' ? 'Enviar enlace' : 'Guardar contraseña'}</button>
    ${modo === 'entrar' ? `<button type="button" class="lnk" id="nbOlvido">¿Olvidaste tu contraseña?</button>` : modo === 'olvido' ? `<button type="button" class="lnk" id="nbVolver">Volver</button>` : ''}
    <div class="err" id="nbErr">${esc(msg)}</div>
    <div class="lg-sec">🔒 Acceso solo para colaboradores autorizados</div></form></main></div>`);
  const f = $('nbLogin').querySelector('form'), err = $('nbErr');
  $('nbOlvido') && ($('nbOlvido').onclick = () => pantallaLogin('olvido'));
  $('nbVolver') && ($('nbVolver').onclick = () => pantallaLogin('entrar'));
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = 'Un momento…'; err.style.color = '#475569';
    const fallo = m => { err.textContent = m; err.style.color = '#b91c1c'; };
    if (modo === 'entrar') {
      const { error } = await sb.auth.signInWithPassword({ email: $('nbEmail').value.trim(), password: $('nbPass').value });
      if (error) return fallo(error.message.includes('Invalid') ? 'Correo o contraseña incorrectos.' : error.message);
    } else if (modo === 'olvido') {
      const { error } = await sb.auth.resetPasswordForEmail($('nbEmail').value.trim(), { redirectTo: location.origin + location.pathname });
      if (error) return fallo(error.message);
      err.style.color = '#15803d'; err.textContent = 'Listo: revisa tu correo y abre el enlace.';
    } else {
      if ($('nbPass').value !== $('nbPass2').value) return fallo('Las contraseñas no coinciden.');
      const { error } = await sb.auth.updateUser({ password: $('nbPass').value });
      if (error) return fallo(error.message);
      history.replaceState(null, '', location.pathname);
      $('nbLogin').remove(); aviso('Contraseña guardada.');
    }
  };
}
const hashTipo = new URLSearchParams(location.hash.slice(1)).get('type');
sb.auth.onAuthStateChange((ev, session) => {
  if (ev === 'PASSWORD_RECOVERY') { pantallaLogin('nueva'); return; }
  // Diferido: no se deben hacer otras llamadas a Supabase dentro de este callback
  if (session?.user) { if (!USUARIO || USUARIO.id !== session.user.id) { USUARIO = session.user; setTimeout(() => entrar(session.user), 0); } }
  else if (ev === 'SIGNED_OUT' || ev === 'INITIAL_SESSION') setTimeout(salirUI, 0);
});

function salirUI() { USUARIO = null; $('nbBar')?.remove(); $('nbHist')?.remove(); pantallaLogin('entrar'); }

async function entrar(user) {
  USUARIO = user;
  const { data: ok, error } = await sb.rpc('es_colaborador');
  if (error || !ok) { await sb.auth.signOut(); pantallaLogin('entrar', 'Tu correo no está autorizado como colaborador. Pide acceso al administrador.'); return; }
  if (hashTipo === 'invite' || hashTipo === 'recovery') pantallaLogin('nueva'); else $('nbLogin')?.remove();
  $('nbBar')?.remove();
  document.body.insertAdjacentHTML('afterbegin', `<div id="nbBar"><span class="estado" id="nbEstado">Conectado</span><span>👤 ${esc(user.email)}</span><button type="button" id="nbBHist">🕘 Histórico</button><button type="button" id="nbSalir">Salir</button></div>`);
  $('nbSalir').onclick = () => sb.auth.signOut();
  $('nbBHist').onclick = () => abrirHistorico();
  await listoNormalizador();
  await cargarPendientes(true);
  suscribir();
  await cargarPersonal(); suscribirPersonal(); activarBuscador(); cargarArticulos();
  estado(($('nbEstado')?.textContent || 'Conectado') + ` · ${fmt(PERSONAL.length)} personas en la base`);
}
const listoNormalizador = () => new Promise(r => window.Normalizador ? r() : document.addEventListener('normalizador-listo', r, { once: true }));
const estado = t => { if ($('nbEstado')) $('nbEstado').textContent = t; };

/* ---------- registros web de otros destajos ---------- */
const serialAISO = f => {
  if (f == null || f === '') return null;
  if (typeof f === 'string' && /^\d{4}-\d{2}-\d{2}/.test(f)) return f.slice(0, 10);
  if (typeof f === 'string' && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(f)) { const [d, m, y] = f.split('/'); return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`; }
  const n = Number(f); if (!isFinite(n)) return null;
  return new Date(Date.UTC(1899, 11, 30) + n * 864e5).toISOString().slice(0, 10);
};
const aFila = m => ({ id: m.id, fecha: serialAISO(m.fecha), cc: Number(m.cc), nombre: m.nombre || null, labor: m.labor, cod: m.cod, valor: Number(m.valor),
  unidad: m.unidad || 'COP', clave: m.clave || null, descripcion: m.desc || null, concepto: m.conc || null, estructura: m.est || 'otros', cuotas: m.cuotas == null || m.cuotas === '' ? null : Number(m.cuotas) });
const aManual = r => ({ id: r.id, fecha: r.fecha, cc: Number(r.cc), nombre: r.nombre || '', labor: r.labor, cod: r.cod, valor: Number(r.valor), unidad: r.unidad, clave: r.clave || '', desc: r.descripcion || '', conc: r.concepto || '', est: r.estructura || 'otros', ...(r.cuotas != null ? { cuotas: Number(r.cuotas) } : {}) });
const firma = f => JSON.stringify([f.fecha, f.cc, f.nombre, f.labor, f.cod, f.valor, f.unidad, f.clave, f.descripcion, f.concepto, f.estructura, f.cuotas]);
let SNAP = new Map(), sincronizando = false, pendienteSync = null, ultimaEscritura = 0;

async function cargarPendientes(primera = false) {
  estado('Cargando registros…');
  const { data, error } = await sb.from('otros_destajos').select('*').eq('estado', 'pendiente').eq('eliminado', false).order('fecha').limit(5000);
  if (error) { estado('⚠ No se pudieron cargar los registros: ' + error.message); return; }
  SNAP = new Map(data.map(r => [r.id, firma(aFila(aManual(r)))]));
  let lista = data.map(aManual);
  if (primera) {
    const ids = new Set(data.map(r => r.id));
    const locales = window.Normalizador.getManual().filter(m => !ids.has(m.id) && !localStorage.getItem('nube-subido-' + m.id));
    if (locales.length && confirm(`Hay ${locales.length} registro(s) web guardados solo en este equipo. ¿Subirlos a la base para que queden en el histórico?`)) {
      const { error: e2 } = await sb.from('otros_destajos').upsert(locales.map(aFila));
      if (e2) aviso('No se pudieron subir: ' + e2.message);
      else { locales.forEach(m => SNAP.set(m.id, firma(aFila(m)))); lista = lista.concat(locales); }
    }
  }
  window.Normalizador.setManual(lista);
  estado(`Conectado · ${fmt(lista.length)} registro(s) web pendientes`);
}

window.Nube = {
  guardarManual(lista) {
    if (!USUARIO) return;
    clearTimeout(pendienteSync); pendienteSync = setTimeout(() => sincronizar(lista.slice()), 500);
  },
  registrarCorrida,
};

async function sincronizar(lista) {
  if (sincronizando) { pendienteSync = setTimeout(() => sincronizar(window.Normalizador.getManual()), 600); return; }
  sincronizando = true; estado('Guardando…');
  try {
    const actuales = new Map(lista.map(m => [m.id, aFila(m)]));
    const cambios = [...actuales.values()].filter(f => SNAP.get(f.id) !== firma(f));
    const quitados = [...SNAP.keys()].filter(id => !actuales.has(id));
    if (cambios.length) {
      const nuevos = cambios.filter(f => !SNAP.has(f.id)), editados = cambios.filter(f => SNAP.has(f.id));
      if (nuevos.length) { const { error } = await sb.from('otros_destajos').insert(nuevos.map(f => ({ ...f, estado: 'pendiente' }))); if (error) throw error; }
      for (const f of editados) { const { error } = await sb.from('otros_destajos').update({ ...f, estado: 'pendiente' }).eq('id', f.id); if (error) throw error; }
    }
    if (quitados.length) { const { error } = await sb.from('otros_destajos').update({ eliminado: true }).in('id', quitados); if (error) throw error; }
    cambios.forEach(f => { SNAP.set(f.id, firma(f)); localStorage.setItem('nube-subido-' + f.id, '1'); });
    quitados.forEach(id => SNAP.delete(id));
    ultimaEscritura = Date.now();
    estado(`Guardado ${new Date().toLocaleTimeString('es-CO', { timeStyle: 'short' })} · ${fmt(actuales.size)} registro(s) web pendientes`);
  } catch (e) {
    estado('⚠ No se guardó en la base: ' + (e.message || e)); aviso('No se guardó en la base: ' + (e.message || e) + '. Los registros siguen en este equipo; vuelve a intentar.');
  } finally { sincronizando = false; }
}

// Cambios hechos por otros colaboradores: recarga los pendientes
function suscribir() {
  let t = null;
  sb.channel('otros_destajos').on('postgres_changes', { event: '*', schema: 'public', table: 'otros_destajos' }, () => {
    if (Date.now() - ultimaEscritura < 3000 || sincronizando) return;
    clearTimeout(t); t = setTimeout(() => cargarPendientes(false), 1200);
  }).subscribe();
}

/* ---------- corridas (descargas de TXSTA/TXTA/PLQU) ---------- */
async function registrarCorrida(c) {
  if (!USUARIO) return;
  try {
    let ruta = null;
    if (c.archivo instanceof File) {
      const limpio = c.archivo.name.normalize('NFD').replace(/[^\w.\-]+/g, '_');
      ruta = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}_${limpio}`;
      const { error } = await sb.storage.from('cargues').upload(ruta, c.archivo, { upsert: false });
      if (error) { console.warn(error); ruta = null; }
    }
    const { data, error } = await sb.from('corridas').insert({
      labor: c.labor, nombre_labor: c.nombreLabor, tipo: c.tipo, archivo_nombre: c.archivo?.name || null, archivo_ruta: ruta, base: c.base || null, stamp: c.stamp || null,
      n: c.n || 0, nombres: c.nombres || [], txsta: c.txsta || null, txta: c.txta || null, plqu: c.plqu || null, registros_web: (c.registrosWeb || []).length,
    }).select('id').single();
    if (error) throw error;
    aviso('Corrida guardada en el histórico.');
    if (c.registrosWeb?.length && confirm(`¿Marcar los ${c.registrosWeb.length} registro(s) web de esta descarga como cargados a SAP?\n\nSalen de la lista de pendientes y quedan en el histórico (los puedes retomar o editar desde allí).`)) {
      const { error: e2 } = await sb.from('otros_destajos').update({ estado: 'exportado', corrida_id: data.id }).in('id', c.registrosWeb);
      if (e2) throw e2;
      const quedan = window.Normalizador.getManual().filter(m => !c.registrosWeb.includes(m.id));
      c.registrosWeb.forEach(id => SNAP.delete(id));
      window.Normalizador.setManual(quedan);
      estado(`Conectado · ${fmt(quedan.length)} registro(s) web pendientes`);
    }
  } catch (e) { aviso('La descarga se hizo, pero no se guardó en el histórico: ' + (e.message || e)); }
}

/* ---------- histórico ---------- */
const LABORES = { aplicadores: 'Aplicadores', cosecha: 'Cosecha', mantenimiento: 'Mantenimiento', sanidad: 'Sanidad', otros: 'Otros destajos', arrendamiento: 'Arrendamiento', descuentos: 'Descuentos' };
function bajar(nombre, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
function abrirHistorico(tab = 'corridas') {
  $('nbHist')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="nbHist" role="dialog" aria-modal="true" aria-label="Histórico"><div class="box">
    <div class="top"><h2>🕘 Histórico</h2><div class="tabs"><button type="button" data-t="corridas">Corridas y descargas</button> <button type="button" data-t="registros">Registros web (otros destajos, arrendamiento, descuentos)</button></div><button type="button" class="btn ghost sm" id="nbCerrar">Cerrar ✕</button></div>
    <div id="nbCont"></div></div></div>`);
  $('nbCerrar').onclick = () => $('nbHist').remove();
  $('nbHist').addEventListener('click', e => { if (e.target.id === 'nbHist') $('nbHist').remove(); });
  $('nbHist').querySelectorAll('.tabs button').forEach(b => b.onclick = () => verTab(b.dataset.t));
  verTab(tab);
}
function verTab(t) {
  $('nbHist').querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  t === 'corridas' ? verCorridas() : verRegistros();
}

async function verCorridas() {
  const c = $('nbCont');
  c.innerHTML = `<div class="fil"><select id="hfLab"><option value="">Todas las labores</option>${Object.entries(LABORES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <input id="hfTxt" placeholder="Archivo o usuario"><input type="date" id="hfDesde" title="Desde"><input type="date" id="hfHasta" title="Hasta"><button type="button" class="btn sm" id="hfIr">Buscar</button></div><div id="hfRes" class="hint">Cargando…</div>`;
  const buscar = async () => {
    let q = sb.from('corridas').select('id,creado_en,creado_email,labor,nombre_labor,tipo,archivo_nombre,archivo_ruta,n,nombres,registros_web').order('creado_en', { ascending: false }).limit(300);
    if ($('hfLab').value) q = q.eq('labor', $('hfLab').value);
    if ($('hfDesde').value) q = q.gte('creado_en', $('hfDesde').value);
    if ($('hfHasta').value) q = q.lte('creado_en', $('hfHasta').value + 'T23:59:59');
    if ($('hfTxt').value.trim()) { const s = $('hfTxt').value.trim().replace(/[%,()]/g, ' '); q = q.or(`archivo_nombre.ilike.%${s}%,creado_email.ilike.%${s}%`); }
    const { data, error } = await q;
    if (error) { $('hfRes').textContent = 'Error: ' + error.message; return; }
    $('hfRes').innerHTML = !data.length ? 'No hay corridas con esos filtros.' : `<table><thead><tr><th>Fecha</th><th>Usuario</th><th>Labor</th><th>Tipo</th><th>Archivo de entrada</th><th class="n">Líneas</th><th>Acciones</th></tr></thead><tbody>${data.map(r => `<tr>
      <td>${fechaHora(r.creado_en)}</td><td>${esc(r.creado_email)}</td><td>${esc(r.nombre_labor || r.labor)}</td><td>${esc(r.tipo)}${r.registros_web ? ` <span class="chip">${r.registros_web} web</span>` : ''}</td>
      <td>${esc(r.archivo_nombre || (r.registros_web ? '(solo registros web)' : ''))}</td><td class="n">${fmt(r.n)}</td>
      <td class="acc" data-id="${r.id}">${r.tipo === 'TXSTA' ? `<button data-a="txsta">TXSTA</button><button data-a="txta">TXTA</button>` : `<button data-a="plqu">PLQU</button>`}
        ${r.archivo_ruta ? `<button data-a="entrada">Archivo entrada</button><button data-a="retomar">↺ Retomar</button>` : r.registros_web ? `<button data-a="retomar">↺ Retomar registros</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
    $('hfRes').querySelectorAll('.acc button').forEach(b => b.onclick = () => accionCorrida(b.closest('.acc').dataset.id, b.dataset.a, data.find(x => x.id === b.closest('.acc').dataset.id)));
  };
  $('hfIr').onclick = buscar; $('hfTxt').onkeydown = e => { if (e.key === 'Enter') buscar(); };
  buscar();
}

async function accionCorrida(id, a, r) {
  try {
    if (['txsta', 'txta', 'plqu'].includes(a)) {
      const { data, error } = await sb.from('corridas').select(a).eq('id', id).single(); if (error) throw error;
      const nom = (r.nombres || []).find(n => n.toUpperCase().startsWith(a.toUpperCase())) || `${a.toUpperCase()}_${r.labor}.txt`;
      bajar(nom, data[a]); return;
    }
    let file = null;
    if (r.archivo_ruta) {
      const { data, error } = await sb.storage.from('cargues').download(r.archivo_ruta); if (error) throw error;
      file = new File([data], r.archivo_nombre || 'cargue.xlsx', { type: data.type });
    }
    if (a === 'entrada') { bajar(file.name, file); return; }
    if (a === 'retomar') {
      if (r.labor === 'otros') {
        const { data: regs, error } = await sb.from('otros_destajos').select('*').eq('corrida_id', id).eq('eliminado', false); if (error) throw error;
        if (regs.length && confirm(`¿Volver a dejar como pendientes los ${regs.length} registro(s) web de esta corrida para editarlos o descargarlos otra vez?`)) {
          const { error: e2 } = await sb.from('otros_destajos').update({ estado: 'pendiente' }).in('id', regs.map(x => x.id)); if (e2) throw e2;
          await cargarPendientes(false);
        }
      }
      if (file) { if (r.labor === 'cosecha') window.NormalizadorCosecha?.cargarArchivo(file); else window.Normalizador.cargarArchivo(file, r.labor); }
      else if (r.labor === 'otros') document.querySelector('#labores button[data-l="otros"]')?.click();
      $('nbHist').remove(); aviso('Corrida retomada: revisa los resultados y descarga de nuevo si hace falta.');
    }
  } catch (e) { aviso('No se pudo: ' + (e.message || e)); }
}

async function verRegistros() {
  const c = $('nbCont');
  c.innerHTML = `<div class="fil"><input id="hrTxt" placeholder="Cédula o nombre"><select id="hrEst"><option value="todos">Todos</option><option value="pendiente">Pendientes</option><option value="exportado">Cargados a SAP</option><option value="eliminado">Eliminados</option></select>
    <select id="hrCod"><option value="">Todos los códigos</option><option>DPN</option><option>DPH5</option><option>DPH7</option><option>DPHAAP</option><option>MS</option></select>
    <input type="date" id="hrDesde" title="Fecha desde"><input type="date" id="hrHasta" title="Fecha hasta"><button type="button" class="btn sm" id="hrIr">Buscar</button></div><div id="hrRes" class="hint">Cargando…</div>`;
  const buscar = async () => {
    let q = sb.from('otros_destajos').select('*').order('fecha', { ascending: false }).order('cc').limit(1000);
    const est = $('hrEst').value;
    if (est === 'eliminado') q = q.eq('eliminado', true); else if (est !== 'todos') q = q.eq('estado', est).eq('eliminado', false);
    if ($('hrCod').value) q = q.eq('cod', $('hrCod').value);
    if ($('hrDesde').value) q = q.gte('fecha', $('hrDesde').value);
    if ($('hrHasta').value) q = q.lte('fecha', $('hrHasta').value);
    const s = $('hrTxt').value.trim();
    if (s) q = /^\d+$/.test(s) ? q.eq('cc', Number(s)) : q.ilike('nombre', `%${s.replace(/[%,()]/g, ' ')}%`);
    const { data, error } = await q;
    if (error) { $('hrRes').textContent = 'Error: ' + error.message; return; }
    $('hrRes').innerHTML = !data.length ? 'No hay registros con esos filtros.' : `<div class="hint" style="margin-bottom:6px">${fmt(data.length)} registro(s)${data.length === 1000 ? ' (máximo 1.000; afina los filtros)' : ''}</div><table><thead><tr><th>Fecha</th><th>Cédula</th><th>Nombre</th><th>Labor</th><th>Cód.</th><th class="n">Valor</th><th>Unidad</th><th>Clave</th><th>Descripción</th><th>Estado</th><th>Creado</th><th>Modificado</th><th>Acciones</th></tr></thead><tbody>${data.map(r => {
      const st = r.eliminado ? 'eliminado' : r.estado;
      return `<tr><td>${esc(r.fecha)}</td><td>${r.cc}</td><td>${esc(r.nombre)}</td><td>${esc(r.labor)}</td><td>${r.estructura && r.estructura !== 'otros' ? `<span class="hint">${LABORES[r.estructura] || r.estructura}</span><br>` : ''}${esc(r.cod)}${r.cuotas ? ` <span class="hint">· ${r.cuotas} cuotas</span>` : ''}</td><td class="n">${fmt(r.valor, 2)}</td><td>${esc(r.unidad)}</td><td>${esc(r.clave)}</td><td>${esc(r.descripcion)}</td>
      <td><span class="chip ${st}">${st === 'exportado' ? 'cargado a SAP' : st}</span></td><td>${esc(r.creado_email)}<br><span class="hint">${fechaHora(r.creado_en)}</span></td><td>${esc(r.modificado_email || '')}<br><span class="hint">${fechaHora(r.modificado_en)}</span></td>
      <td class="acc" data-id="${r.id}"><button data-a="editar">✎ Editar</button>${st !== 'pendiente' ? `<button data-a="reactivar">↺ ${st === 'eliminado' ? 'Restaurar' : 'Retomar'}</button>` : ''}<button data-a="cambios">Cambios</button></td></tr><tr hidden data-cambios="${r.id}"><td colspan="13" class="cambios"></td></tr>`;
    }).join('')}</tbody></table>`;
    $('hrRes').querySelectorAll('.acc button').forEach(b => b.onclick = () => accionRegistro(b.dataset.a, data.find(x => x.id === b.closest('.acc').dataset.id), buscar));
  };
  $('hrIr').onclick = buscar; $('hrTxt').onkeydown = e => { if (e.key === 'Enter') buscar(); };
  buscar();
}

async function accionRegistro(a, r, refrescar) {
  try {
    if (a === 'cambios') {
      const fila = $('nbCont').querySelector(`tr[data-cambios="${r.id}"]`);
      if (!fila.hidden) { fila.hidden = true; return; }
      const { data, error } = await sb.from('historial').select('*').eq('tabla', 'otros_destajos').eq('registro_id', r.id).order('fecha'); if (error) throw error;
      const campos = ['fecha', 'cc', 'nombre', 'labor', 'cod', 'valor', 'unidad', 'clave', 'descripcion', 'concepto', 'estado', 'eliminado'];
      fila.cells[0].textContent = data.map(hh => {
        const dif = hh.accion === 'INSERT' ? 'creado' : campos.filter(k => JSON.stringify(hh.antes?.[k]) !== JSON.stringify(hh.despues?.[k])).map(k => `${k}: ${hh.antes?.[k] ?? '∅'} → ${hh.despues?.[k] ?? '∅'}`).join(' · ') || 'sin cambios de datos';
        return `${fechaHora(hh.fecha)} · ${hh.email || ''} · ${hh.accion === 'INSERT' ? 'CREÓ' : 'CAMBIÓ'} · ${dif}`;
      }).join('\n') || 'Sin historial.';
      fila.hidden = false; return;
    }
    if (a === 'reactivar' || a === 'editar') {
      if (r.eliminado || r.estado !== 'pendiente') {
        const { error } = await sb.from('otros_destajos').update({ estado: 'pendiente', eliminado: false }).eq('id', r.id); if (error) throw error;
        await cargarPendientes(false);
      }
      if (a === 'editar') { const m = window.Normalizador.getManual().find(x => x.id === r.id) || aManual(r); $('nbHist').remove(); window.Normalizador.editar(m); }
      else { aviso('Registro de nuevo en pendientes.'); refrescar(); }
    }
  } catch (e) { aviso('No se pudo: ' + (e.message || e)); }
}

/* ---------- base de personal: buscador de nombre / cédula en otros destajos ---------- */
const LABORES_PERSONAL = ['APLICADORES', 'COSECHA', 'MANTENIMIENTO', 'SANIDAD', 'REUBICADOS'];
const sinTilde = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
let PERSONAL = [], PER_CC = new Map();

function indexarPersona(p) {
  const pal = sinTilde(p.nombre).split(' ').filter(Boolean);
  return { ...p, _n: pal.join(' '), _pal: pal, _ini: pal.map(w => w[0]).join('') };
}
async function cargarPersonal() {
  const todos = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await sb.from('personal').select('cedula,nombre,labor').eq('activo', true).order('nombre').range(desde, desde + 999);
    if (error) { aviso('No se pudo cargar la base de personal: ' + error.message); return; }
    todos.push(...data); if (data.length < 1000) break;
  }
  PERSONAL = todos.map(indexarPersona); PER_CC = new Map(PERSONAL.map(p => [p.cedula, p]));
}
function suscribirPersonal() {
  let t = null;
  sb.channel('personal').on('postgres_changes', { event: '*', schema: 'public', table: 'personal' }, () => { clearTimeout(t); t = setTimeout(cargarPersonal, 1000); }).subscribe();
}

// Busca por cédula (prefijo), por palabras del nombre en cualquier orden (prefijos) o por iniciales (QCE → QUIÑONES CORTES EDISON)
function buscarPersonas(q, max = 8) {
  q = sinTilde(q); if (!q) return [];
  if (/^\d+$/.test(q)) return PERSONAL.filter(p => p.cedula.startsWith(q)).slice(0, max);
  const toks = q.split(' ').filter(Boolean), out = [];
  for (const p of PERSONAL) {
    let pts = 0;
    if (toks.every(t => p._pal.some(w => w.startsWith(t)))) pts = 3 + (p._pal[0].startsWith(toks[0]) ? 1 : 0);
    else if (p._n.includes(q)) pts = 2;
    else if (toks.length === 1 && q.length >= 2 && (p._ini.startsWith(q) || p._ini.includes(q))) pts = p._ini.startsWith(q) ? 2 : 1;
    if (pts) out.push([pts, p]);
  }
  return out.sort((a, b) => b[0] - a[0] || a[1]._n.localeCompare(b[1]._n)).slice(0, max).map(x => x[1]);
}

document.head.insertAdjacentHTML('beforeend', `<style>
#perDrop{position:fixed;z-index:9000;background:#fff;border:1px solid #cfdcd5;border-radius:10px;box-shadow:0 14px 34px rgba(15,59,46,.18);min-width:340px;max-width:460px;max-height:320px;overflow:auto;font-size:13px;padding:4px}
#perDrop .op{display:flex;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:7px;cursor:pointer}
#perDrop .op b{font-weight:600;color:#1f2d27}#perDrop .op small{color:#5b6b64;white-space:nowrap}
#perDrop .op.sel,#perDrop .op:hover{background:#e8f3ee}
#perDrop .vacio{padding:8px 10px;color:#7a8a83}#perDrop .add{color:#1d6b4f;font-weight:700}
.per-grid input.per-no{border-color:#dc2626 !important;background:#fef2f2 !important}
.per-grid input.per-ok{border-color:#16a34a !important}
#perAviso{position:fixed;right:18px;bottom:18px;z-index:9500;background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;border-radius:12px;padding:12px 14px;box-shadow:0 12px 30px rgba(0,0,0,.15);max-width:380px;font-size:13px}
#perAviso button{margin:8px 8px 0 0;padding:6px 12px;border-radius:8px;border:0;cursor:pointer;font:inherit;font-weight:600}
#perAviso .si{background:#1d6b4f;color:#fff}#perAviso .no{background:#f1f5f9;color:#334155}
#perModal{position:fixed;inset:0;z-index:9600;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}
#perModal form{background:#fff;border-radius:14px;padding:22px;width:100%;max-width:420px;box-shadow:0 20px 50px rgba(0,0,0,.25)}
#perModal h3{margin:0 0 4px;color:#0f3b2e}#perModal p{margin:0 0 12px;color:#5b6b64;font-size:13px}
#perModal label{display:block;font-size:12px;font-weight:700;margin:10px 0 4px;color:#2f3e38}
#perModal input,#perModal select{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #cfdcd5;border-radius:8px;font:inherit}
#perModal .acc{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
#perModal .acc button{padding:9px 14px;border-radius:8px;border:0;font:inherit;font-weight:700;cursor:pointer}
#perModal .ok{background:#1d6b4f;color:#fff}#perModal .cancel{background:#f1f5f9;color:#334155}
#perModal .err{color:#b91c1c;font-size:12px;min-height:14px;margin-top:8px}
</style>`);

let perDrop = null, perSel = 0, perInput = null, perOps = [];
const filaDe = el => el?.closest?.('.per-grid tr');
const campo = (tr, k) => tr.querySelector(`[data-k="${k}"]`);
function ponerValor(el, v) { if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
function cerrarDrop() { perDrop?.remove(); perDrop = null; perOps = []; }

function llenarFila(tr, p) {
  ponerValor(campo(tr, 'cc'), p.cedula); ponerValor(campo(tr, 'nombre'), p.nombre); ponerValor(campo(tr, 'labor'), p.labor);
  ['cc', 'nombre'].forEach(k => { campo(tr, k).classList.remove('per-no'); campo(tr, k).classList.add('per-ok'); });
  $('perAviso')?.remove();
}
function elegir(i) {
  const tr = filaDe(perInput), op = perOps[i]; if (!tr || !op) return;
  cerrarDrop();
  if (op === 'nuevo') return abrirAgregar(tr);
  llenarFila(tr, op);
  (campo(tr, 'valor') || campo(tr, 'tipo'))?.focus?.();
}
function mostrarDrop(input) {
  const q = input.value.trim(); perInput = input;
  if (!q || (input.dataset.k === 'cc' && !/^\d+$/.test(q))) return cerrarDrop();
  const res = buscarPersonas(q);
  perOps = res.length ? res : (input.dataset.k === 'nombre' || q.length >= 5 ? ['nuevo'] : []);
  if (!perOps.length) return cerrarDrop();
  perSel = 0;
  if (!perDrop) { perDrop = document.createElement('div'); perDrop.id = 'perDrop'; perDrop.setAttribute('role', 'listbox'); document.body.appendChild(perDrop); perDrop.addEventListener('mousedown', e => { e.preventDefault(); const o = e.target.closest('[data-i]'); if (o) elegir(+o.dataset.i); }); }
  perDrop.innerHTML = (res.length ? '' : `<div class="vacio">No hay personas que coincidan con “${esc(q)}”.</div>`) +
    perOps.map((p, i) => p === 'nuevo' ? `<div class="op add" data-i="${i}" role="option">➕ Agregar persona nueva a la base</div>`
      : `<div class="op${i === perSel ? ' sel' : ''}" data-i="${i}" role="option"><b>${esc(p.nombre)}</b><small>${esc(p.cedula)} · ${esc(p.labor)}</small></div>`).join('');
  const r = input.getBoundingClientRect();
  const ancho = Math.min(460, innerWidth - 16); perDrop.style.minWidth = Math.min(340, ancho) + 'px'; perDrop.style.maxWidth = ancho + 'px';
  perDrop.style.left = Math.max(8, Math.min(r.left, innerWidth - ancho - 8)) + 'px';
  perDrop.style.top = (r.bottom + 4 + 320 > innerHeight ? Math.max(8, r.top - 324) : r.bottom + 4) + 'px';
}
function marcarSel() { perDrop?.querySelectorAll('.op').forEach((o, i) => o.classList.toggle('sel', i === perSel)); perDrop?.querySelector('.op.sel')?.scrollIntoView({ block: 'nearest' }); }

// Al salir de la cédula: llena nombre y labor, o avisa que no existe
function revisarCedula(tr) {
  const ccIn = campo(tr, 'cc'); if (!ccIn) return;
  const cc = ccIn.value.replace(/\D/g, '');
  ccIn.classList.remove('per-ok', 'per-no');
  if (!cc || !PERSONAL.length) return;
  const p = PER_CC.get(cc);
  if (p) { if (sinTilde(campo(tr, 'nombre').value) !== p._n || !campo(tr, 'labor').value) llenarFila(tr, p); else ccIn.classList.add('per-ok'); return; }
  ccIn.classList.add('per-no'); avisoNoExiste(tr, cc);
}
function avisoNoExiste(tr, cc) {
  $('perAviso')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="perAviso" role="alert"><b>⚠ La cédula ${esc(cc)} no está en la base de personal.</b><br>Revisa que esté bien escrita o agrégala para que quede actualizada.<br><button type="button" class="si">➕ Agregar a la base</button><button type="button" class="no">Cerrar</button></div>`);
  const a = $('perAviso');
  a.querySelector('.si').onclick = () => { a.remove(); abrirAgregar(tr); };
  a.querySelector('.no').onclick = () => a.remove();
  clearTimeout(avisoNoExiste._t); avisoNoExiste._t = setTimeout(() => a.remove(), 15000);
}
function abrirAgregar(tr) {
  $('perModal')?.remove();
  const cc = (campo(tr, 'cc')?.value || '').replace(/\D/g, ''), nom = campo(tr, 'nombre')?.value || '', lab = sinTilde(campo(tr, 'labor')?.value || '');
  document.body.insertAdjacentHTML('beforeend', `<div id="perModal"><form>
    <h3>Agregar persona a la base</h3><p>Queda disponible de inmediato para todos los colaboradores.</p>
    <label for="pmCc">Cédula</label><input id="pmCc" inputmode="numeric" required pattern="[0-9]{5,12}" value="${esc(cc)}">
    <label for="pmNom">Nombre completo (apellidos y nombres)</label><input id="pmNom" required value="${esc(/^\d+$/.test(nom.trim()) ? '' : nom)}" placeholder="PEREZ GOMEZ JUAN">
    <label for="pmLab">Labor</label><select id="pmLab" required>${LABORES_PERSONAL.map(l => `<option${l === lab ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <div class="err" id="pmErr"></div>
    <div class="acc"><button type="button" class="cancel">Cancelar</button><button type="submit" class="ok">Guardar en la base</button></div></form></div>`);
  const m = $('perModal'), f = m.querySelector('form');
  m.querySelector('.cancel').onclick = () => m.remove();
  m.addEventListener('mousedown', e => { if (e.target === m) m.remove(); });
  (cc ? $('pmNom') : $('pmCc')).focus();
  f.onsubmit = async e => {
    e.preventDefault();
    const p = { cedula: $('pmCc').value.replace(/\D/g, ''), nombre: $('pmNom').value.toUpperCase().replace(/\s+/g, ' ').trim(), labor: $('pmLab').value };
    if (!/^\d{5,12}$/.test(p.cedula)) { $('pmErr').textContent = 'La cédula debe tener entre 5 y 12 dígitos.'; return; }
    if (p.nombre.split(' ').length < 2) { $('pmErr').textContent = 'Escribe al menos un apellido y un nombre.'; return; }
    if (PER_CC.has(p.cedula)) { m.remove(); llenarFila(tr, PER_CC.get(p.cedula)); aviso('Esa cédula ya estaba en la base: se llenó la fila.'); return; }
    f.querySelector('.ok').disabled = true;
    const { error } = await sb.from('personal').insert(p);
    if (error) { f.querySelector('.ok').disabled = false; $('pmErr').textContent = 'No se pudo guardar: ' + error.message; return; }
    const ip = indexarPersona(p); PERSONAL.push(ip); PER_CC.set(p.cedula, ip);
    m.remove(); llenarFila(tr, ip); aviso(`${p.nombre} quedó agregado a la base de personal.`);
  };
}

function activarBuscador() { document.querySelectorAll('.per-grid').forEach(activarBuscadorEn); }
function activarBuscadorEn(body) {
  if (!body || body.dataset.per) return; body.dataset.per = '1';
  body.querySelectorAll('[data-k="cc"],[data-k="nombre"]').forEach(i => i.setAttribute('autocomplete', 'off'));
  new MutationObserver(() => body.querySelectorAll('[data-k="cc"]:not([autocomplete]),[data-k="nombre"]:not([autocomplete])').forEach(i => i.setAttribute('autocomplete', 'off'))).observe(body, { childList: true });
  body.addEventListener('input', e => { const k = e.target.dataset?.k; if (!e.isTrusted || (k !== 'cc' && k !== 'nombre')) return; e.target.classList.remove('per-ok', 'per-no'); mostrarDrop(e.target); });
  body.addEventListener('focusin', e => { const k = e.target.dataset?.k; if ((k === 'cc' || k === 'nombre') && e.target.value && !e.target.classList.contains('per-ok')) mostrarDrop(e.target); });
  body.addEventListener('focusout', e => {
    const k = e.target.dataset?.k; if (k !== 'cc' && k !== 'nombre') return;
    setTimeout(() => { if (document.activeElement !== perInput) cerrarDrop(); }, 120);
    if (k === 'cc') { const tr = filaDe(e.target); setTimeout(() => tr && document.body.contains(tr) && !$('perModal') && revisarCedula(tr), 150); }
  });
  body.addEventListener('keydown', e => {
    if (!perDrop || e.target !== perInput) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); perSel = Math.min(perSel + 1, perOps.length - 1); marcarSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); perSel = Math.max(perSel - 1, 0); marcarSel(); }
    else if (e.key === 'Enter' || (e.key === 'Tab' && perOps[perSel] !== 'nuevo' && perInput.dataset.k === 'nombre')) { e.preventDefault(); elegir(perSel); }
    else if (e.key === 'Escape') cerrarDrop();
  });
  // Pegado desde Excel: completa nombre y labor por cédula
  body.addEventListener('paste', () => setTimeout(() => [...body.rows].forEach(tr => { const c = campo(tr, 'cc')?.value.replace(/\D/g, ''); const p = c && PER_CC.get(c); if (p) { if (!campo(tr, 'nombre').value) ponerValor(campo(tr, 'nombre'), p.nombre); if (!campo(tr, 'labor').value) ponerValor(campo(tr, 'labor'), p.labor); campo(tr, 'cc').classList.add('per-ok'); } else if (c) campo(tr, 'cc').classList.add('per-no'); }), 50));
  if (!window.__perScroll) { window.__perScroll = 1; addEventListener('scroll', () => perInput && perDrop && mostrarDrop(perInput), true); }
}
/* ---------- artículos para descuentos (tabla articulos) ---------- */
async function cargarArticulos() {
  const { data, error } = await sb.from('articulos').select('codigo,nombre').eq('activo', true);
  if (error) { console.warn('articulos', error.message); return; }
  window.Normalizador?.setArticulos?.(Object.fromEntries(data.map(a => [a.codigo, a.nombre])));
}
window.Nube.agregarArticulo = async (codigo, nombre) => { const { error } = await sb.from('articulos').insert({ codigo, nombre }); if (error) throw error; };
window.Personal = { buscar: buscarPersonas, porCedula: cc => PER_CC.get(String(cc)), recargar: cargarPersonal };
