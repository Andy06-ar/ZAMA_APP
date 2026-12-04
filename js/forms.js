/*
 * forms.js — formularios del modal.
 *
 * openForm construye el HTML, lo coloca en #modalBody y, al enviar,
 * entrega un objeto plano al callback que registra app.js.
 * La validación visible es la nativa del navegador (required, type, min).
 * El Backend debe validar de nuevo: la validación del navegador no es suficiente.
 *
 * Citas usa un formulario propio (listas de clientes, servicios y empleados).
 * El resto sale de config.
 */
import { $, escapeHTML, money } from "./utils.js";

/*
 * Definición de campos: [nombre, etiqueta, tipo, obligatorio, opciones].
 * "opciones" solo se usa en los campos de tipo select.
 * Los nombres coinciden con las propiedades que guarda el modo demostración
 * y con las columnas previstas en database/schema.sql.
 */
const config = {
 clientes:{title:"cliente",fields:[["nombre","Nombre completo","text",true],["telefono","Teléfono","tel",true],["email","Correo electrónico","email",false],["cumpleanos","Fecha de nacimiento","date",false],["notas","Notas","textarea",false]]},
 servicios:{title:"servicio",fields:[["nombre","Nombre del servicio","text",true],["categoria","Categoría","text",true],["duracion","Duración (minutos)","number",true],["precio","Precio (MXN)","number",true],["descripcion","Descripción","textarea",false],["activo","Disponible","checkbox",false]]},
 empleados:{title:"empleado",fields:[["nombre","Nombre completo","text",true],["puesto","Puesto","text",true],["especialidad","Especialidad","text",false],["telefono","Teléfono","tel",false],["email","Correo electrónico","email",false],["horario","Horario","text",false],["activo","Empleado activo","checkbox",false]]},
 usuarios:{title:"usuario",fields:[["nombre","Nombre completo","text",true],["email","Correo electrónico","email",true],["rol","Rol","select",true,["Administrador","Gerente","Recepción"]],["password","Contraseña","password",false],["activo","Usuario activo","checkbox",false]]}
};

/**
 * Abre el modal de alta o edición y registra el envío del formulario.
 * @param {"clientes"|"citas"|"servicios"|"empleados"|"usuarios"} resource
 * @param {object|null} record Registro existente. null abre un alta.
 * @param {object} data Colección actual, necesaria para las listas de la cita.
 * @param {(payload: object) => Promise<void>} onSave Callback de app.js que persiste y cierra.
 */
export function openForm(resource, record, data, onSave) {
  const isEdit=!!record;
  const modal=$("#modalBackdrop"), body=$("#modalBody");
  $("#modalTitle").textContent=`${isEdit?"Editar":"Registrar"} ${config[resource]?.title || "cita"}`;
  $("#modalEyebrow").textContent=isEdit?"ACTUALIZAR INFORMACIÓN":"NUEVO REGISTRO";
  if(resource==="citas") body.innerHTML=appointmentForm(record,data);
  else body.innerHTML=genericForm(resource,record);
  modal.hidden=false;
  const form=$("#recordForm");
  form.addEventListener("submit", async e=>{
    e.preventDefault();
    const payload=Object.fromEntries(new FormData(form).entries());
    /* El checkbox no entra en FormData si está desmarcado; se lee aparte. */
    if(resource==="servicios"||resource==="empleados"||resource==="usuarios") payload.activo=$("#activoField").checked;
    if(resource==="servicios"){payload.precio=Number(payload.precio);payload.duracion=Number(payload.duracion);}
    if(resource==="citas"){payload.clienteId=Number(payload.clienteId);payload.servicioId=Number(payload.servicioId);payload.empleadoId=Number(payload.empleadoId);}
    /* En una edición, una contraseña vacía significa "conservar la actual": no se envía. */
    if(resource==="usuarios"&&!payload.password) delete payload.password;
    await onSave(payload);
  });
}

/**
 * Formulario genérico a partir de config.
 * @param {string} resource clientes, servicios, empleados o usuarios.
 * @param {object|null} record Valores actuales en una edición.
 * @returns {string} HTML del form#recordForm.
 */
function genericForm(resource,record){
 const fields=config[resource].fields;
 const html=fields.map(([name,label,type,required,options])=>{
  const value=record?.[name]??"";
  if(type==="textarea") return `<div class="field"><label for="${name}">${label}</label><textarea id="${name}" name="${name}">${escapeHTML(value)}</textarea></div>`;
  /* activoField es el id que openForm consulta al guardar. Un alta lo deja marcado. */
  if(type==="checkbox") return `<div class="field"><label><input id="activoField" name="${name}" type="checkbox" ${record?.[name]!==false?"checked":""}> ${label}</label></div>`;
  /* Lista desplegable. Las opciones vienen del quinto elemento del campo. */
  if(type==="select") return `<div class="field"><label for="${name}">${label}${required?" *":""}</label><select id="${name}" name="${name}" ${required?"required":""}>${options.map(o=>`<option value="${escapeHTML(o)}" ${value===o?"selected":""}>${escapeHTML(o)}</option>`).join("")}</select></div>`;
  /* Contraseña: obligatoria en un alta; en una edición, vacía conserva la actual. Nunca se rellena. */
  if(type==="password") return `<div class="field"><label for="${name}">${label}${record?"":" *"}</label><input id="${name}" name="${name}" type="password" autocomplete="new-password" minlength="8" ${record?"":"required"} placeholder="${record?"Dejar vacía para conservar la actual":"Mínimo 8 caracteres"}"></div>`;
  return `<div class="field"><label for="${name}">${label}${required?" *":""}</label><input id="${name}" name="${name}" type="${type}" value="${escapeHTML(value)}" ${required?"required":""} ${type==="number"?'min="1"':''}></div>`;
 }).join("");
 return `<form id="recordForm"><div class="form-grid">${html}</div><div class="form-actions"><button type="button" class="btn btn-ghost" id="cancelModal">Cancelar</button><button class="btn btn-primary" type="submit">${record?"Guardar cambios":"Guardar registro"}</button></div></form>`;
}

/**
 * Formulario de cita. Las opciones salen de los arreglos ya cargados en memoria.
 * El parámetro key de select se recibe y no se utiliza en el marcado.
 * @param {object|null} record
 * @param {{clientes: object[], servicios: object[], empleados: object[]}} d
 * @returns {string}
 */
function appointmentForm(record,d){
 const select=(name,label,items,key,labelFn)=>`<div class="field"><label>${label} *</label><select name="${name}" required>${items.map(x=>`<option value="${x.id}" ${record?.[name]==x.id?"selected":""}>${escapeHTML(labelFn(x))}</option>`).join("")}</select></div>`;
 return `<form id="recordForm"><div class="form-grid">
 ${select("clienteId","Cliente",d.clientes,"id",x=>x.nombre)}
 ${select("servicioId","Servicio",d.servicios,"id",x=>`${x.nombre} · ${money(x.precio)}`)}
 ${select("empleadoId","Empleado",d.empleados,"id",x=>x.nombre)}
 <div class="field"><label>Fecha *</label><input type="date" name="fecha" required value="${record?.fecha||new Date().toISOString().slice(0,10)}"></div>
 <div class="field"><label>Hora *</label><input type="time" name="hora" required value="${record?.hora||"09:00"}"></div>
 <div class="field"><label>Estado</label><select name="estado">${["Pendiente","Confirmada","Completada","Cancelada"].map(x=>`<option ${record?.estado===x?"selected":""}>${x}</option>`).join("")}</select></div>
 <div class="field" style="grid-column:1/-1"><label>Notas</label><textarea name="notas">${escapeHTML(record?.notas||"")}</textarea></div>
 </div><div class="form-actions"><button type="button" class="btn btn-ghost" id="cancelModal">Cancelar</button><button class="btn btn-primary" type="submit">${record?"Guardar cambios":"Agendar cita"}</button></div></form>`;
}
