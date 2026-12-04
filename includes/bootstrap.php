<?php
declare(strict_types=1);

/**
 * Arranque de la aplicación:
 *  - Autoload de Composer
 *  - Variables de entorno desde .env (vlucas/phpdotenv)
 *  - Sesión, zona horaria y helpers
 */

require_once __DIR__ . '/../vendor/autoload.php';

$dotenv = Dotenv\Dotenv::createImmutable(dirname(__DIR__));
$dotenv->load();
$dotenv->required(['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER']);
$dotenv->required('DB_PASS'); // puede estar vacía, pero debe existir

date_default_timezone_set($_ENV['APP_TIMEZONE'] ?? 'America/Mexico_City');

/** Lee una variable booleana del .env (true/1/yes/on) */
function env_flag(string $key, bool $default = false): bool
{
    $v = $_ENV[$key] ?? null;
    return $v === null || $v === '' ? $default : in_array(strtolower((string) $v), ['1', 'true', 'yes', 'on'], true);
}

// En producción (APP_DEBUG=false) los errores no se muestran: solo van al log del servidor
ini_set('display_errors', env_flag('APP_DEBUG') ? '1' : '0');
ini_set('log_errors', '1');

if (session_status() === PHP_SESSION_NONE) {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || str_starts_with((string) ($_ENV['APP_URL'] ?? ''), 'https://');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $https,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/auth.php';
