<?php
/**
 * Encabezado de las pantallas de acceso (login y registro).
 * Usa el mismo diseño del panel ZAMA (css/tokens.css, base.css, components.css).
 *
 * @var string $pageTitle
 * @var bool   $wide  tarjeta más ancha (registro)
 */
$pageTitle = $pageTitle ?? 'Acceso';
$wide      = $wide ?? false;
$appName   = $_ENV['APP_NAME'] ?? 'SPA ZAMA';
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#4F6A57">
    <title><?= e($pageTitle) ?> · <?= e($appName) ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= e(url('css/tokens.css')) ?>">
    <link rel="stylesheet" href="<?= e(url('css/base.css')) ?>">
    <link rel="stylesheet" href="<?= e(url('css/layout.css')) ?>">
    <link rel="stylesheet" href="<?= e(url('css/components.css')) ?>">
    <link rel="stylesheet" href="<?= e(url('css/auth.css')) ?>">
</head>
<body>
<div class="auth-page">
    <aside class="auth-aside">
        <div class="brand">
            <span class="brand-mark">❋</span>
            <span class="brand-name">SPA ZAMA</span>
            <span class="brand-tagline">Belleza · Bienestar · Equilibrio</span>
        </div>
        <p class="auth-aside-text">Administra clientes, citas, servicios y personal desde un solo lugar.</p>
        <div class="auth-aside-line"></div>
    </aside>

    <div class="auth-main">
        <div class="auth-center">
            <div class="card auth-card<?= $wide ? ' wide' : '' ?>">
<?php foreach (flash_pull() as $f): ?>
                <div class="auth-alert auth-alert-<?= e($f['type']) ?>"><?= e($f['msg']) ?></div>
<?php endforeach; ?>
