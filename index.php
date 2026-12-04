<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/bootstrap.php';

// La interfaz es index.html (consume la API de /api). Sin sesión, pasa por el login.
redirect(is_logged_in() ? 'index.html' : 'login.php?next=index.html');
