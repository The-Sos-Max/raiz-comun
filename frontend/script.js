/* Raíz Común — script.js
   Se carga al final del <body>: <script src="script.js"></script> */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const go = id => { const r = $('#r-' + id); if (r) r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); };
  let currentUser = '';

  /* ---------- API y sesión ---------- */
  // En Codespaces el backend está en la URL del puerto 3000
  const API = location.hostname.endsWith('.app.github.dev')
    ? location.origin.replace(/-\d+\.app\.github\.dev$/, '-3000.app.github.dev')
    : 'http://localhost:3000';

  async function api(ruta, opciones = {}) {
    const token = localStorage.getItem('token');
    const res = await fetch(API + ruta, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const datos = await res.json().catch(() => ({}));
    if (res.status === 401 && token && !ruta.startsWith('/api/auth/login')) {
      cerrarSesion('Tu sesión venció. Inicia sesión de nuevo.');
      throw new Error('Sesión vencida');
    }
    if (!res.ok) throw new Error(datos.mensaje || 'Error en el servidor');
    return datos;
  }

  let sesion = null; // { id, nombre, email, rol }
  let avisoSesion = null;
  const esCoordinador = () => !!sesion && ['coordinador', 'organizador'].includes(sesion.rol);

  // Tiempo suficiente (WCAG 2.2.1): 2 minutos antes de que venza el token se ofrece extender la sesión
  function vigilarSesion() {
    clearTimeout(avisoSesion);
    const token = localStorage.getItem('token');
    if (!token) return;
    let exp;
    try { exp = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; } catch { return; }
    const espera = Math.max(exp - Date.now() - 2 * 60 * 1000, 0);
    avisoSesion = setTimeout(async () => {
      if (!sesion) return;
      if (confirm('Tu sesión vence en 2 minutos. ¿Quieres seguir conectado/a?')) {
        try {
          const r = await api('/api/auth/renovar', { method: 'POST' });
          localStorage.setItem('token', r.token);
          vigilarSesion();
          toast('Sesión renovada');
        } catch (e) { toast(e.message); }
      }
    }, espera);
  }

  /* ---------- estilos del modal ---------- */
  const st = document.createElement('style');
  st.textContent = `.modal-bg{position:fixed;inset:0;background:rgba(42,33,24,.55);display:flex;align-items:center;justify-content:center;z-index:100}
  .modal{background:var(--card);border:1.5px solid var(--soil);border-radius:4px;padding:24px;width:360px;max-width:92vw}
  .modal h3{margin-bottom:14px}.modal-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}`;
  document.head.appendChild(st);

  /* ---------- toast ---------- */
  let tt;
  function toast(m) {
    const t = $('#toast');
    t.textContent = m; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 6000);
  }

  /* ---------- modal genérico (accesible) ---------- */
  function modal(title, fields, okText, onOk) {
    const opener = document.activeElement, uid = 'm' + Date.now();
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="${uid}t"><h3 id="${uid}t">${esc(title)}</h3>${fields.map((f, i) => `<div class="field"><label for="${uid}${i}">${esc(f.label)}</label>${
      f.options ? `<select id="${uid}${i}" name="${f.name}">${f.options.map(o => `<option${o === f.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : f.area ? `<textarea id="${uid}${i}" name="${f.name}" rows="4" placeholder="${esc(f.ph || '')}" aria-required="true">${esc(f.value || '')}</textarea>`
        : `<input id="${uid}${i}" name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value || '')}" placeholder="${esc(f.ph || '')}"${f.auto ? ` autocomplete="${f.auto}"` : ''} aria-required="true">`}</div>`).join('')}
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-x>Cancelar</button><button type="button" class="btn btn-solid" data-ok>${esc(okText)}</button></div></div>`;
    document.body.appendChild(bg);
    const key = e => {
      if (e.key === 'Escape') return close();
      if (e.key !== 'Tab') return;
      const f = $$('input,select,textarea,button', bg), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    function close() { bg.remove(); document.removeEventListener('keydown', key); if (opener && opener.focus) opener.focus(); }
    document.addEventListener('keydown', key);
    bg.addEventListener('click', e => { if (e.target === bg || e.target.hasAttribute('data-x')) close(); });
    $('[data-ok]', bg).onclick = () => {
      $$('.field-error', bg).forEach(x => x.remove());
      const v = {}; let firstBad = null;
      $$('[name]', bg).forEach(i => {
        v[i.name] = i.value.trim();
        i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby');
        if (!v[i.name]) {
          i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', i.id + 'e');
          i.insertAdjacentHTML('afterend', `<div class="field-error" id="${i.id}e" role="alert">Este campo es obligatorio.</div>`);
          firstBad = firstBad || i;
        }
      });
      if (firstBad) return firstBad.focus();
      if (onOk(v) !== false) close();
    };
    const first = $('[name]', bg); if (first) first.focus();
  }

  /* ---------- ADMIN ---------- */
  function updateCounts() {
    const u = $$('#user-table-body tr').length, h = $$('#huerta-table-body tr').length;
    $('#admin-usuarios .admin-toolbar span').textContent = `${u} usuario${u === 1 ? '' : 's'} registrado${u === 1 ? '' : 's'}`;
    $('#admin-huertas .admin-toolbar span').textContent = `${h} huerta${h === 1 ? '' : 's'} registrada${h === 1 ? '' : 's'}`;
  }

  // Usuarios: datos reales desde la API
  $('#admin-usuarios thead tr').innerHTML = '<th>Nombre</th><th>Correo</th><th>Rol</th><th>Registrado</th><th></th>';

  function userRow(u) {
    const tr = document.createElement('tr');
    tr.dataset.id = u.id;
    tr.dataset.rol = u.rol;
    const esOrg = u.rol === 'organizador';
    const propia = !!sesion && u.id === sesion.id;
    const opciones = esOrg ? ['organizador'] : ['vecino', 'coordinador'];
    tr.innerHTML = `<td><input value="${esc(u.nombre)}" disabled></td>
      <td><input type="email" value="${esc(u.email)}" disabled></td>
      <td><select disabled>${opciones.map(r => `<option${r === u.rol ? ' selected' : ''}>${r}</option>`).join('')}</select></td>
      <td>${esc(new Date(u.creado).toLocaleDateString('es-CO'))}</td>
      <td class="row-actions">
        ${!esOrg || propia ? '<button class="icon-btn edit" onclick="editarUsuario(this)" title="Editar">✎</button>' : ''}
        ${!esOrg && !propia ? '<button class="icon-btn del" onclick="eliminarUsuario(this)" title="Eliminar">✕</button>' : ''}
      </td>`;
    return tr;
  }

  async function cargarUsuarios() {
    if (!esCoordinador()) return;
    try {
      const lista = await api('/api/usuarios');
      const tb = $('#user-table-body');
      tb.innerHTML = '';
      lista.forEach(u => tb.appendChild(userRow(u)));
      updateCounts();
    } catch (e) { toast(e.message); }
  }
  // Cada vez que se abre el panel se recarga la lista
  $('#r-admin').addEventListener('change', cargarUsuarios);

  window.editarUsuario = async btn => {
    const tr = btn.closest('tr');
    const [nombre, correo] = $$('input', tr), rol = $('select', tr);
    if (!btn.classList.contains('save')) {
      // Entrar en modo edición. Solo el organizador puede cambiar el rol
      nombre.disabled = false;
      correo.disabled = false;
      rol.disabled = !(sesion.rol === 'organizador' && tr.dataset.rol !== 'organizador');
      btn.classList.add('save'); btn.textContent = '✔'; btn.title = 'Guardar';
      btn.setAttribute('aria-label', 'Guardar cambios de ' + nombre.value);
      nombre.focus();
      return;
    }
    try {
      await api('/api/usuarios/' + tr.dataset.id, {
        method: 'PUT',
        body: JSON.stringify({ nombre: nombre.value.trim(), email: correo.value.trim() }),
      });
      if (!rol.disabled && rol.value !== tr.dataset.rol) {
        await api(`/api/usuarios/${tr.dataset.id}/rol`, {
          method: 'PUT',
          body: JSON.stringify({ rol: rol.value }),
        });
        tr.dataset.rol = rol.value;
      }
      nombre.disabled = true; correo.disabled = true; rol.disabled = true;
      btn.classList.remove('save'); btn.textContent = '✎'; btn.title = 'Editar';
      btn.setAttribute('aria-label', 'Editar ' + nombre.value);
      toast('Cambios guardados');
    } catch (e) { toast(e.message); }
  };

  window.eliminarUsuario = async btn => {
    const tr = btn.closest('tr');
    if (!confirm(`¿Eliminar a "${$('input', tr).value}"?`)) return;
    try {
      await api('/api/usuarios/' + tr.dataset.id, { method: 'DELETE' });
      tr.remove(); updateCounts(); toast('Usuario eliminado');
    } catch (e) { toast(e.message); }
  };

  window.addUserRow = () => {
    modal('Agregar usuario', [
      { name: 'nombre', label: 'Nombre completo', auto: 'off' },
      { name: 'email', label: 'Correo electrónico', type: 'email', auto: 'off' },
      { name: 'password', label: 'Contraseña (mínimo 8 caracteres)', type: 'password', auto: 'new-password' }
    ], 'Crear', v => {
      api('/api/usuarios', { method: 'POST', body: JSON.stringify(v) })
        .then(() => { toast('Usuario creado como vecino'); cargarUsuarios(); })
        .catch(e => toast(e.message));
    });
  };

  // Huertas en el panel: datos reales desde la API
  function huertaRow(h) {
    const tr = document.createElement('tr');
    tr.dataset.id = h.id;
    tr.innerHTML = `<td><input value="${esc(h.nombre)}" disabled></td>
      <td><input value="${esc(h.localidad)}" disabled></td>
      <td><input type="number" min="0" value="${esc(h.integrantes)}" disabled></td>
      <td><select disabled>${['Activa', 'En revisión'].map(s => `<option${s === h.estado ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
      <td class="row-actions"><button class="icon-btn edit" onclick="editarHuerta(this)" title="Editar">✎</button><button class="icon-btn del" onclick="eliminarHuerta(this)" title="Eliminar">✕</button></td>`;
    return tr;
  }

  window.editarHuerta = async btn => {
    const tr = btn.closest('tr');
    const [nombre, loc, n] = $$('input', tr), estado = $('select', tr);
    if (!btn.classList.contains('save')) {
      [nombre, loc, n, estado].forEach(i => i.disabled = false);
      btn.classList.add('save'); btn.textContent = '✔'; btn.title = 'Guardar';
      btn.setAttribute('aria-label', 'Guardar cambios de ' + nombre.value);
      nombre.focus();
      return;
    }
    try {
      await api('/api/huertas/' + tr.dataset.id, {
        method: 'PUT',
        body: JSON.stringify({ nombre: nombre.value.trim(), localidad: loc.value.trim(), integrantes: Number(n.value), estado: estado.value }),
      });
      toast('Cambios guardados');
      cargarHuertas();
    } catch (e) { toast(e.message); }
  };

  window.eliminarHuerta = async btn => {
    const tr = btn.closest('tr');
    if (!confirm(`¿Eliminar la huerta "${$('input', tr).value}"?`)) return;
    try {
      await api('/api/huertas/' + tr.dataset.id, { method: 'DELETE' });
      toast('Huerta eliminada');
      cargarHuertas();
    } catch (e) { toast(e.message); }
  };

  window.addHuertaRow = () => newHuerta();

  $$('.admin-tab').forEach(t => t.onclick = () => {
    $$('.admin-tab').forEach(x => x.classList.toggle('active', x === t));
    $$('.admin-panel').forEach(p => p.style.display = p.id === 'admin-' + t.dataset.admin ? 'block' : 'none');
  });

  /* ---------- REGISTRO / LOGIN ---------- */
  const card = $('.seed-card'), tg = $$('.auth-toggle div', card);

  // Zona de errores del formulario: se lee al instante y no desaparece sola (WCAG 3.3.1)
  const authError = document.createElement('div');
  authError.className = 'field-error';
  authError.id = 'auth-error';
  authError.setAttribute('role', 'alert');
  authError.style.marginBottom = '10px';
  $('.btn-solid', card).before(authError);
  function errorAuth(msg, campo) {
    $$('[aria-invalid]', card).forEach(i => { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); });
    authError.textContent = msg || '';
    if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', 'auth-error'); campo.focus(); }
  }

  tg.forEach((t, i) => t.onclick = () => {
    const login = i === 1;
    tg.forEach(x => x.classList.toggle('active', x === t));
    $$('.field', card).forEach((f, j) => { if ([0, 2, 4].includes(j)) f.style.display = login ? 'none' : ''; });
    $('.seed-tag', card).textContent = login ? 'Bienvenido/a' : 'Nueva cuenta';
    $('.btn-solid', card).textContent = login ? 'Iniciar sesión' : 'Crear mi cuenta';
    card.dataset.mode = login ? 'login' : 'register';
    errorAuth('');
    // Para que los gestores de contraseñas funcionen bien en cada modo (WCAG 3.3.8)
    $('input[type=password]', card).autocomplete = login ? 'current-password' : 'new-password';
  });
  $('.btn-solid', card).onclick = async () => {
    const text = $$('input[type=text]', card), email = $('input[type=email]', card), pw = $('input[type=password]', card);
    const nombre = text[0].value.trim(), barrio = text[1].value.trim(), correo = email.value.trim();
    const login = card.dataset.mode === 'login';
    errorAuth('');
    if (!login && !nombre) return errorAuth('Nombre completo: escribe tu nombre.', text[0]);
    if (!/^\S+@\S+\.\S+$/.test(correo)) return errorAuth('Correo electrónico: escribe un correo válido, por ejemplo camila@correo.com.', email);
    if (!login && !barrio) return errorAuth('Barrio / localidad: escribe tu barrio.', text[1]);
    if (pw.value.length < 8) return errorAuth('Contraseña: debe tener al menos 8 caracteres.', pw);
    try {
      const r = await api(login ? '/api/auth/login' : '/api/auth/registro', {
        method: 'POST',
        body: JSON.stringify(login
          ? { email: correo, password: pw.value }
          : { nombre, email: correo, password: pw.value }),
      });
      localStorage.setItem('token', r.token);
      sesion = r.usuario;
      currentUser = r.usuario.nombre;
      [...text, email, pw].forEach(i => i.value = '');
      aplicarRol();
      vigilarSesion();
      toast(login ? 'Sesión iniciada' : `¡Bienvenido/a, ${currentUser.split(' ')[0]}!`);
      go('huertas');
    } catch (e) {
      errorAuth(e.message === 'Failed to fetch' ? 'No se pudo conectar con el servidor. Revisa que esté encendido.' : e.message);
    }
  };

  // Si ya había una sesión guardada, recupera quién es y a qué tiene acceso
  if (localStorage.getItem('token')) {
    api('/api/auth/perfil')
      .then(u => { sesion = u; currentUser = u.nombre; aplicarRol(); vigilarSesion(); go('huertas'); })
      .catch(() => { localStorage.removeItem('token'); aplicarRol(); });
  }

  /* ---------- HUERTAS ---------- */
  const grads = [['#4E6B3E', '#38502C'], ['#B84E2A', '#8A3A1F'], ['#E0A63C', '#B9822A']];
  let huertasLista = [];
  const gridH = $('.huertas-grid');
  // Se quitan las huertas de ejemplo del HTML: ahora vienen de la base de datos
  $$('.huerta-card', gridH).forEach(c => c.remove());
  $('#huerta-table-body').innerHTML = '';

  function huertaCard(h, i) {
    const g = grads[i % 3];
    const fecha = new Date(h.creada).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
    return `<div class="huerta-card" data-id="${esc(h.id)}">
      <div class="huerta-banner" style="background:linear-gradient(135deg,${g[0]},${g[1]});">${esc(h.nombre)}</div>
      <div class="huerta-body">
        <div class="huerta-meta"><span aria-hidden="true">📍</span> ${esc(h.localidad)} · ${h.integrantes} integrante${h.integrantes === 1 ? '' : 's'}<br><span aria-hidden="true">🌱</span> Fundada en ${esc(fecha)}</div>
        <div class="tag-row">${h.tipos.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        <button class="btn btn-ghost btn-sm" aria-label="Ver huerta ${esc(h.nombre)}">Ver huerta</button>
      </div></div>`;
  }

  async function cargarHuertas() {
    if (!sesion) return;
    try {
      const lista = await api('/api/huertas');
      huertasLista = lista;
      $$('.huerta-card, .huertas-vacio', gridH).forEach(c => c.remove());
      const nueva = $('.new-huerta-card');
      nueva.insertAdjacentHTML('beforebegin', lista.map(huertaCard).join(''));
      if (!lista.length) {
        nueva.insertAdjacentHTML('beforebegin', '<p class="huertas-vacio" style="grid-column:1/-1;color:var(--soil-light);font-size:13.5px">Todavía no hay huertas registradas.</p>');
      }
      // Tabla de huertas del panel administrativo
      const tb = $('#huerta-table-body');
      tb.innerHTML = '';
      lista.forEach(h => tb.appendChild(huertaRow(h)));
      updateCounts();
    } catch (e) { toast(e.message); }
  }
  // Se recarga al abrir las huertas y el panel administrativo
  $('#r-huertas').addEventListener('change', cargarHuertas);
  $('#r-admin').addEventListener('change', cargarHuertas);

  function newHuerta() {
    modal('Crear huerta', [
      { name: 'nombre', label: 'Nombre', ph: 'Ej. Huerta La Esperanza' },
      { name: 'localidad', label: 'Barrio / localidad', ph: 'Ej. Usme, Bogotá' },
      { name: 'tipos', label: 'Tipos de cultivo (separados por coma)', ph: 'Ej. Hortalizas, Compostaje' }
    ], 'Crear', v => {
      api('/api/huertas', {
        method: 'POST',
        body: JSON.stringify({ nombre: v.nombre, localidad: v.localidad, tipos: v.tipos.split(',').map(t => t.trim()).filter(Boolean) }),
      })
        .then(() => { toast('Huerta creada'); cargarHuertas(); })
        .catch(e => toast(e.message));
    });
  }
  $('#screen-huertas .screen-head .btn').onclick = newHuerta;
  $('.new-huerta-card').onclick = newHuerta;
  // "Ver huerta" abre el calendario de esa huerta
  gridH.addEventListener('click', e => {
    const b = e.target.closest('.huerta-card .btn');
    if (!b) return;
    calFiltro = b.closest('.huerta-card').dataset.id;
    go('calendario');
  });

  /* ---------- CALENDARIO ---------- */
  const pad = n => String(n).padStart(2, '0');
  let calAnio = new Date().getFullYear(), calMes = new Date().getMonth();
  let calFiltro = ''; // id de la huerta que se muestra ('' = todas)
  let eventosMes = [];
  const calGrid = $('.cal-grid'), calSide = $('.cal-side');

  // Se quitan los días y eventos de ejemplo del HTML
  $$('.cal-cell', calGrid).forEach(c => c.remove());
  $$('.upcoming', calSide).forEach(u => u.remove());

  // Barra superior: mes anterior / siguiente y selector de huerta
  const calNav = document.createElement('div');
  calNav.style.cssText = 'display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap';
  calNav.innerHTML = `<button class="btn btn-ghost btn-sm" data-m="-1" aria-label="Mes anterior">◀</button>
    <b id="cal-titulo" style="min-width:160px;text-align:center"></b>
    <button class="btn btn-ghost btn-sm" data-m="1" aria-label="Mes siguiente">▶</button>
    <div class="field" style="margin:0 0 0 auto"><select id="cal-huerta" aria-label="Huerta" style="min-width:220px"></select></div>`;
  $('.cal-layout').before(calNav);
  const calSel = $('#cal-huerta');

  const nombreMes = () => {
    const t = new Date(Date.UTC(calAnio, calMes, 1)).toLocaleDateString('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  };

  function dibujarCalendario() {
    calGrid.setAttribute('role', 'group');
    calGrid.setAttribute('aria-label', 'Calendario de ' + nombreMes());
    const offset = (new Date(Date.UTC(calAnio, calMes, 1)).getUTCDay() + 6) % 7; // la semana empieza en lunes
    const dias = new Date(Date.UTC(calAnio, calMes + 1, 0)).getUTCDate();
    const hoy = new Date();
    const esHoy = d => hoy.getFullYear() === calAnio && hoy.getMonth() === calMes && hoy.getDate() === d;
    // El día de hoy no se marca solo con color: va subrayado, en negrita y con aria-current
    const marcaHoy = ' style="color:var(--tomato);text-decoration:underline;font-weight:800" aria-current="date"';

    let html = '<div class="cal-cell"></div>'.repeat(offset);
    for (let d = 1; d <= dias; d++) {
      const clave = `${calAnio}-${pad(calMes + 1)}-${pad(d)}`;
      const evts = eventosMes.filter(e => e.fecha.slice(0, 10) === clave).map(e =>
        `<div class="cal-evt ${e.tipo === 'Siembra' ? 'evt-siembra' : 'evt-cosecha'}" title="${esc(e.huerta ? e.huerta.nombre : '')} · ${esc(e.lote)}">${esc(e.tipo)} ${esc(e.cultivo)}</div>`).join('');
      html += `<div class="cal-cell"><div class="num"${esHoy(d) ? marcaHoy : ''}>${d}</div>${evts}</div>`;
    }
    html += '<div class="cal-cell"></div>'.repeat((7 - ((offset + dias) % 7)) % 7);
    $$('.cal-cell', calGrid).forEach(c => c.remove());
    calGrid.insertAdjacentHTML('beforeend', html);

    // Lista lateral con los eventos del mes
    const mesTxt = new Date(Date.UTC(calAnio, calMes, 1)).toLocaleDateString('es-CO', { month: 'long', timeZone: 'UTC' });
    $$('.upcoming', calSide).forEach(u => u.remove());
    $('h3', calSide).textContent = 'Eventos del mes';
    const ordenados = [...eventosMes].sort((a, b) => a.fecha.localeCompare(b.fecha));
    calSide.insertAdjacentHTML('beforeend', ordenados.length ? ordenados.map(e => {
      const dia = parseInt(e.fecha.slice(8, 10), 10);
      const botones = esCoordinador()
        ? `<span class="row-actions" style="margin-top:6px"><button class="icon-btn edit" data-acc="editar" data-id="${esc(e.id)}" title="Editar" aria-label="Editar ${esc(e.tipo)} de ${esc(e.cultivo)}">✎</button><button class="icon-btn del" data-acc="eliminar" data-id="${esc(e.id)}" title="Eliminar" aria-label="Eliminar ${esc(e.tipo)} de ${esc(e.cultivo)}">✕</button></span>`
        : '';
      return `<div class="upcoming"><b>${esc(e.tipo)} de ${esc(e.cultivo)}</b>${dia} de ${esc(mesTxt)} · ${esc(e.lote)}${!calFiltro && e.huerta ? ' · ' + esc(e.huerta.nombre) : ''}${botones}</div>`;
    }).join('') : '<div class="upcoming">No hay eventos este mes.</div>');
  }

  async function cargarCalendario() {
    if (!sesion) return;
    try {
      if (!huertasLista.length) huertasLista = await api('/api/huertas');
      calSel.innerHTML = '<option value="">Todas las huertas</option>' + huertasLista.map(h => `<option value="${esc(h.id)}">${esc(h.nombre)}</option>`).join('');
      calSel.value = calFiltro;
      eventosMes = await api(`/api/eventos?mes=${calAnio}-${pad(calMes + 1)}${calFiltro ? '&huerta=' + calFiltro : ''}`);
      $('#cal-titulo').textContent = nombreMes();
      const h = huertasLista.find(x => x.id === calFiltro);
      $('#screen-calendario .screen-head p').textContent = `${nombreMes()} · ${h ? h.nombre : 'Todas las huertas'}`;
      dibujarCalendario();
    } catch (e) { toast(e.message); }
  }
  $('#r-calendario').addEventListener('change', cargarCalendario);

  calNav.addEventListener('click', e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    calMes += Number(b.dataset.m);
    if (calMes < 0) { calMes = 11; calAnio--; }
    if (calMes > 11) { calMes = 0; calAnio++; }
    cargarCalendario();
  });
  calSel.onchange = () => { calFiltro = calSel.value; cargarCalendario(); };

  // Salta al mes de una fecha 'AAAA-MM-DD' y recarga
  const irAFecha = f => { calAnio = Number(f.slice(0, 4)); calMes = Number(f.slice(5, 7)) - 1; cargarCalendario(); };

  $('#screen-calendario .screen-head .btn').onclick = () => {
    if (!huertasLista.length) return toast('Primero crea una huerta');
    const actual = huertasLista.find(h => h.id === calFiltro);
    modal('Nuevo evento', [
      { name: 'tipo', label: 'Tipo', options: ['Siembra', 'Cosecha'] },
      { name: 'cultivo', label: 'Cultivo', ph: 'Ej. tomate' },
      { name: 'fecha', label: 'Fecha', type: 'date', value: `${calAnio}-${pad(calMes + 1)}-01` },
      { name: 'lote', label: 'Lote', options: ['Lote A', 'Lote B', 'Lote C'] },
      { name: 'huerta', label: 'Huerta', options: huertasLista.map(h => h.nombre), value: actual ? actual.nombre : undefined }
    ], 'Guardar', v => {
      const h = huertasLista.find(x => x.nombre === v.huerta);
      api('/api/eventos', {
        method: 'POST',
        body: JSON.stringify({ tipo: v.tipo, cultivo: v.cultivo, fecha: v.fecha, lote: v.lote, huerta: h.id }),
      })
        .then(() => { toast('Evento agregado'); irAFecha(v.fecha); })
        .catch(e => toast(e.message));
    });
  };

  // Editar y eliminar desde la lista lateral (solo coordinadores y organizador)
  calSide.addEventListener('click', async e => {
    const b = e.target.closest('[data-acc]');
    if (!b) return;
    const ev = eventosMes.find(x => x.id === b.dataset.id);
    if (!ev) return;
    if (b.dataset.acc === 'eliminar') {
      if (!confirm(`¿Eliminar "${ev.tipo} de ${ev.cultivo}"?`)) return;
      try {
        await api('/api/eventos/' + ev.id, { method: 'DELETE' });
        toast('Evento eliminado');
        cargarCalendario();
      } catch (err) { toast(err.message); }
    } else {
      modal('Editar evento', [
        { name: 'tipo', label: 'Tipo', options: ['Siembra', 'Cosecha'], value: ev.tipo },
        { name: 'cultivo', label: 'Cultivo', value: ev.cultivo },
        { name: 'fecha', label: 'Fecha', type: 'date', value: ev.fecha.slice(0, 10) },
        { name: 'lote', label: 'Lote', options: ['Lote A', 'Lote B', 'Lote C'], value: ev.lote }
      ], 'Guardar', v => {
        api('/api/eventos/' + ev.id, { method: 'PUT', body: JSON.stringify(v) })
          .then(() => { toast('Evento actualizado'); irAFecha(v.fecha); })
          .catch(err => toast(err.message));
      });
    }
  });

  /* ---------- ACTIVIDADES ---------- */
  const feed = $('.feed');

  function actividadItem(a) {
    const ini = a.creadoPor ? a.creadoPor.nombre.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase() : '?';
    const nombre = a.creadoPor ? a.creadoPor.nombre : 'Alguien';
    const fecha = new Date(a.fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
    // Nombre accesible que distingue cada actividad de las demás
    const etiqueta = esc(`${a.tipo.toLowerCase()} del ${fecha}`);
    const gestion = esCoordinador()
      ? `<button class="icon-btn edit" data-acc="editar" title="Editar" aria-label="Editar actividad de ${etiqueta}">✎</button><button class="icon-btn del" data-acc="eliminar" title="Eliminar" aria-label="Eliminar actividad de ${etiqueta}">✕</button>`
      : '';
    return `<div class="feed-item" data-id="${esc(a.id)}">
      <div class="feed-avatar">${esc(ini)}</div>
      <div style="flex:1">
        <b>${esc(nombre)}</b> registró <b>${esc(a.tipo.toLowerCase())}</b>
        <div class="feed-time">${esc(fecha)}${a.huerta ? ' · ' + esc(a.huerta) : ''}</div>
        <div class="feed-desc">${esc(a.descripcion)}</div>
        <div style="margin-top:10px;display:flex;gap:10px;align-items:center">
          <button class="btn btn-sm ${a.asistire ? 'btn-ghost' : 'btn-solid'}" data-acc="asistir" aria-label="${a.asistire ? 'Ya no asistiré' : 'Sí quiero estar'}: ${etiqueta}">${a.asistire ? 'Ya no asistiré' : 'Sí quiero estar'}</button>
          <span class="feed-time">${a.asistentes} ${a.asistentes === 1 ? 'persona asistirá' : 'personas asistirán'}</span>
        </div>
      </div>
      <div class="row-actions">${gestion}</div>
    </div>`;
  }

  async function cargarActividades() {
    if (!sesion) return;
    try {
      const lista = await api('/api/actividades');
      feed.innerHTML = lista.length
        ? lista.map(actividadItem).join('')
        : '<p style="color:var(--soil-light);font-size:13.5px;padding:16px 0">Todavía no hay actividades registradas.</p>';
    } catch (e) { toast(e.message); }
  }
  // Cada vez que se abre la pantalla se recarga la lista
  $('#r-actividades').addEventListener('change', cargarActividades);

  // Registrar actividad (solo coordinadores y organizador ven este formulario)
  $('.act-form .btn').onclick = async () => {
    const tipo = $('.act-form select').value, fecha = $('.act-form input[type=date]').value, desc = $('.act-form textarea');
    if (!desc.value.trim()) return toast('Describe la actividad');
    try {
      await api('/api/actividades', {
        method: 'POST',
        body: JSON.stringify({ tipo, descripcion: desc.value.trim(), ...(fecha ? { fecha: fecha + 'T12:00:00Z' } : {}) }),
      });
      desc.value = '';
      toast('Actividad registrada');
      cargarActividades();
    } catch (e) { toast(e.message); }
  };

  // Botones de cada actividad: asistir, editar y eliminar
  feed.addEventListener('click', async e => {
    const b = e.target.closest('[data-acc]');
    if (!b) return;
    const item = b.closest('.feed-item'), id = item.dataset.id;
    try {
      if (b.dataset.acc === 'asistir') {
        const yaVoy = b.textContent.trim() === 'Ya no asistiré';
        await api(`/api/actividades/${id}/asistir`, { method: yaVoy ? 'DELETE' : 'POST' });
        toast(yaVoy ? 'Quitaste tu asistencia' : '¡Te esperamos!');
      } else if (b.dataset.acc === 'editar') {
        const nueva = prompt('Editar descripción de la actividad:', $('.feed-desc', item).textContent);
        if (nueva === null || !nueva.trim()) return;
        await api('/api/actividades/' + id, { method: 'PUT', body: JSON.stringify({ descripcion: nueva.trim() }) });
        toast('Actividad actualizada');
      } else if (b.dataset.acc === 'eliminar') {
        if (!confirm('¿Eliminar esta actividad?')) return;
        await api('/api/actividades/' + id, { method: 'DELETE' });
        toast('Actividad eliminada');
      }
      cargarActividades();
    } catch (err) { toast(err.message); }
  });

  /* ---------- FORO ---------- */
  const list = $('.forum-list'), box = $('#screen-foro').lastElementChild, title = $('h3', box);
  let temaActual = null;

  // Se quitan los temas y respuestas de ejemplo del HTML: ahora vienen de la base de datos
  list.innerHTML = '';
  $$('.reply', box).forEach(r => r.remove());
  title.textContent = '';

  const fechaHora = f => new Date(f).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  const autorDe = a => (a ? a.nombre : 'Usuario eliminado');

  // Zona donde se pinta el tema abierto, y el formulario para responder (lo pueden usar todos)
  const detalleEl = document.createElement('div');
  const form = document.createElement('div');
  form.style.marginTop = '14px';
  form.innerHTML = '<div class="field"><textarea rows="2" maxlength="1000" placeholder="Escribe tu respuesta..." aria-label="Tu respuesta"></textarea></div><button class="btn btn-solid btn-sm">Responder</button>';
  box.appendChild(detalleEl);
  box.appendChild(form);

  function sinTemas() {
    temaActual = null;
    title.textContent = '';
    detalleEl.innerHTML = '<p style="color:var(--soil-light);font-size:13.5px">Todavía no hay temas. Abre el primero con «+ Nuevo tema».</p>';
    form.style.display = 'none';
  }

  function pintarTema(t) {
    temaActual = t.id;
    title.textContent = t.titulo;
    const coord = esCoordinador();
    detalleEl.innerHTML =
      `<div class="reply" style="border-left-color:var(--leaf)">
        <b>${esc(autorDe(t.autor))}</b> <span class="feed-time">${esc(fechaHora(t.creado))}${t.huerta ? ' · ' + esc(t.huerta.nombre) : ''}</span>
        <p style="white-space:pre-wrap">${esc(t.mensaje)}</p>
        ${coord ? '<button class="btn btn-ghost btn-sm" style="margin-top:8px" data-acc="borrar-tema">Eliminar tema</button>' : ''}
      </div>` +
      t.respuestas.map(r => `<div class="reply" data-rid="${esc(r.id)}">
        <b>${esc(autorDe(r.autor))}</b> <span class="feed-time">${esc(fechaHora(r.creado))}</span>
        <p style="white-space:pre-wrap">${esc(r.texto)}</p>
        ${coord ? `<button class="icon-btn del" style="margin-top:6px" data-acc="borrar-resp" title="Eliminar respuesta" aria-label="Eliminar respuesta de ${esc(autorDe(r.autor))}">✕</button>` : ''}
      </div>`).join('');
    form.style.display = '';
    // El tema abierto se marca con color de fondo y con aria-current
    $$('.thread', list).forEach(el => {
      const activo = el.dataset.id === t.id;
      el.style.background = activo ? 'rgba(78,107,62,.08)' : '';
      if (activo) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
  }

  async function abrirTema(id) {
    try { pintarTema(await api('/api/temas/' + id)); } catch (e) { toast(e.message); }
  }

  // Carga la lista de temas y abre uno: el pedido, el que estaba abierto o el primero
  async function cargarForo(seleccionar) {
    if (!sesion) return;
    try {
      const temas = await api('/api/temas');
      list.innerHTML = temas.map(t => `<div class="thread" data-id="${esc(t.id)}">
        <div><div class="thread-title">${esc(t.titulo)}</div>
        <div class="thread-meta">Iniciado por ${esc(autorDe(t.autor))}${t.huerta ? ' · ' + esc(t.huerta.nombre) : ''}</div></div>
        <div class="thread-stats"><b>${t.numRespuestas}</b>respuesta${t.numRespuestas === 1 ? '' : 's'}</div></div>`).join('');
      const objetivo = [seleccionar, temaActual].find(id => id && temas.some(t => t.id === id)) || (temas[0] && temas[0].id);
      if (objetivo) await abrirTema(objetivo); else sinTemas();
    } catch (e) { toast(e.message); }
  }
  // Cada vez que se abre el foro se recarga
  $('#r-foro').addEventListener('change', () => cargarForo());

  list.addEventListener('click', e => { const t = e.target.closest('.thread'); if (t) abrirTema(t.dataset.id); });

  // Responder: cualquier usuario con sesión
  $('.btn', form).onclick = async () => {
    const ta = $('textarea', form), texto = ta.value.trim();
    if (!texto) return toast('Escribe una respuesta');
    try {
      await api(`/api/temas/${temaActual}/respuestas`, { method: 'POST', body: JSON.stringify({ texto }) });
      ta.value = '';
      toast('Respuesta publicada');
      cargarForo(temaActual);
    } catch (e) { toast(e.message); }
  };

  // Moderación: eliminar un tema o una respuesta (solo coordinadores y organizador ven estos botones)
  detalleEl.addEventListener('click', async e => {
    const b = e.target.closest('[data-acc]');
    if (!b) return;
    try {
      if (b.dataset.acc === 'borrar-tema') {
        if (!confirm('¿Eliminar este tema y todas sus respuestas?')) return;
        await api('/api/temas/' + temaActual, { method: 'DELETE' });
        toast('Tema eliminado');
        temaActual = null;
      } else {
        if (!confirm('¿Eliminar esta respuesta?')) return;
        await api(`/api/temas/${temaActual}/respuestas/${b.closest('.reply').dataset.rid}`, { method: 'DELETE' });
        toast('Respuesta eliminada');
      }
      cargarForo(temaActual);
    } catch (err) { toast(err.message); }
  });

  // Nuevo tema: cualquier usuario con sesión
  $('#screen-foro .screen-head .btn').onclick = async () => {
    try {
      if (!huertasLista.length) huertasLista = await api('/api/huertas');
    } catch (e) { return toast(e.message); }
    if (!huertasLista.length) return toast('Primero un coordinador debe crear una huerta');
    modal('Nuevo tema', [
      { name: 't', label: 'Título', ph: '¿Qué quieres preguntar o compartir?' },
      { name: 'm', label: 'Mensaje', area: true },
      { name: 'h', label: 'Huerta', options: huertasLista.map(h => h.nombre) }
    ], 'Publicar', v => {
      const h = huertasLista.find(x => x.nombre === v.h);
      api('/api/temas', { method: 'POST', body: JSON.stringify({ titulo: v.t, mensaje: v.m, huerta: h.id }) })
        .then(t => { toast('Tema publicado'); cargarForo(t.id); })
        .catch(e => toast(e.message));
    });
  };

  /* ---------- BIBLIOTECA ---------- */
  const cats = ['Siembra', 'Compostaje', 'Plagas naturales', 'Diseño de huerta', 'Diseño de huerta', 'Siembra'];
  $$('.guide-card').forEach((c, i) => { c.dataset.cat = cats[i] || ''; c.onclick = () => toast('Guía: ' + $('h3', c).textContent); });
  $$('.chip').forEach(ch => ch.onclick = () => {
    $$('.chip').forEach(x => x.classList.toggle('active', x === ch));
    const c = ch.textContent.trim();
    $$('.guide-card').forEach(g => g.style.display = (c === 'Todas' || g.dataset.cat === c) ? '' : 'none');
  });

  /* ---------- ACCESIBILIDAD (WCAG 2.2) ---------- */
  const ast = document.createElement('style');
  ast.textContent = `.skip-link{position:absolute;left:8px;top:-60px;background:var(--soil);color:#fff;padding:10px 16px;border-radius:3px;z-index:200;font-weight:600}
  .skip-link:focus{top:8px}
  :focus-visible{outline:3px solid var(--soil);outline-offset:2px}
  .sidebar :focus-visible{outline-color:var(--sun)}
  .field input,.field select,.field textarea,td input,td select{border-color:var(--soil-light)}
  [aria-invalid=true]{border-color:var(--tomato)!important;border-width:2px!important}
  .field-error{color:#8A3A1F;font-size:12.5px;font-weight:600;margin-top:4px}
  .role-pick label{position:relative}
  .role-pick input{display:block;position:absolute;opacity:0;width:1px;height:1px}
  .role-pick label:has(input:focus-visible){outline:3px solid var(--soil);outline-offset:2px}
  .icon-btn,.chip,.admin-tab{min-width:24px;min-height:24px}
  @media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}`;
  document.head.appendChild(ast);

  const skip = document.createElement('a');
  skip.className = 'skip-link'; skip.href = '#contenido'; skip.textContent = 'Saltar al contenido principal';
  document.body.prepend(skip);
  const mainEl = $('.main');
  mainEl.id = 'contenido'; mainEl.setAttribute('role', 'main'); mainEl.tabIndex = -1;
  $('.sidebar').setAttribute('role', 'navigation'); $('.sidebar').setAttribute('aria-label', 'Navegación principal');
  $('.admin-tabs').setAttribute('role', 'tablist');
  $$('.admin-panel').forEach(p => p.setAttribute('role', 'tabpanel'));
  // Pestañas del panel: cada pestaña apunta a su panel, y se recorren con las flechas
  $$('.admin-tab').forEach(t => { t.id = 'tab-' + t.dataset.admin; t.setAttribute('aria-controls', 'admin-' + t.dataset.admin); });
  $$('.admin-panel').forEach(p => p.setAttribute('aria-labelledby', 'tab-' + p.id.replace('admin-', '')));
  $('.admin-tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const tabs = $$('.admin-tab'), i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    n.focus(); n.click();
  });
  $('#admin-usuarios table').setAttribute('aria-label', 'Usuarios registrados');
  $('#admin-huertas table').setAttribute('aria-label', 'Huertas registradas');
  $('#toast').setAttribute('role', 'status'); $('#toast').setAttribute('aria-live', 'polite');
  ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].forEach((d, i) => $$('.cal-dow')[i].setAttribute('aria-label', d));
  $('.role-pick').setAttribute('role', 'radiogroup'); $('.role-pick').setAttribute('aria-label', '¿Cómo quieres participar?');
  const ct = $$('input[type=text]', card);
  ct[0].autocomplete = 'name'; $('input[type=email]', card).autocomplete = 'email'; $('input[type=password]', card).autocomplete = 'new-password';
  [...ct, $('input[type=email]', card), $('input[type=password]', card)].forEach(i => i.setAttribute('aria-required', 'true'));

  let uidN = 0;
  function enhance() {
    $$('.thread,.guide-card,.new-huerta-card,.chip,.auth-toggle div,.admin-tab,.nav-item').forEach(el => {
      if (el.dataset.a) return;
      el.dataset.a = '1';
      el.tabIndex = 0;
      el.setAttribute('role', el.classList.contains('admin-tab') ? 'tab' : 'button');
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
    });
    $$('.field').forEach(f => {
      const l = $('label', f), c = $('input:not([type=radio]),select,textarea', f);
      if (l && c && !l.htmlFor) { if (!c.id) c.id = 'c' + (++uidN); l.htmlFor = c.id; }
    });
    $$('.admin-panel tbody tr').forEach(tr => {
      const ths = $$('th', tr.closest('table'));
      $$('input,select', tr).forEach(c => { if (!c.hasAttribute('aria-label')) c.setAttribute('aria-label', ths[c.closest('td').cellIndex].textContent.trim()); });
      $$('.icon-btn', tr).forEach(b => { if (!b.hasAttribute('aria-label')) b.setAttribute('aria-label', (b.classList.contains('del') ? 'Eliminar ' : 'Editar ') + ($('input', tr).value || 'registro')); });
    });
    $$('th').forEach(t => t.setAttribute('scope', 'col'));
    $$('.guide-icon,.feed-avatar').forEach(e => e.setAttribute('aria-hidden', 'true'));
    $$('.cal-side h3,.guide-card h3,#screen-foro h3').forEach(h => { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '2'); });
  }
  function sync() {
    $$('.nav-item').forEach(l => { const r = $('#' + l.htmlFor); if (r && r.checked) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); });
    $$('.admin-tab').forEach(t => t.setAttribute('aria-selected', t.classList.contains('active')));
    $$('.chip,.auth-toggle div').forEach(t => t.setAttribute('aria-pressed', t.classList.contains('active')));
  }
  document.addEventListener('click', sync);
  document.addEventListener('change', e => {
    if (!e.target.classList.contains('screen-radio')) return;
    sync();
    // Al cambiar de pantalla se actualiza el título de la página y el foco pasa al encabezado
    const h = $('#screen-' + e.target.id.slice(2) + ' h1');
    if (h) { document.title = h.textContent + ' — Raíz Común'; h.tabIndex = -1; h.focus(); }
  });
  new MutationObserver(enhance).observe(document.body, { childList: true, subtree: true });
  enhance(); sync();

  /* ---------- SESIÓN Y ROLES ---------- */
  // El rol ya no se elige al registrarse: toda cuenta nueva es vecino
  $('.role-pick').closest('.field').remove();

  const salir = document.createElement('button');
  salir.className = 'btn btn-ghost btn-sm';
  salir.textContent = 'Cerrar sesión';
  salir.style.cssText = 'margin-top:14px;color:var(--paper);border-color:rgba(255,255,255,.35)';
  function cerrarSesion(mensaje = 'Sesión cerrada') {
    clearTimeout(avisoSesion);
    localStorage.removeItem('token');
    sesion = null;
    currentUser = '';
    aplicarRol();
    go('registro');
    toast(mensaje);
  }
  salir.onclick = () => cerrarSesion();
  $('.sidebar-foot').before(salir);

  function aplicarRol() {
    const dentro = !!sesion;
    const coord = esCoordinador();

    // Menú: sin sesión solo el registro; el panel administrativo solo para coordinadores
    $$('.nav-item').forEach(l => {
      const id = l.htmlFor;
      const visible = id === 'r-registro' ? !dentro : id === 'r-admin' ? coord : dentro;
      l.style.display = visible ? '' : 'none';
    });
    salir.style.display = dentro ? '' : 'none';

    // Botones de gestión: solo coordinadores y organizador
    // (el foro lo pueden usar todos, y la moderación se decide al pintar cada tema)
    ['#screen-huertas .screen-head .btn', '.new-huerta-card',
     '#screen-calendario .screen-head .btn', '.act-form'].forEach(sel =>
      $$(sel).forEach(e => { e.style.display = coord ? '' : 'none'; }));
  }
  aplicarRol();

  updateCounts();
})();