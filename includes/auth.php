<?php
declare(strict_types=1);

function is_logged_in(): bool
{
    return !empty($_SESSION['user_id']);
}

/** Datos del usuario en sesión (o null) */
function current_user(): ?array
{
    if (!is_logged_in()) {
        return null;
    }
    return ['id' => (int) $_SESSION['user_id'], 'nombre' => (string) ($_SESSION['user_nombre'] ?? '')];
}

/** Obliga a iniciar sesión para ver la página */
function require_login(): void
{
    if (!is_logged_in()) {
        flash('error', 'Inicia sesión para continuar.');
        redirect('login.php');
    }
}

/** Páginas solo para visitantes (login / registro) */
function require_guest(): void
{
    if (is_logged_in()) {
        redirect('index.html');
    }
}

function login_user(array $user): void
{
    session_regenerate_id(true);
    $_SESSION['user_id']     = (int) $user['id_Usuarios'];
    $_SESSION['user_nombre'] = $user['nombre'];
}

/* ---------- Límite de intentos de login (por IP + correo) ---------- */
const LOGIN_MAX_FAILS = 5;
const LOGIN_WINDOW    = 900; // segundos

function login_throttle_file(string $email): string
{
    $id = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . mb_strtolower($email) . '|' . ($_ENV['DB_NAME'] ?? ''));
    return sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'spa_login_' . $id . '.json';
}

/** Marcas de tiempo de intentos fallidos aún vigentes */
function login_fails(string $email): array
{
    $file = login_throttle_file($email);
    $list = is_file($file) ? json_decode((string) @file_get_contents($file), true) : [];
    $now  = time();
    return array_values(array_filter(is_array($list) ? $list : [], fn($t) => is_int($t) && $now - $t < LOGIN_WINDOW));
}

function login_blocked(string $email): bool
{
    return count(login_fails($email)) >= LOGIN_MAX_FAILS;
}

function login_fail(string $email): void
{
    $list = login_fails($email);
    $list[] = time();
    @file_put_contents(login_throttle_file($email), json_encode($list), LOCK_EX);
    usleep(300000); // frena la fuerza bruta
}

function login_clear(string $email): void
{
    @unlink(login_throttle_file($email));
}

function logout_user(): void
{
    // Vacía la sesión y emite un nuevo ID (invalida el anterior)
    $_SESSION = [];
    session_regenerate_id(true);
}
