/*
 * store.js — almacén provisional de demostración.
 *
 * Implementado ahora:
 *   - Conjunto inicial de clientes, servicios, empleados y citas.
 *   - Lectura y escritura en localStorage bajo la clave "spazama_demo_v1".
 *
 * Pendiente de integración:
 *   - Este módulo no habla con MySQL ni con un servidor.
 *   - api.js lo usa solo cuando la API REST no responde.
 *   - Cuando exista el Backend, la persistencia compartida deberá sustituir este mecanismo.
 *
 * Lo consume api.js. La pantalla de configuración no llama a resetStore():
 * app.js borra la misma clave y recarga la página.
 */
const KEY = "spazama_demo_v1";

/* Datos de ejemplo. Las citas usan la fecha de hoy y la de mañana para que el dashboard las muestre. */
const initial = {
  clientes: [
    {id:1,nombre:"Mariana López",telefono:"222 345 6789",email:"mariana@email.com",cumpleanos:"1994-04-12",notas:"Prefiere masaje relajante"},
    {id:2,nombre:"Daniela Torres",telefono:"222 456 7890",email:"daniela@email.com",cumpleanos:"1990-08-22",notas:"Piel sensible"},
    {id:3,nombre:"Carlos Méndez",telefono:"222 567 8901",email:"carlos@email.com",cumpleanos:"1988-02-17",notas:""},
    {id:4,nombre:"Valeria Ruiz",telefono:"222 678 9012",email:"valeria@email.com",cumpleanos:"1996-11-03",notas:"Prefiere horario matutino"}
  ],
  servicios: [
    {id:1,nombre:"Masaje relajante",categoria:"Masajes",duracion:60,precio:650,descripcion:"Masaje corporal para liberar tensión y favorecer la relajación.",activo:true},
    {id:2,nombre:"Facial hidratante",categoria:"Faciales",duracion:50,precio:550,descripcion:"Tratamiento facial enfocado en hidratación y luminosidad.",activo:true},
    {id:3,nombre:"Masaje descontracturante",categoria:"Masajes",duracion:60,precio:750,descripcion:"Técnica enfocada en zonas de tensión muscular.",activo:true},
    {id:4,nombre:"Tratamiento corporal",categoria:"Corporales",duracion:75,precio:890,descripcion:"Ritual corporal de cuidado y bienestar.",activo:true},
    {id:5,nombre:"Aromaterapia",categoria:"Bienestar",duracion:40,precio:480,descripcion:"Experiencia sensorial con aceites aromáticos.",activo:true}
  ],
  empleados: [
    {id:1,nombre:"Ana García",puesto:"Terapeuta",telefono:"222 111 2233",email:"ana@spazama.mx",especialidad:"Masajes",horario:"09:00 - 17:00",activo:true},
    {id:2,nombre:"Sofía Herrera",puesto:"Cosmetóloga",telefono:"222 222 3344",email:"sofia@spazama.mx",especialidad:"Faciales",horario:"10:00 - 18:00",activo:true},
    {id:3,nombre:"Luis Mendoza",puesto:"Terapeuta",telefono:"222 333 4455",email:"luis@spazama.mx",especialidad:"Masajes",horario:"11:00 - 19:00",activo:true}
  ],
  citas: [
    {id:1,clienteId:1,servicioId:1,empleadoId:1,fecha:todayPlus(0),hora:"09:00",estado:"Confirmada",notas:""},
    {id:2,clienteId:2,servicioId:2,empleadoId:2,fecha:todayPlus(0),hora:"10:30",estado:"Confirmada",notas:""},
    {id:3,clienteId:3,servicioId:3,empleadoId:1,fecha:todayPlus(0),hora:"12:00",estado:"Pendiente",notas:""},
    {id:4,clienteId:4,servicioId:4,empleadoId:3,fecha:todayPlus(0),hora:"14:00",estado:"Confirmada",notas:""},
    {id:5,clienteId:1,servicioId:5,empleadoId:2,fecha:todayPlus(1),hora:"11:00",estado:"Pendiente",notas:""}
  ]
};

/**
 * Fecha YYYY-MM-DD desplazada n días respecto de hoy.
 * Usa toISOString, así que el día corresponde a UTC, igual que todayISO en utils.js.
 * @param {number} n Días a sumar. 0 es hoy.
 * @returns {string}
 */
function todayPlus(n) { const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }

/**
 * Lee el almacén de demostración.
 * Si no hay datos guardados o el JSON no se puede leer, devuelve una copia del conjunto inicial.
 * @returns {{clientes: object[], citas: object[], servicios: object[], empleados: object[]}}
 */
export function loadStore() {
  try { const saved = localStorage.getItem(KEY); return saved ? JSON.parse(saved) : structuredClone(initial); }
  catch { return structuredClone(initial); }
}

/**
 * Sustituye el contenido de localStorage por el objeto recibido.
 * @param {object} data Colección completa de los cuatro recursos.
 */
export function saveStore(data) { localStorage.setItem(KEY, JSON.stringify(data)); }

/**
 * Borra la clave de demostración y vuelve a cargar el conjunto inicial.
 * Exportada para uso futuro; la interfaz actual no la invoca.
 * @returns {object} Copia nueva de los datos iniciales.
 */
export function resetStore() { localStorage.removeItem(KEY); return loadStore(); }
