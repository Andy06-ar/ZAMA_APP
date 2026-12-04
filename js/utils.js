/*
 * utils.js — ayudas de DOM, formato y avisos.
 * No conoce los recursos de negocio. Lo importan app.js, forms.js y views.js.
 */

/** @param {string} selector @param {ParentNode} [root] @returns {Element|null} */
export const $ = (selector, root=document) => root.querySelector(selector);

/** Igual que $, pero devuelve un arreglo con todas las coincidencias. */
export const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];

/** Formatea un importe como moneda mexicana sin decimales. */
export const money = value => new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0}).format(Number(value)||0);

/**
 * Fecha legible en español (día, mes corto y año).
 * Se fija el mediodía para evitar que la zona horaria cambie el día.
 * @param {string} value Fecha YYYY-MM-DD. Vacío produce "—".
 */
export const dateLabel = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"}) : "—";

/** Fecha de hoy en YYYY-MM-DD, en UTC, igual que el resto de fechas ISO del proyecto. */
export const todayISO = () => new Date().toISOString().slice(0,10);

/** Dos iniciales del nombre, usadas en los avatares de las tarjetas y tablas. */
export const initials = name => (name||"?").split(" ").slice(0,2).map(x=>x[0]).join("").toUpperCase();

/** Escapa texto antes de insertarlo en las plantillas HTML de vistas y formularios. */
export const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/**
 * Muestra un aviso en #toastRegion y lo retira a los 3 segundos.
 * @param {string} message Texto plano, sin HTML.
 */
export function toast(message) {
  const region=$("#toastRegion"); const el=document.createElement("div"); el.className="toast"; el.textContent=message; region.append(el);
  setTimeout(()=>el.remove(),3000);
}

/**
 * Badge de estado para citas y registros activos.
 * Quita acentos del texto para formar la clase CSS (por ejemplo badge-confirmada).
 * @param {string} status
 * @returns {string} HTML del span.
 */
export function statusBadge(status) {
  const key=(status||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  return `<span class="badge badge-${key}">${escapeHTML(status)}</span>`;
}
