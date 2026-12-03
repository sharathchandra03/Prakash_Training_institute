<?php
declare(strict_types=1);

require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/http.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/mailer.php';
require __DIR__ . '/lib/otp.php';
require __DIR__ . '/lib/sanitize.php';
require __DIR__ . '/lib/course.php';
require __DIR__ . '/lib/upload.php';
require __DIR__ . '/lib/razorpay.php';
require __DIR__ . '/lib/migrate.php';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

/** @var array<int, array{0:string,1:string,2:callable}> $ROUTES */
$ROUTES = [];
function route(string $method, string $pattern, callable $fn): void
{
    global $ROUTES;
    $ROUTES[] = [$method, '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $pattern) . '$#', $fn];
}

require __DIR__ . '/routes/public.php';
require __DIR__ . '/routes/student.php';
require __DIR__ . '/routes/admin.php';

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = '/' . trim(preg_replace('#^.*?/api#', '', $path, 1) ?? '', '/');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $matchedPath = false;
    foreach ($ROUTES as [$m, $re, $fn]) {
        if (!preg_match($re, $path, $args)) continue;
        $matchedPath = true;
        if ($m !== $method) continue;
        $params = array_filter($args, 'is_string', ARRAY_FILTER_USE_KEY);
        if ($path !== '/payments/webhook') check_csrf();
        $result = $fn($params);
        if ($result !== null) json_out($result);
        exit;
    }
    fail($matchedPath ? 405 : 404, $matchedPath ? 'Method not allowed.' : 'Not found.');
} catch (HttpError $e) {
    json_out(['ok' => false, 'message' => $e->getMessage(), 'errors' => (object)$e->errors], $e->status);
} catch (Throwable $e) {
    log_error($e);
    $debug = false;
    try { $debug = (bool)cfg('debug', false); } catch (Throwable) {}
    json_out(['ok' => false, 'message' => $debug ? $e->getMessage() : 'Something went wrong on our side. Please try again.'], 500);
}
