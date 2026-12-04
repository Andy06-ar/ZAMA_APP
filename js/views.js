/*
 * views.js — plantillas de las secciones.
 *
 * renderPage sustituye #appContent y el título del documento.
 * Cada función devuelve un string HTML. Los botones llevan atributos
 * data-add, data-edit, data-delete y data-go para que app.js los atienda.
 *
 * Los textos de tendencia, la gráfica de servicios y la actividad reciente
 * del dashboard son contenido ilustrativo: no se calculan con los registros.
 */
import { $, money, dateLabel, initials, escapeHTML, todayISO, statusBadge } from "./utils.js";
import { API_BASE, currentUser } from "./api.js";

const titleMap = {dashboard:"Dashboard",clientes:"Clientes",citas:"Citas",servicios:"Servicios",empleados:"Empleados",usuarios:"Usuarios",configuracion:"Configuración"};

/**
 * Dibuja la sección solicitada.
 * @param {string} page Clave de navegación.
 * @param {{clientes: object[], citas: object[], servicios: object[], empleados: object[], usuarios: object[]}} data
 */
export function renderPage(page, data) {
  const root=$("#appContent");
  root.innerHTML = page==="dashboard" ? dashboard(data) : page==="citas" ? appointments(data) : page==="clientes" ? clients(data) : page==="servicios" ? services(data) : page==="empleados" ? employees(data) : page==="usuarios" ? users(data) : settings();
  document.title=`${titleMap[page]||"SPA ZAMA"} | SPA ZAMA`;
}

/** Encabezado reutilizado por los listados y por configuración. action es HTML del botón principal. */
function header(title, subtitle, action="") {
  return `<div class="page-header"><div><p class="eyebrow">SPA ZAMA · Administración</p><h1 class="page-title">${title}</h1><p class="page-subtitle">${subtitle}</p></div><div class="page-header-actions">${action}</div></div>`;
}

/**
 * Dashboard. Los conteos de clientes, citas de hoy, servicios y empleados sí usan data.
 * Las variaciones "+12%" y "+8%", el anillo y la actividad reciente son texto fijo.
 */
function dashboard(d) {
  const active=d.clientes.length, today=d.citas.filter(x=>x.fecha===todayISO()).length, serviceCount=d.servicios.filter(x=>x.activo!==false).length, employeeCount=d.empleados.filter(x=>x.activo!==false).length;
  const todayAppts=d.citas.filter(x=>x.fecha===todayISO()).sort((a,b)=>a.hora.localeCompare(b.hora)).slice(0,4);
  const days=["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
  const now=new Date(), month=now.getMonth(), year=now.getFullYear(), first=new Date(year,month,1), offset=first.getDay(), count=new Date(year,month+1,0).getDate();
  let cells=days.map(x=>`<div class="calendar-day">${x}</div>`).join("");
  for(let i=0;i<offset;i++) cells+=`<div class="calendar-date muted"></div>`;
  for(let day=1;day<=count;day++){ const dt=new Date(year,month,day), iso=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`, has=d.citas.some(x=>x.fecha===iso); cells+=`<button class="calendar-date ${day===now.getDate()?"today":""} ${has?"has-event":""}" data-calendar-date="${iso}">${day}</button>`; }
  const monthName=now.toLocaleDateString("es-MX",{month:"long",year:"numeric"});
  const apptRows=todayAppts.length?todayAppts.map(a=>{const c=d.clientes.find(x=>x.id==a.clienteId),s=d.servicios.find(x=>x.id==a.servicioId);return `<div class="appointment-row"><div class="avatar">${initials(c?.nombre)}</div><div><strong>${escapeHTML(c?.nombre||"Cliente")}</strong><small>${escapeHTML(s?.nombre||"Servicio")}</small></div><span class="appointment-time">${escapeHTML(a.hora)}</span>${statusBadge(a.estado)}</div>`}).join(""):`<div class="empty-state">No hay citas para hoy.</div>`;
  return `<section class="welcome-banner"><div class="welcome-copy"><p class="eyebrow">Tu espacio de bienestar</p><h1>Bienvenido de nuevo,<span>${escapeHTML(currentUser()?.nombre||"Recepción")}</span></h1><p>Gestiona SPA ZAMA de manera fácil y eficiente.</p><div class="welcome-note">Un día para cuidar cada detalle.</div></div></section>
  <div class="stats-grid">
    ${stat("♙",active,"Clientes registrados","+12% este mes")}
    ${stat("▦",today,"Citas para hoy","+8% esta semana",true)}
    ${stat("✿",serviceCount,"Servicios disponibles","Catálogo activo")}
    ${stat("♧",employeeCount,"Empleados activos","Equipo SPA ZAMA",true)}
  </div>
  <div class="dashboard-grid">
    <section class="card card-pad"><div class="card-heading"><div><h3>Calendario de citas</h3><p>${monthName}</p></div><button class="btn btn-ghost" data-go="citas">Ver calendario →</button></div><div class="calendar">${cells}</div></section>
    <section class="card card-pad"><div class="card-heading"><div><h3>Próximas citas</h3><p>Agenda del día</p></div><button class="btn btn-ghost" data-go="citas">Ver todas →</button></div><div class="appointment-list">${apptRows}</div></section>
    <section class="card card-pad"><div class="card-heading"><div><h3>Acciones rápidas</h3><p>Atajos frecuentes</p></div></div><div class="quick-grid">
      <button class="quick-action" data-add="clientes"><span>♙＋</span><strong>Registrar cliente</strong></button>
      <button class="quick-action" data-add="citas"><span>▦＋</span><strong>Agendar cita</strong></button>
      <button class="quick-action" data-add="servicios"><span>✿</span><strong>Agregar servicio</strong></button>
      <button class="quick-action" data-add="empleados"><span>♧＋</span><strong>Registrar empleado</strong></button>
    </div></section>
  </div>
  <div class="dashboard-bottom">
    <section class="card card-pad"><div class="card-heading"><div><h3>Servicios más reservados</h3><p>Distribución ilustrativa</p></div></div><div class="donut-wrap"><div class="donut"></div><div class="legend">${legend("Masajes","62%","#4F6A57")}${legend("Faciales","22%","#DCCFC0")}${legend("Corporales","10%","#B8C0A8")}${legend("Otros","6%","#E9DED1")}</div></div></section>
    <section class="card card-pad"><div class="card-heading"><div><h3>Actividad reciente</h3><p>Movimientos del sistema</p></div></div><div class="activity-list"><div class="activity-item"><i class="activity-line"></i><div>Nueva cita agendada<small>Hace 15 minutos</small></div></div><div class="activity-item"><i class="activity-line"></i><div>Cliente registrado<small>Hace 1 hora</small></div></div><div class="activity-item"><i class="activity-line"></i><div>Servicio actualizado<small>Hace 2 horas</small></div></div></div></section>
    <section class="welcome-banner" style="min-height:190px;margin:0;align-items:flex-end"><div class="welcome-copy"><p class="eyebrow">SPA ZAMA</p><h1 style="font-size:29px">Cuidamos de ti</h1><p>Bienestar en cada detalle.</p></div></section>
  </div>`;
}

/** Tarjeta de indicador. sand cambia el fondo del icono a arena. trend es texto fijo, no un cálculo. */
function stat(icon,value,label,trend,sand=false){return `<article class="card stat-card"><div class="stat-icon ${sand?"sand":""}">${icon}</div><div><div class="stat-value">${value}</div><div class="stat-label">${label}</div><div class="stat-trend">↗ ${trend}</div></div></article>`}

function legend(name,value,color){return `<div class="legend-item"><span class="legend-label"><i class="legend-dot" style="background:${color}"></i>${name}</span><strong>${value}</strong></div>`}

/** Listado de clientes. El badge "Activo" es fijo: el registro de cliente no tiene campo de estado. */
function clients(d) {
  const rows=d.clientes.map(c=>`<tr><td><div class="person-cell"><div class="avatar">${initials(c.nombre)}</div><div><strong>${escapeHTML(c.nombre)}</strong><small>${escapeHTML(c.email||"Sin correo")}</small></div></div></td><td>${escapeHTML(c.telefono||"—")}</td><td>${dateLabel(c.cumpleanos)}</td><td><span class="badge badge-activo">Activo</span></td><td><div class="row-actions"><button data-edit="clientes" data-id="${c.id}">Editar</button><button data-delete="clientes" data-id="${c.id}">Eliminar</button></div></td></tr>`).join("");
  return `${header("Clientes","Administra la información y el historial de tus clientes.",`<button class="btn btn-primary" data-add="clientes">＋ Nuevo cliente</button>`)}
  <section class="card page-card"><div class="toolbar"><div class="toolbar-left"><input class="filter-search" id="tableSearch" placeholder="Buscar por nombre o correo..."></div><div class="toolbar-right"><span class="muted">${d.clientes.length} registros</span></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Cliente</th><th>Teléfono</th><th>Fecha de nacimiento</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="filterRows">${rows||emptyRow(5)}</tbody></table></div></section>`;
}

/** Agenda completa, ordenada por fecha y hora. El filtro de estado lo aplica app.js sobre el texto de la fila. */
function appointments(d) {
  const rows=[...d.citas].sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora)).map(a=>{const c=d.clientes.find(x=>x.id==a.clienteId),s=d.servicios.find(x=>x.id==a.servicioId),e=d.empleados.find(x=>x.id==a.empleadoId);return `<tr><td>${dateLabel(a.fecha)}</td><td><strong>${escapeHTML(a.hora)}</strong></td><td><div class="person-cell"><div class="avatar">${initials(c?.nombre)}</div><strong>${escapeHTML(c?.nombre||"Cliente")}</strong></div></td><td>${escapeHTML(s?.nombre||"—")}</td><td>${escapeHTML(e?.nombre||"—")}</td><td>${statusBadge(a.estado)}</td><td><div class="row-actions"><button data-edit="citas" data-id="${a.id}">Editar</button><button data-delete="citas" data-id="${a.id}">Eliminar</button></div></td></tr>`}).join("");
  return `${header("Citas","Organiza la agenda y da seguimiento a cada tratamiento.",`<button class="btn btn-primary" data-add="citas">＋ Agendar cita</button>`)}
  <section class="card page-card"><div class="toolbar"><div class="toolbar-left"><input class="filter-search" id="tableSearch" placeholder="Buscar cliente o servicio..."><select id="statusFilter"><option value="">Todos los estados</option><option>Confirmada</option><option>Pendiente</option><option>Completada</option><option>Cancelada</option></select></div><div class="toolbar-right"><span class="muted">${d.citas.length} citas registradas</span></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Fecha</th><th>Hora</th><th>Cliente</th><th>Servicio</th><th>Empleado</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="filterRows">${rows||emptyRow(7)}</tbody></table></div></section>`;
}

function services(d) {
  const cards=d.servicios.map(s=>`<article class="card service-card"><div class="service-symbol">✿</div><div class="card-heading"><span class="badge ${s.activo===false?"badge-inactivo":"badge-activo"}">${s.activo===false?"Inactivo":"Disponible"}</span><div class="row-actions"><button data-edit="servicios" data-id="${s.id}">Editar</button><button data-delete="servicios" data-id="${s.id}">Eliminar</button></div></div><h3>${escapeHTML(s.nombre)}</h3><p>${escapeHTML(s.descripcion||"Sin descripción")}</p><div class="service-meta"><span>${escapeHTML(s.categoria)} · ${s.duracion} min</span><strong>${money(s.precio)}</strong></div></article>`).join("");
  return `${header("Servicios","Gestiona los tratamientos, sus precios y duración.",`<button class="btn btn-primary" data-add="servicios">＋ Nuevo servicio</button>`)}<div class="toolbar"><input class="filter-search" id="tableSearch" placeholder="Buscar servicio..."><span class="muted">${d.servicios.length} servicios</span></div><div class="service-grid" id="serviceGrid">${cards||`<div class="card empty-state">No hay servicios registrados.</div>`}</div>`;
}

function employees(d) {
  const cards=d.empleados.map(e=>`<article class="card employee-card"><div class="avatar">${initials(e.nombre)}</div><div class="card-heading"><span class="badge ${e.activo===false?"badge-inactivo":"badge-activo"}">${e.activo===false?"Inactivo":"Activo"}</span><div class="row-actions"><button data-edit="empleados" data-id="${e.id}">Editar</button><button data-delete="empleados" data-id="${e.id}">Eliminar</button></div></div><h3>${escapeHTML(e.nombre)}</h3><p>${escapeHTML(e.puesto)} · ${escapeHTML(e.especialidad)}</p><p>${escapeHTML(e.email)}<br>${escapeHTML(e.telefono)}<br>Horario: ${escapeHTML(e.horario)}</p></article>`).join("");
  return `${header("Empleados","Consulta al equipo, sus especialidades y horarios.",`<button class="btn btn-primary" data-add="empleados">＋ Nuevo empleado</button>`)}<div class="toolbar"><input class="filter-search" id="tableSearch" placeholder="Buscar empleado..."><span class="muted">${d.empleados.length} integrantes</span></div><div class="employee-grid" id="employeeGrid">${cards||`<div class="card empty-state">No hay empleados registrados.</div>`}</div>`;
}

/**
 * Listado de usuarios del sistema (quienes inician sesión), distinto de clientes y empleados.
 * Nunca muestra contraseñas. El buscador de tableSearch filtra las filas de #filterRows.
 */
function users(d) {
  const rows=(d.usuarios||[]).map(u=>`<tr><td><div class="person-cell"><div class="avatar">${initials(u.nombre)}</div><div><strong>${escapeHTML(u.nombre)}</strong><small>${escapeHTML(u.email||"Sin correo")}</small></div></div></td><td>${escapeHTML(u.rol||"—")}</td><td><span class="badge ${u.activo===false?"badge-inactivo":"badge-activo"}">${u.activo===false?"Inactivo":"Activo"}</span></td><td><div class="row-actions"><button data-edit="usuarios" data-id="${u.id}">Editar</button><button data-delete="usuarios" data-id="${u.id}">Eliminar</button></div></td></tr>`).join("");
  return `${header("Usuarios","Administra quién tiene acceso al sistema y con qué rol.",`<button class="btn btn-primary" data-add="usuarios">＋ Nuevo usuario</button>`)}
  <section class="card page-card"><div class="toolbar"><div class="toolbar-left"><input class="filter-search" id="tableSearch" placeholder="Buscar por nombre, correo o rol..."></div><div class="toolbar-right"><span class="muted">${(d.usuarios||[]).length} usuarios</span></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="filterRows">${rows||emptyRow(4)}</tbody></table></div></section>`;
}

/*
 * Configuración de solo lectura. Los campos disabled muestran valores fijos.
 * El botón #resetDemo lo atiende app.js y afecta únicamente a localStorage.
 */
function settings(){return `${header("Configuración","Preferencias generales del sistema y conexión de datos.")}<div class="settings-grid"><section class="card card-pad"><div class="card-heading"><h3>Identidad del negocio</h3></div><p class="muted">SPA ZAMA · Belleza · Bienestar · Equilibrio</p><div class="field"><label>Nombre comercial</label><input value="SPA ZAMA" disabled></div><div class="field"><label>Moneda</label><input value="Peso mexicano (MXN)" disabled></div><p class="muted">La identidad visual utiliza la paleta oficial del proyecto.</p></section><section class="card card-pad"><div class="card-heading"><h3>Conexión de datos</h3></div><p class="muted">La aplicación intenta conectarse a la API local. Si no está disponible, utiliza datos de demostración guardados en este navegador.</p><div class="field"><label>URL base de API</label><input value="${escapeHTML(API_BASE)}" disabled></div><button class="btn btn-secondary" id="resetDemo">Restablecer datos de demostración</button></section></div>`}

/** Fila vacía de una tabla. cols debe coincidir con el número de encabezados. */
function emptyRow(cols){return `<tr><td colspan="${cols}"><div class="empty-state"><strong>Sin registros</strong>No hay información para mostrar.</div></td></tr>`}
