/*
 * api.js — capa de acceso a datos del Front-End.
 *
 * Implementado ahora:
 *   - Intenta hablar con una API REST en API_BASE (por defecto http://localhost:3000/api).
 *   - La URL se puede cambiar antes de cargar la app con window.SPAZAMA_API_BASE.
 *   - Si /health no responde, o si una petición posterior falla, activa el modo demostración
 *     y delega la lectura y escritura en store.js (localStorage de este navegador).
 *
 * Recursos: clientes, citas, servicios, empleados y usuarios.
 * Operaciones: GET /health, GET /{recurso}, POST /{recurso},
 *              PUT /{recurso}/{id} y DELETE /{recurso}/{id}.
 *
 * Usuarios:
 *   - Campos: nombre, email, rol, activo y password (solo al crear o cambiarla).
 *   - La contraseña viaja al Backend, que debe guardarla con hash. El Backend nunca
 *     debe devolverla en las respuestas.
 *   - En modo demostración la contraseña NO se guarda en localStorage.
 *
 * Lo importan app.js (arranque y CRUD) y, de forma indirecta, store.js.
 */
import { loadStore, saveStore } from "./store.js";

const API_BASE = window.SPAZAMA_API_BASE || "http://localhost:3000/api";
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

/* useDemo en true significa que las siguientes operaciones no vuelven a llamar a la red. */
let useDemo = false;
let demoData = ensureUsers(loadStore());

/**
 * Ejecuta fetch contra API_BASE y devuelve JSON.
 * Una respuesta 204 se trata como éxito sin cuerpo.
 * @param {string} path Ruta relativa, por ejemplo "/health" o "/clientes/1".
 * @param {RequestInit} [options] Método, cuerpo y cabeceras adicionales.
 * @returns {Promise<object|Array|null>}
 */
async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Error HTTP ${response.status}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

/**
 * Comprueba si hay una API respondiendo en /health.
 * No abre una base de datos: solo decide el modo de esta sesión del navegador.
 * @returns {Promise<{mode: "api"|"demo", message: string}>}
 */
export async function initializeApi() {
  try {
    await request("/health");
    useDemo = false;
    return { mode: "api", message: "Conectado a la API local" };
  } catch {
    useDemo = true;
    return { mode: "demo", message: "Modo demostración: API local no disponible" };
  }
}

/**
 * Modo activo después de initializeApi o de un fallo posterior.
 * Exportada y todavía no la consulta ninguna vista.
 * @returns {"demo"|"api"}
 */
export function apiMode() { return useDemo ? "demo" : "api"; }

/**
 * Lista un recurso. Si la red falla, pasa a modo demostración y devuelve la copia local.
 * @param {"clientes"|"citas"|"servicios"|"empleados"|"usuarios"} resource
 * @returns {Promise<object[]>}
 */
export async function getAll(resource) {
  if (!resources.includes(resource)) throw new Error("Recurso no válido");
  if (!useDemo) {
    try { return await request(`/${resource}`); }
    catch { useDemo = true; }
  }
  return demoData[resource] || [];
}

/**
 * Crea un registro. En demostración asigna un id numérico local y guarda en localStorage.
 * @param {string} resource Nombre del recurso.
 * @param {object} payload Campos del formulario, sin id.
 * @returns {Promise<object>} Registro guardado, con id.
 */
export async function create(resource, payload) {
  if (!useDemo) {
    try { return await request(`/${resource}`, { method:"POST", body:JSON.stringify(payload) }); }
    catch { useDemo = true; }
  }
  const item = { ...forLocal(resource, payload), id: Math.max(0, ...(demoData[resource] || []).map(x=>Number(x.id)||0)) + 1 };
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
  if (!useDemo) {
    try { return await request(`/${resource}/${id}`, { method:"PUT", body:JSON.stringify(payload) }); }
    catch { useDemo = true; }
  }
  const index = demoData[resource].findIndex(x=>String(x.id)===String(id));
  if (index < 0) throw new Error("Registro no encontrado");
  demoData[resource][index] = { ...demoData[resource][index], ...forLocal(resource, payload), id:Number(id) };
  saveStore(demoData); return demoData[resource][index];
}

/**
 * Elimina un registro por id. En demostración filtra el arreglo y persiste el resto.
 * @param {string} resource
 * @param {number|string} id
 * @returns {Promise<void>}
 */
export async function remove(resource, id) {
  if (!useDemo) {
    try { await request(`/${resource}/${id}`, { method:"DELETE" }); return; }
    catch { useDemo = true; }
  }
  demoData[resource] = demoData[resource].filter(x=>String(x.id)!==String(id));
  saveStore(demoData);
}

/**
 * Vuelve a leer localStorage en la copia en memoria.
 * Exportada y todavía no la usa app.js.
 */
export async function refreshDemo() { demoData = ensureUsers(loadStore()); }
