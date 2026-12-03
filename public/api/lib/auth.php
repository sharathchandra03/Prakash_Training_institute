<?php
declare(strict_types=1);

function csrf_token(): string
{
    session_boot();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}

/** Every state-changing request must echo the session's CSRF token in X-CSRF-Token. */
function check_csrf(): void
{
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) return;
    session_boot();
    $sent = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    if ($sent === '' || empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $sent)) {
        fail(419, 'Your session has expired. Please refresh the page and try again.');
    }
}

function student_id(): ?int
{
    session_boot();
    return isset($_SESSION['student_id']) ? (int)$_SESSION['student_id'] : null;
}
function require_student(): array
{
    $id = student_id();
    $s = $id ? one('SELECT * FROM tbl_students WHERE _id = ?', [$id]) : null;
    if (!$s || (int)$s['status'] !== 1 || (int)$s['is_block'] === 1) {
        unset($_SESSION['student_id']);
        fail(401, 'Please log in to continue.');
    }
    return $s;
}
function login_student(int $id): void
{
    session_boot();
    session_regenerate_id(true);
    $_SESSION['student_id'] = $id;
    unset($_SESSION['csrf']);
}

function admin_id(): ?int
{
    session_boot();
    return isset($_SESSION['admin_id']) ? (int)$_SESSION['admin_id'] : null;
}
function require_admin(): array
{
    $id = admin_id();
    $a = $id ? one('SELECT _id, username, email_id, password FROM tbl_login WHERE _id = ?', [$id]) : null;
    // Idle timeout: 4 hours
    if (!$a || (time() - (int)($_SESSION['admin_seen'] ?? 0)) > 14400) {
        unset($_SESSION['admin_id'], $_SESSION['admin_seen']);
        fail(401, 'Please log in to the admin panel.');
    }
    $_SESSION['admin_seen'] = time();
    return $a;
}
function login_admin(int $id): void
{
    session_boot();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = $id;
    $_SESSION['admin_seen'] = time();
    unset($_SESSION['csrf']);
}

/** Old admin passwords were plain MD5. Those are refused until the installer sets a proper hash. */
function is_legacy_hash(string $h): bool
{
    return (bool)preg_match('/^[a-f0-9]{32}$/i', $h);
}

/** Simple fixed-window rate limit stored in the database. */
function rate_limit(string $bucket, int $max, int $seconds): void
{
    $key = hash('sha256', $bucket);
    $row = one('SELECT hits, window_start FROM pcs_rate_limits WHERE k = ?', [$key]);
    $nowTs = time();
    if (!$row || $nowTs - (int)$row['window_start'] >= $seconds) {
        q('REPLACE INTO pcs_rate_limits (k, hits, window_start) VALUES (?, 1, ?)', [$key, $nowTs]);
        return;
    }
    if ((int)$row['hits'] >= $max) {
        fail(429, 'Too many attempts. Please wait a few minutes and try again.');
    }
    q('UPDATE pcs_rate_limits SET hits = hits + 1 WHERE k = ?', [$key]);
}
