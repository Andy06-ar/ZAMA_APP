<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/bootstrap.php';

/**
 * Destino tras el login: solo rutas internas simples (p. ej. "index.html").
 * Evita redirecciones abiertas.
 */
function safe_next(mixed $next): string
{
    if (is_string($next) && preg_match('#^[A-Za-z0-9_\-.]+(/[A-Za-z0-9_\-.]+)*$#', $next) && !str_contains($next, '..')) {
        return $next;
    }
    return 'index.html';
}

$next = safe_next($_GET['next'] ?? $_POST['next'] ?? null);
if (is_logged_in()) {
    redirect($next);
}

$errors = [];
$correo = '';

if (is_post()) {
    csrf_verify();
    $correo = mb_strtolower(post_str('correo'));
    $pass   = $_POST['pass'] ?? '';

    if (login_blocked($correo)) {
        $errors[] = 'Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.';
    } elseif ($correo === '' || !is_string($pass) || $pass === '') {
        $errors[] = 'Escribe tu correo y tu contraseña.';
    } else {
        $stmt = db()->prepare('SELECT id_Usuarios, nombre, pass FROM Usuarios WHERE correo = ? AND activo = 1 AND rol IS NOT NULL LIMIT 1');
        $stmt->execute([$correo]);
        $user = $stmt->fetch();

        // Se verifica siempre un hash para no revelar si el correo existe por tiempo de respuesta
        $hash = $user['pass'] ?? '$2y$10$JOyYpurK6YjEDyKP67EEn./4/VPbxfJdxRv7MPcVOE2ijIFN6Zx32';
        if (password_verify($pass, $hash) && $user) {
            if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
                db()->prepare('UPDATE Usuarios SET pass = ? WHERE id_Usuarios = ?')
                    ->execute([password_hash($pass, PASSWORD_DEFAULT), $user['id_Usuarios']]);
            }
            login_clear($correo);
            login_user($user);
            redirect($next);
        }
        login_fail($correo);
        $errors[] = 'Correo o contraseña incorrectos.';
    }
}

$pageTitle = 'Iniciar sesión';
require __DIR__ . '/includes/auth_header.php';
?>
<p class="eyebrow">Bienvenido</p>
<h1>Iniciar sesión</h1>
<p class="page-subtitle">Accede al panel administrativo de SPA ZAMA.</p>

<?php if ($errors): ?>
    <div class="auth-alert auth-alert-error"><ul><?php foreach ($errors as $err): ?><li><?= e($err) ?></li><?php endforeach; ?></ul></div>
<?php endif; ?>

<form method="post" action="" novalidate>
    <?= csrf_field() ?>
    <input type="hidden" name="next" value="<?= e($next) ?>">
    <div class="field">
        <label for="correo">Correo electrónico</label>
        <input type="email" id="correo" name="correo" value="<?= e($correo) ?>" required autofocus autocomplete="username">
    </div>
    <div class="field">
        <label for="pass">Contraseña</label>
        <input type="password" id="pass" name="pass" required autocomplete="current-password">
    </div>
    <button type="submit" class="btn btn-primary btn-block">Entrar</button>
</form>

<?php if (env_flag('ALLOW_REGISTRATION')): ?>
<p class="auth-alt">¿No tienes cuenta? <a href="<?= e(url('registro.php')) ?>">Regístrate</a></p>
<?php endif; ?>
<?php require __DIR__ . '/includes/auth_footer.php'; ?>
