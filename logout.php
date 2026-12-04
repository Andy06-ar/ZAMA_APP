<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/bootstrap.php';

if (is_post()) {
    csrf_verify();
    logout_user();
    flash('success', 'Sesión cerrada.');
}
redirect('login.php');
