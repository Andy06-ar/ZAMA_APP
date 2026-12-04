<?php
declare(strict_types=1);

/**
 * Front controller de la API REST que consume ZAMA_APP.
 *
 *   GET    /api/health            estado + sesión + token CSRF (público)
 *   GET    /api/{recurso}         listar
 *   GET    /api/{recurso}/{id}    consultar
 *   POST   /api/{recurso}         crear
 *   PUT    /api/{recurso}/{id}    actualizar
 *   DELETE /api/{recurso}/{id}    eliminar
 *
 * Recursos: clientes, citas, servicios, empleados, usuarios.
 * Autenticación: la misma sesión PHP del login (cookie). Las peticiones que
 * modifican datos exigen la cabecera X-CSRF-Token (se obtiene en /health).
 */

ini_set('display_errors', '0');

require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/api_core.php';
require_once __DIR__ . '/../includes/api_resources.php';

try {
    /* ---------- Ruta ---------- */
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $path   = trim((string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), '/');
    $prefix = trim(base_path() . '/api', '/');
    if ($path !== $prefix && !str_starts_with($path, $prefix . '/')) {
        throw new ApiException('Ruta no encontrada.', 404);
    }
    $segments = $path === $prefix ? [] : explode('/', substr($path, strlen($prefix) + 1));
    $segments = array_values(array_filter($segments, fn($s) => $s !== ''));
    $resource = $segments[0] ?? '';
    $idSeg    = $segments[1] ?? null;

    if (count($segments) > 2) {
        throw new ApiException('Ruta no encontrada.', 404);
    }

    /* ---------- /health (público) ---------- */
    if ($resource === 'health' && $idSeg === null) {
        if ($method !== 'GET') {
            throw new ApiException('Método no permitido.', 405);
        }
        $user = null;
        if (is_logged_in()) {
            $st = db()->prepare('SELECT id_Usuarios AS id, nombre, rol, activo FROM Usuarios WHERE id_Usuarios = ?');
            $st->execute([$_SESSION['user_id']]);
            $row = $st->fetch();
            if ($row && $row['activo']) {
                $user = ['id' => (int) $row['id'], 'nombre' => $row['nombre'], 'rol' => $row['rol']];
            }
        }
        api_json([
            'status'        => 'ok',
            'authenticated' => $user !== null,
            'user'          => $user,
            'csrf'          => $user !== null ? csrf_token() : null,
        ]);
    }

    /* ---------- Autenticación ---------- */
    if (!is_logged_in()) {
        throw new ApiException('Sesión no iniciada.', 401);
    }
    $st = db()->prepare('SELECT id_Usuarios AS id, nombre, rol, activo FROM Usuarios WHERE id_Usuarios = ?');
    $st->execute([$_SESSION['user_id']]);
    $me = $st->fetch();
    if (!$me || !$me['activo']) {
        throw new ApiException('Sesión no válida.', 401);
    }
    api_me(['id' => (int) $me['id'], 'nombre' => $me['nombre'], 'rol' => $me['rol']]);

    /* ---------- CSRF en peticiones que modifican ---------- */
    if (in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
        $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!is_string($sent) || !hash_equals((string) ($_SESSION['csrf'] ?? ''), $sent)) {
            throw new ApiException('Token CSRF inválido. Recarga la página.', 403);
        }
    }
    // Ya no se escribe en la sesión: libera el bloqueo para no serializar las peticiones
    session_write_close();

    /* ---------- Despacho ---------- */
    $resources = api_resources();
    if (!isset($resources[$resource])) {
        throw new ApiException('Recurso no encontrado.', 404);
    }
    $handler = $resources[$resource];

    $id = null;
    if ($idSeg !== null) {
        $id = filter_var($idSeg, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($id === false) {
            throw new ApiException('Identificador inválido.', 400);
        }
    }

    switch ($method) {
        case 'GET':
            api_json($id === null ? $handler['list']() : $handler['get']($id));
        case 'POST':
            if ($id !== null) {
                throw new ApiException('Método no permitido.', 405);
            }
            api_json($handler['create'](api_body()), 201);
        case 'PUT':
            if ($id === null) {
                throw new ApiException('Falta el identificador.', 400);
            }
            api_json($handler['update']($id, api_body()));
        case 'DELETE':
            if ($id === null) {
                throw new ApiException('Falta el identificador.', 400);
            }
            $handler['delete']($id);
            api_json(null, 204);
        default:
            throw new ApiException('Método no permitido.', 405);
    }
} catch (ApiException $e) {
    $out = ['error' => $e->getMessage()];
    if ($e->fields) {
        $out['fields'] = $e->fields;
    }
    api_json($out, $e->status);
} catch (Throwable $e) {
    error_log('API error: ' . $e);
    api_json(['error' => 'Error interno del servidor.'], 500);
}
