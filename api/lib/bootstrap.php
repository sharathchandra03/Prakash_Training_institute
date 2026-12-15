<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Kolkata');

final class HttpError extends Exception
{
    public function __construct(public int $status, string $message, public array $errors = [])
    {
        parent::__construct($message);
    }
}

function config_path(): string
{
    $env = getenv('PCS_CONFIG');
    return $env ? $env : __DIR__ . '/../config.php';
}

function cfg(?string $key = null, $default = null)
{
    static $c = null;
    if ($c === null) {
        $p = config_path();
        if (!is_file($p)) {
            throw new HttpError(503, 'The site is not set up yet. Open /api/install.php to finish setup.');
        }
        $c = require $p;
    }
    if ($key === null) return $c;
    $v = $c;
    foreach (explode('.', $key) as $k) {
        if (!is_array($v) || !array_key_exists($k, $v)) return $default;
        $v = $v[$k];
    }
    return $v;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $d = cfg('db');
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $d['host'], (int)($d['port'] ?? 3306), $d['name']);
        $pdo = new PDO($dsn, $d['user'], $d['password'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        $pdo->exec("SET time_zone = '+05:30'");
    }
    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}
function one(string $sql, array $params = []): ?array
{
    $r = q($sql, $params)->fetch();
    return $r === false ? null : $r;
}
function all(string $sql, array $params = []): array
{
    return q($sql, $params)->fetchAll();
}
function now(): string { return date('Y-m-d H:i:s'); }

function storage_dir(string $sub = ''): string
{
    $d = rtrim((string)cfg('storage_dir', __DIR__ . '/../storage'), '/');
    $d .= $sub !== '' ? '/' . $sub : '';
    if (!is_dir($d)) @mkdir($d, 0750, true);
    return $d;
}
function uploads_dir(string $sub): string
{
    $d = rtrim((string)cfg('uploads_dir', dirname(__DIR__, 2) . '/images'), '/') . '/' . $sub;
    if (!is_dir($d)) @mkdir($d, 0755, true);
    return $d;
}

function log_error(Throwable $e): void
{
    $line = '[' . now() . '] ' . get_class($e) . ': ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine() . PHP_EOL;
    @file_put_contents(storage_dir('logs') . '/error.log', $line, FILE_APPEND | LOCK_EX);
}

function session_boot(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('PCSSESS');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $secure, 'httponly' => true, 'samesite' => 'Lax']);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '28800');
    session_start();
}

function client_ip(): string { return (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'); }
