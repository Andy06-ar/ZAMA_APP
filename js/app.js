/*
 * app.js — orquestación de la interfaz.
 *
 * Arranque:
 *   1. initializeApi decide si esta sesión usa la API o el modo demostración.
 *   2. refresh carga los cinco recursos y views.renderPage pinta la sección actual.
 *
 * Comunicación entre módulos:
 *   - api.js lee y escribe (API preparada o localStorage).
 *   - views.js recibe el objeto data y devuelve HTML dentro de #appContent.
 *   - forms.js abre el modal y devuelve el payload al callback de alta o edición.
 *   - utils.js aporta selectores y el aviso toast.
 *
 * Los clics de navegación, alta, edición y baja se resuelven por delegación
 * sobre atributos data-page, data-go, data-add, data-edit y data-delete.
 * Esos atributos los escriben index.html y las plantillas de views.js.
 */
import * as API from "./api.js";
import { $, $$, toast, initials } from "./utils.js";
import { renderPage } from "./views.js";
import { openForm } from "./forms.js";

/** Sección visible. Valores: dashboard, clientes, citas, servicios, empleados, usuarios, configuracion. */
let page="dashboard";

/** Copia en memoria de los listados. Se reemplaza completa en cada refresh. */
let data={clientes:[],citas:[],servicios:[],empleados:[],usuarios:[]};

const resourcePages=["clientes","citas","servicios","empleados","usuarios"];

/** Vuelve a pedir los recursos y redibuja la página actual. */
async function refresh(){
 try{ for(const r of resourcePages) data[r]=await API.getAll(r); }
 catch(e){ toast(`No se pudieron cargar los datos: ${e.message}`); }
 renderPage(page,data);
}

/**
 * Cambia la sección, marca el botón activo, cierra el menú móvil y recarga datos.
 * @param {string} next Valor de data-page o data-go.
 */
function navigate(next){page=next; $$(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page)); $("#sidebar").classList.remove("open"); refresh();}

function closeModal(){ $("#modalBackdrop").hidden=true; }

/** Alta. El callback persiste, cierra el modal, refresca y avisa. */
function openAdd(resource){openForm(resource,null,data,async payload=>{try{await API.create(resource,payload);closeModal();await refresh();toast("Registro guardado correctamente.");}catch(e){toast(e.message);}});}

/** Edición. Si el id no está en la copia en memoria, no abre el modal. */
function openEdit(resource,id){const record=data[resource].find(x=>String(x.id)===String(id));if(!record)return;openForm(resource,record,data,async payload=>{try{await API.update(resource,id,payload);closeModal();await refresh();toast("Cambios guardados correctamente.");}catch(e){toast(e.message);}});}

/**
 * Baja con confirmación del navegador.
 * @param {string} resource
 * @param {string} id
 */
async function deleteRecord(resource,id){
 const label={clientes:"cliente",citas:"cita",servicios:"servicio",empleados:"empleado",usuarios:"usuario"}[resource];
 if(!confirm(`¿Deseas eliminar este ${label}? Esta acción no se puede deshacer.`))return;
 try{await API.remove(resource,id);await refresh();toast("Registro eliminado.");}catch(e){toast(e.message);}
}

/* Un solo listener reparte las acciones de la interfaz según el elemento más cercano. */
document.addEventListener("click",async e=>{
 const nav=e.target.closest("[data-page]"); if(nav){navigate(nav.dataset.page);return;}
 const go=e.target.closest("[data-go]");if(go){navigate(go.dataset.go);return;}
 const add=e.target.closest("[data-add]");if(add){openAdd(add.dataset.add);return;}
 const edit=e.target.closest("[data-edit]");if(edit){openEdit(edit.dataset.edit,edit.dataset.id);return;}
 const del=e.target.closest("[data-delete]");if(del){deleteRecord(del.dataset.delete,del.dataset.id);return;}
 if(e.target.closest("#modalClose")||e.target.closest("#cancelModal"))closeModal();
 if(e.target.id==="menuToggle")$("#sidebar").classList.toggle("open");
 /* Restablece solo la copia local. No existe una operación equivalente contra un servidor. */
 if(e.target.id==="resetDemo"){if(confirm("¿Restablecer los datos de ejemplo? Se reemplazarán los datos locales.")){localStorage.removeItem("spazama_demo_v1");location.reload();}}
 /* El día del calendario solo abre la vista Citas; no filtra por la fecha pulsada. */
 if(e.target.dataset.calendarDate){navigate("citas");}
});
$("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal();});

/* Filtros locales sobre el HTML ya pintado. No vuelven a consultar datos. */
document.addEventListener("input",e=>{
 if(e.target.id==="tableSearch"){
  const q=e.target.value.toLowerCase();
  $$("#filterRows tr").forEach(row=>row.classList.toggle("hidden",!row.textContent.toLowerCase().includes(q)));
  $$("#serviceGrid .service-card, #employeeGrid .employee-card").forEach(card=>card.classList.toggle("hidden",!card.textContent.toLowerCase().includes(q)));
 }
 /*
  * Búsqueda global: si algún cliente, servicio o empleado contiene el texto,
  * navega a esa sección. No filtra la vista de destino ni revisa las citas ni los usuarios.
  * El orden de preferencia es clientes, luego servicios, luego empleados.
  */
 if(e.target.id==="globalSearch" && e.target.value.trim()){
  const q=e.target.value.toLowerCase();
  const match=[...data.clientes,...data.servicios,...data.empleados].some(x=>JSON.stringify(x).toLowerCase().includes(q));
  if(match){const target=data.clientes.some(x=>JSON.stringify(x).toLowerCase().includes(q))?"clientes":data.servicios.some(x=>JSON.stringify(x).toLowerCase().includes(q))?"servicios":"empleados";navigate(target);}
 }
});
document.addEventListener("change",e=>{
 if(e.target.id==="statusFilter"){
  $$("#filterRows tr").forEach(row=>row.classList.toggle("hidden",!!e.target.value&&!row.textContent.includes(e.target.value)));
 }
});
$("#notificationButton").addEventListener("click",()=>toast("No tienes notificaciones nuevas."));
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#globalSearch").focus();}if(e.key==="Escape")closeModal();});

/* Cerrar sesión: el Backend PHP lo recibe como un POST de formulario con su token CSRF. */
$("#logoutButton").addEventListener("click",()=>{
 const form=document.createElement("form");
 form.method="post"; form.action=new URL("../logout.php",import.meta.url).href;
 const input=document.createElement("input");
 input.type="hidden"; input.name="_csrf"; input.value=API.csrf();
 form.append(input); document.body.append(form); form.submit();
});

/* Muestra en la barra lateral y superior a la persona que inició sesión. */
function showSessionUser(user){
 $(".sidebar-user strong").textContent=user.nombre;
 $(".sidebar-user small").textContent=user.rol||"Personal";
 $(".top-user span:not(.chevron)").textContent=user.nombre;
 $$(".avatar").forEach(a=>{ if(a.closest(".sidebar-user")||a.closest(".top-user")) a.textContent=initials(user.nombre); });
}

const connection=await API.initializeApi();
if(connection.user)showSessionUser(connection.user);
else $("#logoutButton").hidden=true; /* modo demostración: no hay sesión que cerrar */
await refresh();
if(connection.mode==="demo")toast("Modo demostración activo. Abre la app desde el servidor PHP (http://localhost/SPA/ZAMA_APP/) para usar la base de datos.");
