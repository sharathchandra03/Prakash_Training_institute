<?php
declare(strict_types=1);

function json_out($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/** Request body: JSON or form fields. */
function body(): array
{
    static $b = null;
    if ($b !== null) return $b;
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    if (str_contains($ct, 'application/json')) {
        $raw = file_get_contents('php://input') ?: '';
        $b = json_decode($raw, true);
        if (!is_array($b)) $b = [];
    } else {
        $b = $_POST;
    }
    return $b;
}

/** Single-line text: strips control characters and line breaks, trims, caps length. */
function str_in(string $key, int $max = 255, ?array $src = null): string
{
    $v = ($src ?? body())[$key] ?? '';
    if (is_array($v)) return '';
    $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)$v) ?? '';
    return mb_substr(trim(preg_replace('/\s+/u', ' ', $v) ?? ''), 0, $max);
}
/** Multi-line text: keeps line breaks, strips other control characters. */
function text_in(string $key, int $max = 5000, ?array $src = null): string
{
    $v = ($src ?? body())[$key] ?? '';
    if (is_array($v)) return '';
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string)$v) ?? '';
    return mb_substr(trim($v), 0, $max);
}
function int_in(string $key, ?int $default = null, ?array $src = null): ?int
{
    $v = ($src ?? body())[$key] ?? null;
    if ($v === null || $v === '' || !is_numeric($v)) return $default;
    return (int)$v;
}

function fail(int $status, string $message, array $errors = []): never
{
    throw new HttpError($status, $message, $errors);
}

function validate_phone(string $p): bool
{
    $digits = preg_replace('/\D/', '', $p) ?? '';
    return (bool)preg_match('/^\+?[\d\s\-()]{10,20}$/', $p) && strlen($digits) >= 10 && strlen($digits) <= 15;
}
/** Indian mobile numbers are stored as their last 10 digits, the same as the old site. */
function normalize_mobile(string $p): string
{
    $digits = preg_replace('/\D/', '', $p) ?? '';
    return strlen($digits) > 10 ? substr($digits, -10) : $digits;
}

function page_params(): array
{
    $page = max(1, (int)($_GET['page'] ?? 1));
    $per = min(100, max(5, (int)($_GET['per'] ?? 20)));
    return [$page, $per, ($page - 1) * $per];
}

function mask_email(string $e): string
{
    [$u, $d] = array_pad(explode('@', $e, 2), 2, '');
    return mb_substr($u, 0, 2) . str_repeat('•', max(1, mb_strlen($u) - 2)) . '@' . $d;
}
function mask_mobile(string $m): string
{
    return strlen($m) >= 4 ? str_repeat('•', strlen($m) - 4) . substr($m, -4) : $m;
}
