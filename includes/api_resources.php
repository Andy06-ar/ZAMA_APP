<?php
declare(strict_types=1);

/**
 * Recursos de la API REST (contrato de ZAMA_APP/js/api.js) sobre la base `spa`.
 *
 *  Recurso del front   Tabla(s) de la BD
 *  -----------------   ----------------------------------------------------
 *  clientes            Cliente
 *  servicios           Producto + Categoria        (categoria = nombre)
 *  empleados           Usuarios                    (todo el personal)
 *  usuarios            Usuarios WHERE rol NOT NULL (cuentas con acceso)
 *  citas               Cita + Cita_Servicio        (un servicio por cita en la API)
 */

/** Usuario autenticado de esta petición (lo fija api/index.php) */
function api_me(?array $set = null): array
{
    static $me = null;
    if ($set !== null) {
        $me = $set;
    }
    return $me ?? throw new ApiException('No autenticado.', 401);
}

function require_admin(string $msg = 'Solo un Administrador puede realizar esta acción.'): void
{
    if (api_me()['rol'] !== 'Administrador') {
        throw new ApiException($msg, 403);
    }
}

/** Borra una fila por clave; 404 si no existe y 409 si está en uso */
function delete_row(string $table, string $pk, int $id, string $notFound, string $inUse): void
{
    try {
        $st = db()->prepare("DELETE FROM `$table` WHERE `$pk` = ?");
        $st->execute([$id]);
    } catch (PDOException $e) {
        if (is_fk_violation($e)) {
            throw new ApiException($inUse, 409);
        }
        throw $e;
    }
    if ($st->rowCount() === 0) {
        throw new ApiException($notFound, 404);
    }
}

function fetch_one(string $sql, array $params, string $notFound): array
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st->fetch() ?: throw new ApiException($notFound, 404);
}

function fetch_all(string $sql, array $params = []): array
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st->fetchAll();
}

/* ======================================================================
 * CLIENTES
 * ====================================================================== */
const SQL_CLIENTE = 'SELECT id_cliente AS id, nombre, numero AS telefono, email, cumpleanos, notas FROM Cliente';

function shape_cliente(array $r): array
{
    return [
        'id' => (int) $r['id'], 'nombre' => $r['nombre'], 'telefono' => $r['telefono'],
        'email' => $r['email'], 'cumpleanos' => $r['cumpleanos'], 'notas' => $r['notas'],
    ];
}

function cliente_get(int $id): array
{
    return shape_cliente(fetch_one(SQL_CLIENTE . ' WHERE id_cliente = ?', [$id], 'El cliente no existe.'));
}

function cliente_input(array $b): array
{
    $in = new Input($b);
    $d = [
        $in->str('nombre', 'El nombre', 100, true),
        $in->phone('telefono', 'El teléfono', true),
        $in->email('email', 'El correo'),
        $in->date('cumpleanos', 'La fecha de nacimiento'),
        $in->str('notas', 'Las notas', 65000),
    ];
    $in->done();
    return $d;
}

/* ======================================================================
 * SERVICIOS (Producto)
 * ====================================================================== */
const SQL_SERVICIO = 'SELECT p.id_Producto AS id, p.nombre, c.nombre AS categoria, p.duracion, p.precio, p.descripcion, p.activo
                        FROM Producto p JOIN Categoria c ON c.id_Categoria = p.id_Categoria';

function shape_servicio(array $r): array
{
    return [
        'id' => (int) $r['id'], 'nombre' => $r['nombre'], 'categoria' => $r['categoria'],
        'duracion' => (int) $r['duracion'], 'precio' => (float) $r['precio'],
        'descripcion' => $r['descripcion'], 'activo' => (bool) $r['activo'],
    ];
}

function servicio_get(int $id): array
{
    return shape_servicio(fetch_one(SQL_SERVICIO . ' WHERE p.id_Producto = ?', [$id], 'El servicio no existe.'));
}

function servicio_input(array $b): array
{
    $in = new Input($b);
    $d = [
        $in->str('nombre', 'El nombre', 120, true),
        $in->str('categoria', 'La categoría', 80, true),
        $in->int('duracion', 'La duración', 1, 1440),
        $in->num('precio', 'El precio', 0, 99999999.99),
        $in->str('descripcion', 'La descripción', 65000),
        $in->bool('activo'),
    ];
    $in->done();
    return $d;
}

/** Busca la categoría por nombre y la crea si no existe */
function categoria_id(string $nombre): int
{
    $st = db()->prepare('SELECT id_Categoria FROM Categoria WHERE nombre = ?');
    $st->execute([$nombre]);
    $id = $st->fetchColumn();
    if ($id !== false) {
        return (int) $id;
    }
    db()->prepare('INSERT INTO Categoria (nombre) VALUES (?)')->execute([$nombre]);
    return (int) db()->lastInsertId();
}

/* ======================================================================
 * EMPLEADOS y USUARIOS (ambos viven en la tabla Usuarios)
 * ====================================================================== */
const ROLES = ['Administrador', 'Gerente', 'Recepción'];
const SQL_EMPLEADO = 'SELECT id_Usuarios AS id, nombre, puesto, especialidad, num AS telefono, correo AS email, horario, activo, rol FROM Usuarios';

function shape_empleado(array $r): array
{
    return [
        'id' => (int) $r['id'], 'nombre' => $r['nombre'], 'puesto' => $r['puesto'],
        'especialidad' => $r['especialidad'], 'telefono' => $r['telefono'], 'email' => $r['email'],
        'horario' => $r['horario'], 'activo' => (bool) $r['activo'],
    ];
}

function shape_usuario(array $r): array
{
    return ['id' => (int) $r['id'], 'nombre' => $r['nombre'], 'email' => $r['email'], 'rol' => $r['rol'], 'activo' => (bool) $r['activo']];
}

function empleado_row(int $id): array
{
    return fetch_one(SQL_EMPLEADO . ' WHERE id_Usuarios = ?', [$id], 'El empleado no existe.');
}

function usuario_row(int $id): array
{
    return fetch_one(SQL_EMPLEADO . ' WHERE id_Usuarios = ? AND rol IS NOT NULL', [$id], 'El usuario no existe.');
}

/** Contraseña inutilizable para empleados sin acceso (nadie la conoce) */
function unusable_password_hash(): string
{
    return password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT);
}

function empleado_input(array $b): array
{
    $in = new Input($b);
    $d = [
        $in->str('nombre', 'El nombre', 100, true),
        $in->str('puesto', 'El puesto', 80, true),
        $in->str('especialidad', 'La especialidad', 100),
        $in->phone('telefono', 'El teléfono'),
        $in->email('email', 'El correo'),
        $in->str('horario', 'El horario', 80),
        $in->bool('activo'),
    ];
    $in->done();
    return $d;
}

/**
 * Las cuentas con acceso (rol) solo las gestiona un Administrador,
 * y nadie puede eliminarse ni desactivarse a sí mismo.
 */
function guard_account(array $row, bool $deleting = false, bool $deactivating = false): void
{
    if ($row['rol'] === null) {
        return;
    }
    require_admin('Solo un Administrador puede modificar cuentas con acceso al sistema.');
    if ((int) $row['id'] === api_me()['id'] && ($deleting || $deactivating)) {
        throw new ApiException('No puedes eliminar ni desactivar tu propia cuenta.', 422);
    }
}

function usuario_input(array $b, bool $creating): array
{
    $in = new Input($b);
    $d = [
        $in->str('nombre', 'El nombre', 100, true),
        $in->email('email', 'El correo', true),
        $in->enum('rol', 'El rol', ROLES),
        $in->bool('activo'),
    ];
    $pass = $b['password'] ?? null;
    $pass = is_string($pass) && $pass !== '' ? $pass : null;
    if ($pass === null && $creating) {
        $in->fail('password', 'La contraseña es obligatoria.');
    }
    if ($pass !== null && (mb_strlen($pass) < 8 || strlen($pass) > 72)) {
        $in->fail('password', 'La contraseña debe tener entre 8 y 72 caracteres.');
    }
    $in->done();
    $d[] = $pass;
    return $d;
}

function duplicate_email(): never
{
    throw new ApiException('Ya existe un registro con ese correo.', 409);
}

/* ======================================================================
 * CITAS
 * ====================================================================== */
const ESTADOS = ['Pendiente', 'Confirmada', 'Completada', 'Cancelada'];
const SQL_CITA = "SELECT c.id_Cita AS id, c.id_cliente AS clienteId, c.id_usuarios AS empleadoId, c.fecha,
                         TIME_FORMAT(c.horarios, '%H:%i') AS hora, c.estatus, c.notas,
                         (SELECT MIN(cs.id_Producto) FROM Cita_Servicio cs WHERE cs.id_Cita = c.id_Cita) AS servicioId
                    FROM Cita c";

/** El front maneja 4 estados; 'en_proceso' (solo existe en la BD) se muestra como Confirmada */
function estado_label(string $estatus): string
{
    return match ($estatus) {
        'pendiente' => 'Pendiente',
        'confirmada', 'en_proceso' => 'Confirmada',
        'completada' => 'Completada',
        default => 'Cancelada',
    };
}

function shape_cita(array $r): array
{
    return [
        'id' => (int) $r['id'], 'clienteId' => (int) $r['clienteId'],
        'servicioId' => $r['servicioId'] !== null ? (int) $r['servicioId'] : null,
        'empleadoId' => (int) $r['empleadoId'], 'fecha' => $r['fecha'], 'hora' => $r['hora'],
        'estado' => estado_label($r['estatus']), 'notas' => $r['notas'],
    ];
}

function cita_get(int $id): array
{
    return shape_cita(fetch_one(SQL_CITA . ' WHERE c.id_Cita = ?', [$id], 'La cita no existe.'));
}

function row_exists(string $table, string $pk, int $id): bool
{
    $st = db()->prepare("SELECT 1 FROM `$table` WHERE `$pk` = ?");
    $st->execute([$id]);
    return (bool) $st->fetchColumn();
}

function cita_save(?int $id, array $b): array
{
    $current = null;
    if ($id !== null) {
        $current = fetch_one('SELECT estatus FROM Cita WHERE id_Cita = ?', [$id], 'La cita no existe.');
    }

    $in = new Input($b);
    $clienteId  = $in->int('clienteId', 'El cliente', 1, PHP_INT_MAX);
    $servicioId = $in->int('servicioId', 'El servicio', 1, PHP_INT_MAX);
    $empleadoId = $in->int('empleadoId', 'El empleado', 1, PHP_INT_MAX);
    $fecha      = $in->date('fecha', 'La fecha', true);
    $hora       = $in->time('hora', 'La hora', true);
    $estado     = $in->enum('estado', 'El estado', ESTADOS, 'Pendiente');
    $notas      = $in->str('notas', 'Las notas', 65000);
    $in->done();

    if (!row_exists('Cliente', 'id_cliente', $clienteId)) {
        $in->fail('clienteId', 'El cliente seleccionado no existe.');
    }
    if (!row_exists('Producto', 'id_Producto', $servicioId)) {
        $in->fail('servicioId', 'El servicio seleccionado no existe.');
    }
    if (!row_exists('Usuarios', 'id_Usuarios', $empleadoId)) {
        $in->fail('empleadoId', 'El empleado seleccionado no existe.');
    }
    $in->done();

    // Un empleado no puede tener dos citas activas a la misma fecha y hora
    if ($estado !== 'Cancelada') {
        $st = db()->prepare(
            "SELECT COUNT(*) FROM Cita
              WHERE id_usuarios = ? AND fecha = ? AND horarios = ? AND estatus <> 'cancelada' AND id_Cita <> ?"
        );
        $st->execute([$empleadoId, $fecha, $hora . ':00', $id ?? 0]);
        if ((int) $st->fetchColumn() > 0) {
            throw new ApiException('Ese empleado ya tiene una cita en esa fecha y hora.', 409);
        }
    }

    $estatus = strtolower($estado);
    // Conserva 'en_proceso' si el front reenvía el mismo estado que ya veía (Confirmada)
    if ($current && $current['estatus'] === 'en_proceso' && $estado === 'Confirmada') {
        $estatus = 'en_proceso';
    }

    $pdo = db();
    try {
        $pdo->beginTransaction();
        if ($id === null) {
            $pdo->prepare(
                'INSERT INTO Cita (horarios, fecha, id_cliente, id_usuarios, estatus, notas) VALUES (?, ?, ?, ?, ?, ?)'
            )->execute([$hora . ':00', $fecha, $clienteId, $empleadoId, $estatus, $notas]);
            $id = (int) $pdo->lastInsertId();
            $pdo->prepare('INSERT INTO Cita_Servicio (id_Cita, id_Producto, cantidad) VALUES (?, ?, 1)')
                ->execute([$id, $servicioId]);
        } else {
            $pdo->prepare(
                'UPDATE Cita SET horarios = ?, fecha = ?, id_cliente = ?, id_usuarios = ?, estatus = ?, notas = ? WHERE id_Cita = ?'
            )->execute([$hora . ':00', $fecha, $clienteId, $empleadoId, $estatus, $notas, $id]);

            // Si la cita ya incluía ese servicio (puede tener varios desde la web) no se toca
            $st = $pdo->prepare('SELECT COUNT(*) FROM Cita_Servicio WHERE id_Cita = ? AND id_Producto = ?');
            $st->execute([$id, $servicioId]);
            if ((int) $st->fetchColumn() === 0) {
                $pdo->prepare('DELETE FROM Cita_Servicio WHERE id_Cita = ?')->execute([$id]);
                $pdo->prepare('INSERT INTO Cita_Servicio (id_Cita, id_Producto, cantidad) VALUES (?, ?, 1)')
                    ->execute([$id, $servicioId]);
            }
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
    return cita_get($id);
}

/* ======================================================================
 * Tabla de recursos: cada uno expone list / get / create / update / delete
 * ====================================================================== */
function api_resources(): array
{
    return [
        /* ---------------- clientes ---------------- */
        'clientes' => [
            'list' => fn() => array_map('shape_cliente', fetch_all(SQL_CLIENTE . ' ORDER BY nombre')),
            'get' => fn(int $id) => cliente_get($id),
            'create' => function (array $b) {
                [$nombre, $tel, $email, $cumple, $notas] = cliente_input($b);
                db()->prepare('INSERT INTO Cliente (nombre, numero, email, cumpleanos, notas) VALUES (?, ?, ?, ?, ?)')
                    ->execute([$nombre, $tel, $email, $cumple, $notas]);
                return cliente_get((int) db()->lastInsertId());
            },
            'update' => function (int $id, array $b) {
                cliente_get($id);
                [$nombre, $tel, $email, $cumple, $notas] = cliente_input($b);
                db()->prepare('UPDATE Cliente SET nombre = ?, numero = ?, email = ?, cumpleanos = ?, notas = ? WHERE id_cliente = ?')
                    ->execute([$nombre, $tel, $email, $cumple, $notas, $id]);
                return cliente_get($id);
            },
            'delete' => fn(int $id) => delete_row('Cliente', 'id_cliente', $id,
                'El cliente no existe.', 'No se puede eliminar: el cliente tiene citas asociadas.'),
        ],

        /* ---------------- servicios ---------------- */
        'servicios' => [
            'list' => fn() => array_map('shape_servicio', fetch_all(SQL_SERVICIO . ' ORDER BY c.nombre, p.nombre')),
            'get' => fn(int $id) => servicio_get($id),
            'create' => function (array $b) {
                [$nombre, $categoria, $duracion, $precio, $desc, $activo] = servicio_input($b);
                db()->prepare('INSERT INTO Producto (nombre, precio, id_Categoria, duracion, descripcion, activo) VALUES (?, ?, ?, ?, ?, ?)')
                    ->execute([$nombre, $precio, categoria_id($categoria), $duracion, $desc, (int) $activo]);
                return servicio_get((int) db()->lastInsertId());
            },
            'update' => function (int $id, array $b) {
                servicio_get($id);
                [$nombre, $categoria, $duracion, $precio, $desc, $activo] = servicio_input($b);
                db()->prepare('UPDATE Producto SET nombre = ?, precio = ?, id_Categoria = ?, duracion = ?, descripcion = ?, activo = ? WHERE id_Producto = ?')
                    ->execute([$nombre, $precio, categoria_id($categoria), $duracion, $desc, (int) $activo, $id]);
                return servicio_get($id);
            },
            'delete' => fn(int $id) => delete_row('Producto', 'id_Producto', $id,
                'El servicio no existe.', 'No se puede eliminar: el servicio está asociado a citas.'),
        ],

        /* ---------------- empleados ---------------- */
        'empleados' => [
            'list' => fn() => array_map('shape_empleado', fetch_all(SQL_EMPLEADO . ' ORDER BY nombre')),
            'get' => fn(int $id) => shape_empleado(empleado_row($id)),
            'create' => function (array $b) {
                [$nombre, $puesto, $esp, $tel, $email, $horario, $activo] = empleado_input($b);
                try {
                    db()->prepare('INSERT INTO Usuarios (nombre, correo, pass, num, puesto, especialidad, horario, activo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
                        ->execute([$nombre, $email, unusable_password_hash(), $tel, $puesto, $esp, $horario, (int) $activo]);
                } catch (PDOException $e) {
                    is_duplicate($e) ? duplicate_email() : throw $e;
                }
                return shape_empleado(empleado_row((int) db()->lastInsertId()));
            },
            'update' => function (int $id, array $b) {
                $row = empleado_row($id);
                [$nombre, $puesto, $esp, $tel, $email, $horario, $activo] = empleado_input($b);
                guard_account($row, false, !$activo);
                if ($row['rol'] !== null && $email === null) {
                    throw new ApiException('Una cuenta con acceso necesita correo.', 422);
                }
                try {
                    db()->prepare('UPDATE Usuarios SET nombre = ?, correo = ?, num = ?, puesto = ?, especialidad = ?, horario = ?, activo = ? WHERE id_Usuarios = ?')
                        ->execute([$nombre, $email, $tel, $puesto, $esp, $horario, (int) $activo, $id]);
                } catch (PDOException $e) {
                    is_duplicate($e) ? duplicate_email() : throw $e;
                }
                return shape_empleado(empleado_row($id));
            },
            'delete' => function (int $id) {
                guard_account(empleado_row($id), true);
                delete_row('Usuarios', 'id_Usuarios', $id,
                    'El empleado no existe.', 'No se puede eliminar: el empleado tiene citas asociadas.');
            },
        ],

        /* ---------------- usuarios (cuentas con acceso) ---------------- */
        'usuarios' => [
            'list' => fn() => array_map('shape_usuario', fetch_all(SQL_EMPLEADO . ' WHERE rol IS NOT NULL ORDER BY nombre')),
            'get' => fn(int $id) => shape_usuario(usuario_row($id)),
            'create' => function (array $b) {
                require_admin();
                [$nombre, $email, $rol, $activo, $pass] = usuario_input($b, true);
                try {
                    db()->prepare('INSERT INTO Usuarios (nombre, correo, pass, puesto, activo, rol) VALUES (?, ?, ?, ?, ?, ?)')
                        ->execute([$nombre, $email, password_hash($pass, PASSWORD_DEFAULT), $rol, (int) $activo, $rol]);
                } catch (PDOException $e) {
                    is_duplicate($e) ? duplicate_email() : throw $e;
                }
                return shape_usuario(usuario_row((int) db()->lastInsertId()));
            },
            'update' => function (int $id, array $b) {
                require_admin();
                $row = usuario_row($id);
                [$nombre, $email, $rol, $activo, $pass] = usuario_input($b, false);
                guard_account($row, false, !$activo);
                if ($id === api_me()['id'] && $rol !== 'Administrador') {
                    throw new ApiException('No puedes quitarte el rol de Administrador a ti mismo.', 422);
                }
                try {
                    db()->prepare('UPDATE Usuarios SET nombre = ?, correo = ?, rol = ?, activo = ? WHERE id_Usuarios = ?')
                        ->execute([$nombre, $email, $rol, (int) $activo, $id]);
                    if ($pass !== null) {
                        db()->prepare('UPDATE Usuarios SET pass = ? WHERE id_Usuarios = ?')
                            ->execute([password_hash($pass, PASSWORD_DEFAULT), $id]);
                    }
                } catch (PDOException $e) {
                    is_duplicate($e) ? duplicate_email() : throw $e;
                }
                return shape_usuario(usuario_row($id));
            },
            'delete' => function (int $id) {
                require_admin();
                guard_account(usuario_row($id), true);
                delete_row('Usuarios', 'id_Usuarios', $id,
                    'El usuario no existe.', 'No se puede eliminar: el usuario tiene citas asociadas.');
            },
        ],

        /* ---------------- citas ---------------- */
        'citas' => [
            'list' => fn() => array_map('shape_cita', fetch_all(SQL_CITA . ' ORDER BY c.fecha, c.horarios')),
            'get' => fn(int $id) => cita_get($id),
            'create' => fn(array $b) => cita_save(null, $b),
            'update' => fn(int $id, array $b) => cita_save($id, $b),
            'delete' => fn(int $id) => delete_row('Cita', 'id_Cita', $id, 'La cita no existe.', 'No se puede eliminar la cita.'),
        ],
    ];
}
