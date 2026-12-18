<?php
declare(strict_types=1);

function start_session(): void
{
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '86400');
    session_set_cookie_params([
        'lifetime' => 86400,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Strict',
        'secure' => !empty($_SERVER['HTTPS']),
    ]);
    if (getenv('SESSION_DIR')) {
        session_save_path(getenv('SESSION_DIR'));   // used by the tests
    }
    session_start();
    $_SESSION['owner'] ??= bin2hex(random_bytes(16));
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

function csrf_is_valid(): bool
{
    return hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
}

/** Encode user-controlled text before putting it into HTML. */
function e(?string $text): string
{
    return htmlspecialchars((string) $text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
