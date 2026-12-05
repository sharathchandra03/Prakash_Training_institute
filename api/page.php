<?php
declare(strict_types=1);
/**
 * Serves the website (index.html) with the right SEO tags for each address, before any JavaScript runs:
 * title, meta description, canonical URL, Open Graph / Twitter tags (WhatsApp, Facebook, LinkedIn previews),
 * structured data (Google), robots rules and the correct HTTP status (404 for pages that do not exist).
 * Page titles and descriptions come from seo.json, the same file the React app uses.
 */

$index = @file_get_contents(dirname(__DIR__) . '/index.html');
if ($index === false) { http_response_code(500); exit('Website files are missing (index.html).'); }
$seo = json_decode((string)@file_get_contents(__DIR__ . '/seo.json'), true) ?: ['pages' => [], 'noindexPrefixes' => [], 'redirects' => []];

// Page titles, descriptions, share picture and icon edited in Admin > Site settings win over seo.json.
$custom = [];
try {
    require_once __DIR__ . '/lib/bootstrap.php';
    foreach (all("SELECT k, v FROM pcs_content WHERE k IN ('SEO_EDIT', 'OPTIONS')") as $row) $custom[$row['k']] = json_decode((string)$row['v'], true) ?: [];
} catch (Throwable $e) { /* not set up yet: use the built-in values */ }
foreach (($custom['SEO_EDIT']['pages'] ?? []) as $k => $p) {
    if (!is_array($p) || !isset($seo['pages'][$k])) continue;
    foreach (['title', 'description'] as $f) if (isset($p[$f]) && is_string($p[$f])) $seo['pages'][$k][$f] = $p[$f];
}
if (!empty($custom['SEO_EDIT']['ogImage']) && is_string($custom['SEO_EDIT']['ogImage']) && preg_match('#^/#', $custom['SEO_EDIT']['ogImage'])) $seo['ogImage'] = $custom['SEO_EDIT']['ogImage'];
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
$host = strtolower(preg_replace('/[^a-z0-9.\-:]/i', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost')));
$origin = ($https ? 'https://' : 'http://') . $host;
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
$query = (string)($_SERVER['QUERY_STRING'] ?? '');

// One address per page: drop trailing slashes and send old short URLs to their pages (301 = permanent).
if ($path !== '/' && str_ends_with($path, '/')) {
    header('Location: ' . rtrim($path, '/') . ($query !== '' ? "?$query" : ''), true, 301);
    exit;
}
$route = trim($path, '/');
if (isset($seo['redirects'][$route])) {
    header('Location: /' . $seo['redirects'][$route] . ($query !== '' ? "?$query" : ''), true, 301);
    exit;
}

$siteName = $seo['siteName'] ?? 'Prakash Cellular Service – Training Center';
$short = $seo['shortName'] ?? 'Prakash Cellular Service';
$status = 200;
$noindex = false;
$title = $seo['defaultTitle'] ?? $siteName;
$description = $seo['pages']['']['description'] ?? '';
$image = $origin . ($seo['ogImage'] ?? '');
$type = 'website';
$schemas = [];

$org = [
    '@type' => 'EducationalOrganization', '@id' => "$origin/#organization", 'name' => $siteName, 'url' => "$origin/",
    'logo' => $origin . ($seo['logo'] ?? ''), 'image' => $image,
    'telephone' => $seo['organization']['telephone'] ?? null, 'foundingDate' => $seo['organization']['foundingDate'] ?? null,
    'address' => ['@type' => 'PostalAddress'] + ($seo['organization']['address'] ?? []),
];
$crumbs = fn(array $items) => ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(
    fn($i, $k) => ['@type' => 'ListItem', 'position' => $k + 1, 'name' => $i[0], 'item' => $origin . '/' . $i[1]], $items, array_keys($items))];
$setPage = function (array $p) use (&$title, &$description, $short) {
    if (($p['title'] ?? '') !== '') $title = $p['title'] . ' | ' . $short;
    if (($p['description'] ?? '') !== '') $description = $p['description'];
};

$first = explode('/', $route)[0];
if (array_key_exists($route, $seo['pages'])) {
    $setPage($seo['pages'][$route]);
    if ($route === '') $schemas[] = $org + ['description' => $description];
    else $schemas[] = $crumbs([['Home', ''], [$seo['pages'][$route]['title'], $route]]);
} elseif (in_array($first, $seo['noindexPrefixes'] ?? [], true)) {
    $noindex = true; // login, admin, student pages: usable, but kept out of search results
    if (!empty($seo['privateTitles'][$first])) $title = $seo['privateTitles'][$first] . ' | ' . $short;
} elseif (preg_match('#^courses/([a-z0-9-]+)$#', $route, $m)) {
    $course = null;
    $dbOk = true;
    try {
        require_once __DIR__ . '/lib/bootstrap.php';
        require_once __DIR__ . '/lib/sanitize.php';
        require_once __DIR__ . '/lib/course.php';
        foreach (all('SELECT * FROM tbl_course WHERE status = 1') as $c) if (slugify($c['name']) === $m[1]) { $course = $c; break; }
    } catch (Throwable $e) {
        $dbOk = false; // site not set up yet or database busy: serve the page normally
    }
    if ($course) {
        $title = $course['name'] . ' | ' . $short;
        $description = trim((string)$course['short_dec']) ?: $course['subtitle'];
        if ($course['logo']) $image = $origin . image_url('course', $course['logo']);
        $schemas[] = [
            '@type' => 'Course', 'name' => $course['name'], 'description' => $description,
            'url' => "$origin/$route", 'image' => $image,
            'provider' => ['@type' => 'EducationalOrganization', 'name' => $siteName, 'sameAs' => "$origin/"],
            'offers' => ['@type' => 'Offer', 'category' => 'Paid'],
            'hasCourseInstance' => ['@type' => 'CourseInstance', 'courseMode' => 'Onsite',
                'courseSchedule' => ['@type' => 'Schedule', 'repeatFrequency' => 'Daily', 'description' => (string)$course['timing']],
                'location' => ['@type' => 'Place', 'name' => $siteName, 'address' => ['@type' => 'PostalAddress'] + ($seo['organization']['address'] ?? [])]],
        ];
        $schemas[] = $crumbs([['Home', ''], ['Courses', 'courses'], [$course['name'], $route]]);
    } elseif ($dbOk) {
        $status = 404;
    }
} elseif (preg_match('#^blog/([a-z0-9-]+)$#', $route, $m)) {
    $post = null;
    $dbOk = true;
    try {
        require_once __DIR__ . '/lib/bootstrap.php';
        require_once __DIR__ . '/lib/sanitize.php';
        $post = one('SELECT * FROM pcs_posts WHERE slug = ? AND status = 1 AND published_at <= ?', [$m[1], now()]);
    } catch (Throwable $e) {
        $dbOk = false;
    }
    if ($post) {
        $title = ($post['seo_title'] !== '' ? $post['seo_title'] : $post['title']) . ' | ' . $short;
        $description = $post['seo_description'] !== '' ? $post['seo_description'] : ($post['excerpt'] !== '' ? $post['excerpt'] : mb_substr(html_to_text((string)$post['body']), 0, 160));
        if ($post['cover'] !== '') $image = preg_match('#^https://#', $post['cover']) ? $post['cover'] : $origin . $post['cover'];
        $type = 'article';
        $schemas[] = [
            '@type' => 'BlogPosting', 'headline' => $post['title'], 'description' => $description, 'image' => $image,
            'datePublished' => date('c', strtotime((string)$post['published_at'])), 'dateModified' => date('c', strtotime((string)$post['updated_at'])),
            'author' => ['@type' => 'Person', 'name' => $post['author'] !== '' ? $post['author'] : 'Prakash Vishwakarma'],
            'publisher' => ['@type' => 'EducationalOrganization', 'name' => $siteName, 'logo' => ['@type' => 'ImageObject', 'url' => $origin . ($seo['logo'] ?? '')]],
            'mainEntityOfPage' => "$origin/$route",
        ];
        $schemas[] = $crumbs([['Home', ''], ['Blog', 'blog'], [$post['title'], $route]]);
    } elseif ($dbOk) {
        $status = 404;
    }
} else {
    $status = 404;
}
if ($status === 404) { $title = 'Page not found | ' . $short; $noindex = true; }

// Hostinger's temporary preview addresses must never be indexed (avoids duplicate copies in Google).
$staging = (bool)preg_match('/(\.hostingersite\.com|\.hostinger\.(site|dev|io)|localhost|127\.0\.0\.1)(:\d+)?$/', $host);

$e = fn(string $s) => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$canonical = $origin . '/' . $route;
$tags = [
    "<title>{$e($title)}</title>",
    "<meta name=\"description\" content=\"{$e($description)}\" />",
    $status === 200 && !$noindex ? "<link rel=\"canonical\" href=\"{$e($canonical)}\" />" : '',
    $staging ? '<meta name="robots" content="noindex, nofollow" data-keep="1" />' : ($noindex ? '<meta name="robots" content="noindex, follow" />' : ''),
    "<meta property=\"og:type\" content=\"$type\" />",
    "<meta property=\"og:site_name\" content=\"{$e($siteName)}\" />",
    "<meta property=\"og:locale\" content=\"en_IN\" />",
    "<meta property=\"og:title\" content=\"{$e($title)}\" />",
    "<meta property=\"og:description\" content=\"{$e($description)}\" />",
    "<meta property=\"og:url\" content=\"{$e($canonical)}\" />",
    "<meta property=\"og:image\" content=\"{$e($image)}\" />",
    '<meta name="twitter:card" content="summary_large_image" />',
    "<meta name=\"twitter:title\" content=\"{$e($title)}\" />",
    "<meta name=\"twitter:description\" content=\"{$e($description)}\" />",
    "<meta name=\"twitter:image\" content=\"{$e($image)}\" />",
];
if ($schemas && !$noindex) {
    $graph = json_encode(['@context' => 'https://schema.org', '@graph' => array_map(fn($s) => array_filter($s, fn($v) => $v !== null), $schemas)],
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP);
    $tags[] = '<script type="application/ld+json">' . $graph . '</script>';
}
$head = implode("\n    ", array_filter($tags));
$html = preg_replace('#<!--seo:start-->.*?<!--seo:end-->#s', $head, $index, 1) ?? $index;
$icon = $custom['OPTIONS']['favicon'] ?? '';
if (is_string($icon) && preg_match('#^(/[\w./%-]+|https://[^\s"<>]+)$#', $icon)) {
    $html = preg_replace('#<link rel="icon" href="[^"]*" />#', '<link rel="icon" href="' . $e($icon) . '" />', $html, 1) ?? $html;
}

http_response_code($status);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
if ($staging || $noindex) header('X-Robots-Tag: noindex');
echo $html;
