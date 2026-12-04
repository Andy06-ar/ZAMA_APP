<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/bootstrap.php';

require_guest();

// El registro público está apagado por defecto: las cuentas las crea un Administrador
// desde la sección Usuarios. Se activa con ALLOW_REGISTRATION=true en el .env.
if (!env_flag('ALLOW_REGISTRATION')) {
    flash('error', 'El registro público está deshabilitado. Pide a un Administrador que cree tu cuenta.');
    redirect('login.php');
}

$errors = [];
$data   = ['nombre' => '', 'correo' => '', 'num' => '', 'puesto' => ''];

if (is_post()) {
    csrf_verify();
    foreach ($data as $k => $_) {
        $data[$k] = post_str($k);
    }
    $data['correo'] = mb_strtolower($data['correo']);
    $pass  = $_POST['pass'] ?? '';
    $pass2 = $_POST['pass2'] ?? '';
    $pass  = is_string($pass) ? $pass : '';
    $pass2 = is_string($pass2) ? $pass2 : '';

    if ($data['nombre'] === '' || mb_strlen($data['nombre']) > 100) {
        $errors['nombre'] = 'El nombre es obligatorio (máx. 100 caracteres).';
    }
    if (!filter_var($data['correo'], FILTER_VALIDATE_EMAIL) || mb_strlen($data['correo']) > 150) {
        $errors['correo'] = 'Escribe un correo válido.';
    }
    if ($data['num'] !== '' && !preg_match('/^[0-9+\-\s()]{7,20}$/', $data['num'])) {
        $errors['num'] = 'Teléfono inválido (7 a 20 dígitos).';
    }
    if ($data['puesto'] === '' || mb_strlen($data['puesto']) > 80) {
        $errors['puesto'] = 'El puesto es obligatorio (máx. 80 caracteres).';
    }
    if (mb_strlen($pass) < 8) {
        $errors['pass'] = 'La contraseña debe tener al menos 8 caracteres.';
    } elseif ($pass !== $pass2) {
        $errors['pass2'] = 'Las contraseñas no coinciden.';
    }

    if (!$errors) {
        try {
            // Las cuentas creadas desde el registro público entran como "Recepción"
            $stmt = db()->prepare("INSERT INTO Usuarios (nombre, correo, pass, num, puesto, rol) VALUES (?, ?, ?, ?, ?, 'Recepción')");
            $stmt->execute([
                $data['nombre'],
                $data['correo'],
                password_hash($pass, PASSWORD_DEFAULT),
                $data['num'] !== '' ? $data['num'] : null,
                $data['puesto'],
            ]);
            flash('success', 'Cuenta creada. Ya puedes iniciar sesión.');
            redirect('login.php');
        } catch (PDOException $ex) {
            if ($ex->getCode() === '23000') {
                $errors['correo'] = 'Ese correo ya está registrado.';
            } else {
                throw $ex;
            }
        }
    }
}

$pageTitle = 'Crear cuenta';
$wide = true;
require __DIR__ . '/includes/auth_header.php';
?>
<p class="eyebrow">Nueva cuenta</p>
<h1>Crear cuenta</h1>
<p class="page-subtitle">Regístrate para acceder al panel de SPA ZAMA.</p>

<?php if ($errors): ?>
    <div class="auth-alert auth-alert-error"><ul><?php foreach ($errors as $err): ?><li><?= e($err) ?></li><?php endforeach; ?></ul></div>
<?php endif; ?>

<form method="post" action="" novalidate>
    <?= csrf_field() ?>
    <div class="field">
        <label for="nombre">Nombre completo</label>
        <input type="text" id="nombre" name="nombre" maxlength="100" value="<?= e($data['nombre']) ?>" class="<?= isset($errors['nombre']) ? 'invalid' : '' ?>" required autofocus>
    </div>
    <div class="field">
        <label for="correo">Correo electrónico</label>
        <input type="email" id="correo" name="correo" maxlength="150" value="<?= e($data['correo']) ?>" class="<?= isset($errors['correo']) ? 'invalid' : '' ?>" required autocomplete="username">
    </div>
    <div class="form-grid">
        <div class="field">
            <label for="num">Teléfono <span class="hint">(opcional)</span></label>
            <input type="text" id="num" name="num" maxlength="20" value="<?= e($data['num']) ?>" class="<?= isset($errors['num']) ? 'invalid' : '' ?>" inputmode="tel">
        </div>
        <div class="field">
            <label for="puesto">Puesto</label>
            <input type="text" id="puesto" name="puesto" maxlength="80" list="puestos" value="<?= e($data['puesto']) ?>" class="<?= isset($errors['puesto']) ? 'invalid' : '' ?>" required>
            <datalist id="puestos">
                <option value="Esteticista"><option value="Recepcionista"><option value="Masajista"><option value="Administrador">
            </datalist>
        </div>
    </div>
    <div class="form-grid">
        <div class="field">
            <label for="pass">Contraseña <span class="hint">(mín. 8)</span></label>
            <input type="password" id="pass" name="pass" minlength="8" class="<?= isset($errors['pass']) ? 'invalid' : '' ?>" required autocomplete="new-password">
        </div>
        <div class="field">
            <label for="pass2">Confirmar contraseña</label>
            <input type="password" id="pass2" name="pass2" minlength="8" class="<?= isset($errors['pass2']) ? 'invalid' : '' ?>" required autocomplete="new-password">
        </div>
    </div>
    <button type="submit" class="btn btn-primary btn-block">Registrarme</button>
</form>

<p class="auth-alt">¿Ya tienes cuenta? <a href="<?= e(url('login.php')) ?>">Inicia sesión</a></p>
<?php require __DIR__ . '/includes/auth_footer.php'; ?>
