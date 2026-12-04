# SPA ZAMA — Sistema administrativo

SPA ZAMA es el Front-End de un sistema administrativo para un spa. Permite consultar un tablero, registrar clientes, agendar citas y mantener el catálogo de servicios y el equipo de trabajo.

La interfaz está construida con HTML5, CSS3 modular y JavaScript en módulos ES. No usa framework ni dependencias de npm. La paleta, la tipografía y la distribución siguen la identidad visual del proyecto.

En esta etapa el trabajo colaborativo está centrado en el Front-End. La base de datos y el Backend todavía no forman parte del repositorio y serán incorporados después por otros integrantes. La aplicación se puede usar completa en modo demostración, con datos de ejemplo guardados en el navegador.

## Objetivo

Ofrecer una interfaz administrativa clara para la operación diaria de SPA ZAMA y dejar preparado el punto de conexión con una API REST, de modo que el equipo de Backend pueda sustituir el almacenamiento local sin rehacer las vistas.

## Tecnologías

- HTML5, con un cascarón fijo en `index.html` y vistas generadas desde JavaScript.
- CSS3, organizado en tokens, base, layout, componentes y páginas.
- JavaScript ES Modules, sin empaquetador.
- `localStorage` como persistencia provisional del modo demostración.
- Google Fonts: DM Sans y Playfair Display. Hace falta conexión a internet para cargarlas; si no están disponibles, el navegador usa Arial y Georgia.
- MySQL 8 aparece solo como propuesta en `database/schema.sql`. No hay cliente de base de datos en el Front-End.

## Requisitos para ejecutarlo

- Navegador moderno con soporte de módulos ES, `fetch` y `localStorage`.
- Un servidor estático local. Abrir `index.html` con el protocolo `file://` no funciona, porque el navegador bloquea la importación de módulos.
- No hace falta Node.js, npm, MySQL ni un Backend para recorrer la interfaz.

La API REST y la base de datos SQL son el destino previsto de la persistencia compartida. Hoy no son un requisito de ejecución.

## Instalación y ejecución

No hay paso de instalación ni dependencias que descargar. Desde la carpeta del proyecto:

```bash
python -m http.server 5500
```

Abrir `http://localhost:5500`.

También sirve la extensión Live Server de Visual Studio Code, u otro servidor estático equivalente. Al cargar, la aplicación consulta `http://localhost:3000/api/health`. Si esa dirección no responde, entra en modo demostración y muestra un aviso.

## Modo demostración con localStorage

`js/store.js` contiene clientes, servicios, empleados y citas de ejemplo. `js/api.js` los copia a memoria y, en cada alta, edición o baja hecha sin API, los guarda en `localStorage` con la clave `spazama_demo_v1`.

Características de este modo:

- Los cambios permanecen en el navegador donde se hicieron. No se comparten con otro equipo ni con otro navegador.
- Las citas de ejemplo se generan para el día actual y el día siguiente, de forma que el dashboard las muestre al abrir la aplicación.
- En Configuración, **Restablecer datos de demostración** borra esa clave y recarga la página. Vuelven los datos de ejemplo.
- Si una petición a la API falla a mitad de la sesión, el cliente pasa a este modo para las operaciones siguientes y escribe en local. Ese cambio no crea un servidor.

Este modo sirve para diseñar y probar la interfaz. No sustituye una base de datos compartida.

## Estructura de carpetas y archivos

```text
spa-zama/
├── index.html              Cascarón: menú, barra superior, contenido, modal y avisos
├── css/
│   ├── tokens.css          Paleta, radios, sombra, fuentes y ancho de la barra lateral
│   ├── base.css            Reset, tipografía y clases de texto comunes
│   ├── layout.css          Barra lateral, barra superior, contenido y pie
│   ├── components.css      Botones, tarjetas, tablas, formularios, modal y toast
│   └── pages.css           Dashboard, listados, configuración y diseño responsive
├── js/
│   ├── app.js              Navegación, eventos, altas, ediciones y bajas
│   ├── views.js            HTML de cada sección
│   ├── forms.js            Formularios del modal
│   ├── utils.js            Selectores, formato, escape HTML y avisos
│   ├── api.js              Cliente preparado para la API, con respaldo local
│   └── store.js            Datos de ejemplo y localStorage
├── database/
│   └── schema.sql          Propuesta preliminar de tablas. No está conectada
└── README.md
```

## Módulos

### `index.html`

Define la estructura que no cambia al navegar: marca, menú (`data-page`), búsqueda, botón de notificaciones, usuario mostrado como “Recepción”, el contenedor `#appContent`, el modal `#modalBackdrop` y la zona `#toastRegion`. El único script es `js/app.js`.

El usuario, el menú de los tres puntos y el indicador de notificaciones son elementos visuales. No hay inicio de sesión ni bandeja de avisos.

### CSS

| Archivo | Responsabilidad |
|---|---|
| `tokens.css` | Variables de `:root`: fondo `#FAF8F5`, salvia `#8CA392`, arena `#DCCFC0`, acento `#4F6A57`, texto `#2D2D2D`, estados de éxito, aviso y peligro, radios y fuentes. |
| `base.css` | Caja, tipografía, foco de teclado, títulos de página y la clase `.hidden` que usa el filtro de las tablas. |
| `layout.css` | Columna lateral fija, barra superior pegada al scroll y área principal. En pantallas estrechas el menú se oculta y `#menuToggle` le añade la clase `.open`. |
| `components.css` | Botones, tarjetas de indicadores, badges, tablas, campos, modal y toasts. `.btn-danger` existe y ninguna vista lo utiliza todavía. |
| `pages.css` | Composición del dashboard, cuadrículas de servicios y empleados, y tres cortes responsive (1180 px, 850 px y 620 px). Las clases `.calendar-large`, `.calendar-toolbar` y `.calendar-event` están definidas y ninguna vista las genera. |

### `js/app.js`

Mantiene la página actual y una copia en memoria de los cuatro recursos. Al arrancar llama a `initializeApi()` y después a `refresh()`, que pide clientes, citas, servicios y empleados y vuelve a pintar la vista.

Un listener de clic, por delegación, atiende:

- `data-page` y `data-go`: cambian de sección.
- `data-add`, `data-edit` y `data-delete`: abren el formulario o piden confirmación para eliminar.
- `#modalClose`, `#cancelModal` y clic fuera del cuadro: cierran el modal. Escape también lo cierra.
- `#menuToggle`: muestra u oculta la barra lateral.
- `#resetDemo`: borra `spazama_demo_v1` y recarga.
- `data-calendar-date`: abre Citas. No aplica la fecha del día pulsado como filtro.

`Ctrl` o `Cmd` + `K` enfoca la búsqueda global. El campo `#tableSearch` oculta filas o tarjetas en la vista actual. `#statusFilter` oculta citas cuyo texto no contiene el estado elegido. `#globalSearch`, si encuentra coincidencia, navega a Clientes, Servicios o Empleados, en ese orden de preferencia. No busca dentro de las citas ni deja el texto aplicado como filtro en la vista de destino. El botón de notificaciones siempre muestra el aviso “No tienes notificaciones nuevas.”

### `js/views.js`

`renderPage(page, data)` elige la plantilla y actualiza `document.title`. Las secciones son Dashboard, Clientes, Citas, Servicios, Empleados y Configuración. Cualquier otro valor de `page` cae en Configuración.

En el dashboard, los cuatro números principales sí salen de los datos: cantidad de clientes, citas con la fecha de hoy, servicios con `activo !== false` y empleados en la misma condición. El texto “+12% este mes”, “+8% esta semana”, el anillo de “servicios más reservados” y la lista de actividad reciente son contenido fijo de presentación.

En Clientes, la columna Estado muestra siempre “Activo”. El registro no tiene un campo de estado.

### `js/forms.js`

`openForm(resource, record, data, onSave)` escribe el formulario en `#modalBody`. Clientes, servicios y empleados se arman desde el objeto `config`. Las citas tienen listas desplegables con los registros ya cargados, más fecha, hora, estado y notas.

Al enviar, convierte precio, duración y los tres identificadores de la cita a número, lee el checkbox `#activoField` y entrega el objeto a `onSave`. La validación es la del navegador (`required`, tipos `email`, `tel`, `date`, `time` y `min="1"` en los numéricos).

### `js/utils.js`

Ofrece `$` y `$$` para consultar el DOM, `money` en pesos mexicanos sin decimales, `dateLabel`, `todayISO`, `initials`, `escapeHTML`, `toast` (se retira a los 3 segundos) y `statusBadge`.

### `js/api.js` y `js/store.js`

Están descritos en las secciones de modo demostración y de integración prevista. `apiMode`, `refreshDemo` y `resetStore` se exportan y la interfaz actual no los llama. El restablecimiento visible usa `localStorage.removeItem` directamente desde `app.js`.

## Funcionamiento general

1. El navegador carga `index.html` y, como módulo, `js/app.js`.
2. `app.js` importa la API, las vistas, los formularios y las utilidades.
3. `initializeApi()` hace `GET {API_BASE}/health`. Si falla, `useDemo` queda en verdadero.
4. `refresh()` obtiene los cuatro listados y `renderPage` pinta el dashboard.
5. Cada navegación repite la carga y sustituye solo `#appContent`. El menú y la barra superior permanecen.
6. Un alta o una edición abre el modal, valida en el navegador y llama a `create` o `update`. Una baja pide confirmación y llama a `remove`.
7. Después de guardar se cierra el modal, se vuelven a leer los datos y se muestra un toast.

Los identificadores del modo demostración son numéricos y crecientes dentro de cada recurso. Las citas guardan `clienteId`, `servicioId` y `empleadoId`, y las vistas resuelven el nombre buscando en los otros arreglos. No se impide agendar dos citas en el mismo horario ni eliminar un cliente que todavía tenga citas: la fila de la cita pasa a mostrar “Cliente” si ya no encuentra el registro.

## Funcionalidades implementadas

- Navegación entre dashboard, clientes, citas, servicios, empleados y configuración.
- Alta, edición y eliminación de los cuatro recursos en el navegador.
- Búsqueda local en tablas y tarjetas, y filtro de citas por estado.
- Atajo de teclado para la búsqueda global y cierre del modal con Escape o clic en el fondo.
- Calendario del mes en curso, con marca en los días que tienen alguna cita y listado de hasta cuatro citas de hoy.
- Acciones rápidas del dashboard para abrir los cuatro formularios.
- Formularios con campos alineados al modelo de datos de demostración.
- Aviso cuando la API no está disponible y restablecimiento de los datos de ejemplo.
- Adaptación visual del menú y de las rejillas en pantallas medianas y pequeñas.

## Funcionalidades pendientes o solo ilustrativas

Estas piezas se ven en la interfaz o existen como código preparado, y no deben tomarse como comportamiento terminado:

- Autenticación, autorización y usuarios reales. “Recepción” está escrito en el HTML.
- Notificaciones. El botón no consulta ningún listado.
- Tendencias del dashboard, gráfica de servicios reservados y actividad reciente. Son textos y estilos fijos.
- Estado del cliente. La tabla siempre dice “Activo”.
- Configuración editable. Nombre, moneda y URL se muestran deshabilitados.
- Búsqueda global que filtre la vista de destino o que incluya citas.
- Calendario que abra el día elegido, y el calendario ampliado cuyos estilos ya están en `pages.css`.
- Validación de horarios cruzados, de cupos y de borrado en cascada.
- Historial real de movimientos.
- Sincronización entre navegadores.

## Propuesta preliminar de base de datos

`database/schema.sql` propone la base `spa_zama` con cuatro tablas:

| Tabla | Clave primaria | Relación | Contenido previsto |
|---|---|---|---|
| `clientes` | `id` | La referencian las citas | Nombre, teléfono, correo, cumpleaños, notas y `created_at` |
| `servicios` | `id` | La referencian las citas | Nombre, categoría, duración, precio, descripción, `activo` y `created_at` |
| `empleados` | `id` | La referencian las citas | Nombre, puesto, especialidad, teléfono, correo, horario, `activo` y `created_at` |
| `citas` | `id` | FK `cliente_id`, `servicio_id`, `empleado_id` | Fecha, hora, estado y notas |

El estado de una cita queda limitado a `Pendiente`, `Confirmada`, `Completada` y `Cancelada`, los mismos valores del formulario. Hay índices por fecha/hora y por empleado/fecha. Las claves foráneas no declaran `ON DELETE`; esa decisión corresponde al diseño del Backend.

El script es una referencia temporal. Ejecutarlo en un MySQL local no conecta la interfaz: el Front-End no tiene cadena de conexión, credenciales ni consultas SQL.

Diferencia a tener en cuenta al integrar: el JavaScript usa `clienteId`, `servicioId` y `empleadoId` en camelCase, y el SQL usa `cliente_id`, `servicio_id` y `empleado_id`. `created_at` existe en la propuesta y la interfaz no lo envía ni lo muestra.

## Integración prevista con la API y el Backend

`js/api.js` es la única puerta de datos de la interfaz. La URL base es `http://localhost:3000/api`, salvo que antes de cargar `app.js` se defina:

```html
<script>window.SPAZAMA_API_BASE = "http://localhost:3000/api";</script>
<script type="module" src="js/app.js"></script>
```

Ese fragmento no está puesto en `index.html`. La pantalla de Configuración muestra la URL predeterminada en un campo deshabilitado y no la modifica.

### Contrato que el cliente ya intenta consumir

Estas rutas describen lo que `api.js` llama hoy. No son endpoints implementados en este repositorio y no debe asumirse que exista un servidor que las atienda.

| Método | Ruta relativa a la base | Uso en el Front-End |
|---|---|---|
| GET | `/health` | Decidir modo API o modo demostración al arrancar |
| GET | `/clientes`, `/citas`, `/servicios`, `/empleados` | Llenar la copia en memoria |
| POST | `/{recurso}` | Crear. El cliente espera el registro guardado, con `id` |
| PUT | `/{recurso}/{id}` | Actualizar. También espera el registro guardado |
| DELETE | `/{recurso}/{id}` | Eliminar. Acepta una respuesta 204 sin cuerpo |

El cuerpo de POST y PUT es JSON. Los campos que envían los formularios son:

- Cliente: `nombre`, `telefono`, `email`, `cumpleanos`, `notas`.
- Servicio: `nombre`, `categoria`, `duracion`, `precio`, `descripcion`, `activo`.
- Empleado: `nombre`, `puesto`, `especialidad`, `telefono`, `email`, `horario`, `activo`.
- Cita: `clienteId`, `servicioId`, `empleadoId`, `fecha` (`YYYY-MM-DD`), `hora` (`HH:mm`), `estado`, `notas`.

Si `/health` responde, las operaciones siguientes se intentan por red. El primer fallo de red o de HTTP cambia la sesión a modo demostración y, en esa misma operación, el cambio se guarda en `localStorage`. Por eso un Backend a medias puede mezclar datos locales con datos remotos hasta recargar. Conviene tratar ese comportamiento como provisional.

No hay controladores, servicios de dominio, autenticación ni capa de acceso a MySQL en este proyecto. Esa integración se hará después. Cuando exista, el equipo de Front-End no debería necesitar cambiar las vistas si la API respeta los recursos y los campos anteriores; sí habrá que acordar el mapeo de los identificadores de la cita y el retiro del modo demostración.

## Consideraciones para cuando exista el Backend

Quedan fuera del alcance actual y conviene resolverlas del lado del servidor:

1. Autenticación y autorización.
2. Validar otra vez los datos, además de las comprobaciones del navegador.
3. Impedir citas superpuestas para un mismo empleado.
4. Definir qué ocurre al eliminar un cliente, un servicio o un empleado con citas asociadas.
5. Respaldo y protección de datos personales.
6. No colocar contraseñas, tokens ni credenciales SQL en el Front-End.
7. CORS limitado al origen desde el que se sirva esta interfaz.
8. Sustituir el respaldo silencioso a `localStorage` por un error visible cuando la API falle.

## Etapa actual

La integración definitiva con Backend y SQL se realizará posteriormente. Lo que está terminado para esta fase es la interfaz, la navegación, los formularios y el ciclo de alta, consulta, edición y baja sobre datos de demostración. `api.js` y `schema.sql` documentan el punto de encuentro para el trabajo que sigue, y no una conexión ya operativa.
