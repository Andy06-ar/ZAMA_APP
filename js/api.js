/*
 * api.js — capa de acceso a datos del Front-End.
 *
 * Conexión con el Backend PHP (carpeta raíz de SPA, carpeta /api):
 *   - API_BASE apunta a la carpeta api/ de este mismo proyecto
 *     (js/api.js -> ../api). Se puede cambiar con window.SPAZAMA_API_BASE.
 *   - La sesión es la del login de PHP (cookie). Si no hay sesión, se redirige a
 *     login.php?next=index.html y, tras entrar, se vuelve aquí.
 *   - GET /health devuelve { authenticated, user, csrf }. El token csrf se envía en la
 *     cabecera X-CSRF-Token en cada POST, PUT y DELETE.
 *   - Los errores de la API llegan como { error: "mensaje" } y se lanzan como Error
 *     para que app.js los muestre en un aviso.
 *
 * Modo demostración (solo si /health no responde al arrancar, es decir, no hay Backend):
 *   delega la lectura y escritura en store.js (localStorage de este navegador).
 *   Con el Backend conectado NO se cae en silencio a localStorage: un fallo se muestra.
 *
 * Recursos: clientes, citas, servicios, empleados y usuarios.
 * Operaciones: GET /health, GET /{recurso}, POST /{recurso},
 *              PUT /{recurso}/{id} y DELETE /{recurso}/{id}.
 *
 * Usuarios:
 *   - Campos: nombre, email, rol, activo y password (solo al crear o cambiarla).
 *   - La contraseña viaja al Backend, que la guarda con hash y nunca la devuelve.
 *   - En modo demostración la contraseña NO se guarda en localStorage.
 *
 * Lo importan app.js (arranque y CRUD) y views.js (URL mostrada en Configuración).
 */
import { loadStore, saveStore } from "./store.js";

export const API_BASE = (window.SPAZAMA_API_BASE || new URL("../api", import.meta.url).pathname).replace(/\/$/, "");
const LOGIN_URL = new URL("../login.php?next=index.html", import.meta.url).href;
const resources = ["clientes", "citas", "servicios", "empleados", "usuarios"];

/* Usuarios de ejemplo para el modo demostración. store.js no necesita cambios. */
const defaultUsers = [
  { id: 1, nombre: "Administrador ZAMA", email: "admin@spazama.mx", rol: "Administrador", activo: true },
  { id: 2, nombre: "Recepción", email: "recepcion@spazama.mx", rol: "Recepción", activo: true }
];

/** Garantiza que la copia local tenga el arreglo de usuarios. */
function ensureUsers(d) {
  if (!Array.isArray(d.usuarios)) d.usuarios = defaultUsers.map(u => ({ ...u }));
  return d;
}

/** Quita la contraseña antes de guardar un usuario en localStorage. */
function forLocal(resource, payload) {
  if (resource !== "usuarios") return payload;
  const { password, ...rest } = payload;
  return rest;
}

/* useDemo en true significa que las operaciones no llaman a la red (no hay Backend). */
let useDemo = false;
let demoData = ensureUsers(loadStore());

/* Datos de la sesión devueltos por /health. */
let csrfToken = "";
let sessionUser = null;

/** Usuario con sesión iniciada ({ id, nombre, rol }) o null en modo demostración. */
export function currentUser() { return sessionUser; }

/** Token CSRF vigente, para formularios que se envían fuera de fetch (cerrar sesión). */
export function csrf() { return csrfToken; }

/** Envía al usuario al login del Backend. La promesa no se resuelve: la página se está yendo. */
function redirectToLogin() {
  location.href = LOGIN_URL;
  return new Promise(() => {});
}

/**
 * Ejecuta fetch contra API_BASE y devuelve JSON.
 * Una respuesta 204 se trata como éxito sin cuerpo.
 * 401 redirige al login; otros errores lanzan Error con el mensaje del Backend.
 * @param {string} path Ruta relativa, por ejemplo "/health" o "/clientes/1".
 * @param {RequestInit} [options] Método, cuerpo y cabeceras adicionales.
 * @returns {Promise<object|Array|null>}
 */
async function request(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(method !== "GET" ? { "X-CSRF-Token": csrfToken } : {}),
    ...(options.headers || {})
  };
  const response = await fetch(`${API_BASE}${path}`, { credentials: "same-origin", ...options, method, headers });

  if (response.status === 401) return redirectToLogin();
  if (response.status === 204) return null;

  const isJson = (response.headers.get("Content-Type") || "").includes("application/json");
  const body = isJson ? await response.json() : null;
  if (!response.ok) throw new Error(body?.error || `Error HTTP ${response.status}`);
  if (!isJson) throw new Error("Respuesta inesperada del servidor.");
  return body;
}

/**
 * Comprueba si hay un Backend respondiendo en /health y si hay sesión.
 * Sin sesión redirige al login. Si /health no responde, activa el modo demostración.
 * @returns {Promise<{mode: "api"|"demo", message: string, user?: object}>}
 */
export async function initializeApi() {
  let health;
  try {
    health = await request("/health");
  } catch {
    useDemo = true;
    return { mode: "demo", message: "Modo demostración: API no disponible" };
  }
  if (!health.authenticated) return redirectToLogin();
  useDemo = false;
  csrfToken = health.csrf || "";
  sessionUser = health.user;
  return { mode: "api", message: "Conectado a la API", user: health.user };
}

/**
 * Modo activo: "api" con Backend, "demo" sin él.
 * @returns {"demo"|"api"}
 */
export function apiMode() { return useDemo ? "demo" : "api"; }

/**
 * Lista un recurso.
 * @param {"clientes"|"citas"|"servicios"|"empleados"|"usuarios"} resource
 * @returns {Promise<object[]>}
 */
export async function getAll(resource) {
  if (!resources.includes(resource)) throw new Error("Recurso no válido");
  if (!useDemo) return request(`/${resource}`);
  return demoData[resource] || [];
}

/**
 * Crea un registro. En demostración asigna un id numérico local y guarda en localStorage.
 * @param {string} resource Nombre del recurso.
 * @param {object} payload Campos del formulario, sin id.
 * @returns {Promise<object>} Registro guardado, con id.
 */
export async function create(resource, payload) {
  if (!useDemo) return request(`/${resource}`, { method: "POST", body: JSON.stringify(payload) });
  const item = { ...forLocal(resource, payload), id: Math.max(0, ...(demoData[resource] || []).map(x => Number(x.id) || 0)) + 1 };
  demoData[resource].push(item); saveStore(demoData); return item;
}

/**
 * Actualiza un registro por id. En demostración conserva el id numérico existente.
 * @param {string} resource
 * @param {number|string} id
 * @param {object} payload Campos a mezclar sobre el registro.
 * @returns {Promise<object>}
 */
export async function update(resource, id, payload) {
  if (!useDemo) return request(`/${resource}/${id}`, { method: "PUT", body: JSON.stringify(payload) });
  const index = demoData[resource].findIndex(x => String(x.id) === String(id));
  if (index < 0) throw new Error("Registro no encontrado");
  demoData[resource][index] = { ...demoData[resource][index], ...forLocal(resource, payload), id: Number(id) };
  saveStore(demoData); return demoData[resource][index];
}

/**
 * Elimina un registro por id. En demostración filtra el arreglo y persiste el resto.
 * @param {string} resource
 * @param {number|string} id
 * @returns {Promise<void>}
 */
export async function remove(resource, id) {
  if (!useDemo) { await request(`/${resource}/${id}`, { method: "DELETE" }); return; }
  demoData[resource] = demoData[resource].filter(x => String(x.id) !== String(id));
  saveStore(demoData);
}

/**
 * Vuelve a leer localStorage en la copia en memoria.
 * Exportada y todavía no la usa app.js.
 */
export async function refreshDemo() { demoData = ensureUsers(loadStore()); }
