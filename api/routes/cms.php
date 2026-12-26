<?php
declare(strict_types=1);
/**
 * Website content editor, media library and blog.
 * - Content: edited text/images per website section, stored as JSON in pcs_content and merged over the
 *   built-in defaults by the React app.
 * - Media: pictures uploaded in the admin, stored in /images/media.
 * - Blog: posts written in the admin editor (HTML is cleaned by clean_blog_html before saving).
 */
const CONTENT_KEYS = ['HOME', 'ABOUT', 'FOUNDER', 'CONTACT', 'COURSE_PAGE', 'FOUNDER_TRAINER', 'SITE', 'PHOTOS', 'OPTIONS', 'MENU', 'SEO_EDIT',
    'INTERESTS', 'HERO_SLIDES', 'WHY', 'FAQS', 'REVIEWS', 'EVENT_PHOTOS', 'LANGUAGES', 'JOURNEY', 'GALLERY', 'WHY_SLIDES'];
/** All saved content sections, for the public website. Empty if the tables are not created yet. */
function content_overrides(): array
{
    try {
        $out = [];
        foreach (all('SELECT k, v FROM pcs_content') as $r) {
            $v = json_decode((string)$r['v'], true);
            if (is_array($v)) $out[$r['k']] = $v;
        }
        return $out;
    } catch (Throwable) {
        return [];
    }
}
/** Cleans edited content: text only (no HTML), no script links, limited depth and length. */
function clean_content($v, int $depth = 0)
{
    if ($depth > 6) fail(422, 'The content is nested too deeply.');
    if (is_array($v)) {
        $out = [];
        $n = 0;
        foreach ($v as $k => $x) {
            if (++$n > 300) fail(422, 'Too many items in one list.');
            $key = is_int($k) ? $k : preg_replace('/[^A-Za-z0-9_]/', '', (string)$k);
            if ($key === '' ) continue;
            $out[$key] = clean_content($x, $depth + 1);
        }
        return array_is_list($v) ? array_values($out) : $out;
    }
    if (is_string($v)) {
        $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
        // Browsers ignore tabs, line breaks and spaces inside a link scheme ("java<TAB>script:"), so check without them.
        $probe = preg_replace('/[\x00-\x20\x7F\xC2\xA0]+/', '', $s) ?? '';
        if (preg_match('/^(javascript|vbscript):/i', $probe) || preg_match('/^data:(text|image|application)\//i', $probe)) return '';
        return mb_substr($s, 0, 6000);
    }
    if (is_int($v) || is_float($v) || is_bool($v) || $v === null) return $v;
    return '';
}
route('GET', '/admin/content', function () {
    require_admin();
    return ['content' => (object)content_overrides()];
});
route('POST', '/admin/content/{key}', function ($p) {
    require_admin();
    if (!in_array($p['key'], CONTENT_KEYS, true)) fail(404, 'Unknown section.');
    $value = body()['value'] ?? null;
    if (!is_array($value)) fail(422, 'Nothing to save.');
    $json = json_encode(clean_content($value), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false || strlen($json) > 400000) fail(422, 'This section is too large to save.');
    q('REPLACE INTO pcs_content (k, v, updated_at) VALUES (?,?,?)', [$p['key'], $json, now()]);
    return ['ok' => true];
});
route('DELETE', '/admin/content/{key}', function ($p) {
    require_admin();
    if (!in_array($p['key'], CONTENT_KEYS, true)) fail(404, 'Unknown section.');
    q('DELETE FROM pcs_content WHERE k = ?', [$p['key']]);
    return ['ok' => true];
});
/* ---------- Media library ---------- */
function media_public(array $m): array
{
    return ['id' => (int)$m['id'], 'url' => '/images/media/' . rawurlencode($m['file']), 'title' => $m['title'],
        'width' => (int)$m['width'], 'height' => (int)$m['height'], 'bytes' => (int)$m['bytes'], 'created_at' => $m['created_at']];
}
/** Shrinks very large photos (phone cameras) so pages load fast. Needs the GD extension; skipped if missing. */
function shrink_image(string $path, string $mime, int $maxSide = 2400): void
{
    if (!extension_loaded('gd')) return;
    $info = @getimagesize($path);
    if (!$info || max($info[0], $info[1]) <= $maxSide) return;
    $create = ['image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng', 'image/webp' => 'imagecreatefromwebp'][$mime] ?? null;
    if (!$create || !function_exists($create)) return;
    $src = @$create($path);
    if (!$src) return;
    $ratio = $maxSide / max($info[0], $info[1]);
    $w = max(1, (int)round($info[0] * $ratio));
    $h = max(1, (int)round($info[1] * $ratio));
    $dst = imagecreatetruecolor($w, $h);
    if ($mime !== 'image/jpeg') { imagealphablending($dst, false); imagesavealpha($dst, true); }
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $w, $h, $info[0], $info[1]);
    if ($mime === 'image/jpeg') imagejpeg($dst, $path, 86);
    elseif ($mime === 'image/png') imagepng($dst, $path, 6);
    else imagewebp($dst, $path, 86);
    imagedestroy($src);
    imagedestroy($dst);
}
/** Where a library picture is used: website sections (by name) and blog articles (by title). */
function media_usage(array $files): array
{
    $hay = [];
    foreach (all('SELECT k, v FROM pcs_content') as $r) $hay[] = ['Website content: ' . $r['k'], (string)$r['v']];
    foreach (all('SELECT title, body, cover FROM pcs_posts') as $r) $hay[] = ['Article: ' . $r['title'], $r['body'] . ' ' . $r['cover']];
    $out = [];
    foreach ($files as $f) {
        $needle = '/images/media/' . rawurlencode($f);
        $alt = '/images/media/' . $f;
        $out[$f] = [];
        foreach ($hay as [$label, $text]) {
            // content is stored as JSON, so slashes may be escaped
            if (str_contains($text, $needle) || str_contains($text, $alt) || str_contains($text, str_replace('/', '\\/', $needle))) $out[$f][] = $label;
        }
    }
    return $out;
}
route('GET', '/admin/media', function () {
    require_admin();
    $rows = all('SELECT * FROM pcs_media ORDER BY id DESC LIMIT 500');
    $use = media_usage(array_column($rows, 'file'));
    return ['items' => array_map(fn($m) => media_public($m) + ['used_in' => $use[$m['file']] ?? []], $rows)];
});
route('POST', '/admin/media', function () {
    require_admin();
    rate_limit('media-upload:' . client_ip(), 120, 3600);
    $name = save_upload('file', 'media', ['image'], 15);
    if ($name === null) fail(422, 'Choose a picture to upload.', ['file' => 'Required']);
    $path = uploads_dir('media') . '/' . $name;
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path) ?: '';
    try { shrink_image($path, $mime); } catch (Throwable $e) { log_error($e); }
    clearstatcache(true, $path);
    $size = @getimagesize($path) ?: [0, 0];
    $title = str_in('title', 160);
    if ($title === '') $title = mb_substr(preg_replace('/\.[A-Za-z0-9]+$/', '', (string)($_FILES['file']['name'] ?? '')) ?? '', 0, 160);
    q('INSERT INTO pcs_media (file, title, width, height, bytes, created_at) VALUES (?,?,?,?,?,?)', [$name, $title, (int)$size[0], (int)$size[1], (int)filesize($path), now()]);
    return ['ok' => true, 'item' => media_public(one('SELECT * FROM pcs_media WHERE id = ?', [(int)db()->lastInsertId()]) ?? [])];
});
route('POST', '/admin/media/{id}', function ($p) {
    require_admin();
    q('UPDATE pcs_media SET title = ? WHERE id = ?', [str_in('title', 160), (int)$p['id']]);
    return ['ok' => true];
});
route('DELETE', '/admin/media/{id}', function ($p) {
    require_admin();
    $m = one('SELECT * FROM pcs_media WHERE id = ?', [(int)$p['id']]);
    if (!$m) fail(404, 'Picture not found.');
    delete_upload('media', $m['file']);
    q('DELETE FROM pcs_media WHERE id = ?', [(int)$m['id']]);
    return ['ok' => true];
});
/* ---------- Blog ---------- */
function post_slug(string $text, int $ignoreId = 0): string
{
    $base = mb_substr(slugify($text), 0, 90);
    if ($base === '') $base = 'post';
    $slug = $base;
    for ($i = 2; one('SELECT id FROM pcs_posts WHERE slug = ? AND id <> ?', [$slug, $ignoreId]); $i++) $slug = $base . '-' . $i;
    return $slug;
}
function post_card(array $r): array
{
    return ['id' => (int)$r['id'], 'slug' => $r['slug'], 'title' => $r['title'], 'excerpt' => $r['excerpt'], 'cover' => $r['cover'],
        'author' => $r['author'], 'published_at' => $r['published_at'], 'status' => (int)$r['status'], 'updated_at' => $r['updated_at']];
}
function post_excerpt(string $given, string $html): string
{
    if ($given !== '') return $given;
    return mb_substr(html_to_text(preg_replace('#</(p|h[1-6]|li|div|tr|blockquote|figcaption)>#i', ' ', $html) ?? $html), 0, 180);
}
route('GET', '/blog', function () {
    $page = max(1, (int)($_GET['page'] ?? 1));
    $per = 9;
    try {
        $total = (int)(one('SELECT COUNT(*) n FROM pcs_posts WHERE status = 1 AND published_at <= ?', [now()])['n'] ?? 0);
        $rows = all('SELECT id, slug, title, excerpt, cover, author, published_at, status, updated_at FROM pcs_posts WHERE status = 1 AND published_at <= ? ORDER BY published_at DESC, id DESC LIMIT ' . $per . ' OFFSET ' . (($page - 1) * $per), [now()]);
    } catch (Throwable) {
        return ['items' => [], 'total' => 0, 'per' => $per];
    }
    return ['items' => array_map('post_card', $rows), 'total' => $total, 'per' => $per];
});
route('GET', '/blog/{slug}', function ($p) {
    $r = one('SELECT * FROM pcs_posts WHERE slug = ? AND status = 1 AND published_at <= ?', [$p['slug'], now()]);
    if (!$r) fail(404, 'This article was not found.');
    $related = all('SELECT id, slug, title, excerpt, cover, author, published_at, status, updated_at FROM pcs_posts WHERE status = 1 AND published_at <= ? AND id <> ? ORDER BY published_at DESC LIMIT 3', [now(), (int)$r['id']]);
    return ['post' => post_card($r) + ['body' => $r['body'], 'seo_title' => $r['seo_title'], 'seo_description' => $r['seo_description'], 'minutes' => reading_minutes((string)$r['body'])],
        'related' => array_map('post_card', $related)];
});
route('GET', '/admin/posts', function () {
    require_admin();
    $rows = all('SELECT id, slug, title, excerpt, cover, author, published_at, status, updated_at FROM pcs_posts ORDER BY id DESC LIMIT 500');
    return ['items' => array_map('post_card', $rows)];
});
route('GET', '/admin/posts/{id}', function ($p) {
    require_admin();
    $r = one('SELECT * FROM pcs_posts WHERE id = ?', [(int)$p['id']]);
    if (!$r) fail(404, 'Post not found.');
    return ['post' => post_card($r) + ['body' => $r['body'], 'seo_title' => $r['seo_title'], 'seo_description' => $r['seo_description']]];
});
function save_post(?int $id): array
{
    $title = str_in('title', 200);
    if (mb_strlen($title) < 3) fail(422, 'Please enter a title.', ['title' => 'Enter a title']);
    $body = clean_blog_html(text_in('body', 400000));
    $status = int_in('status', 0) === 1 ? 1 : 0;
    if ($status === 1 && mb_strlen(html_to_text($body)) < 20) fail(422, 'Write some text before publishing.', ['body' => 'The article is empty']);
    $slugIn = str_in('slug', 120);
    $slug = post_slug($slugIn !== '' ? $slugIn : $title, $id ?? 0);
    $cover = str_in('cover', 255);
    if ($cover !== '' && !preg_match('#^(/images/|/static/|https://)#', $cover)) $cover = '';
    $pub = str_in('published_at', 20);
    $ts = $pub !== '' ? strtotime($pub) : false;
    $existing = $id ? one('SELECT published_at FROM pcs_posts WHERE id = ?', [$id]) : null;
    $publishedAt = $ts ? date('Y-m-d H:i:s', $ts) : ($existing['published_at'] ?? null);
    if ($status === 1 && !$publishedAt) $publishedAt = now();
    $fields = [$slug, $title, post_excerpt(text_in('excerpt', 400), $body), $body, $cover, str_in('author', 80),
        str_in('seo_title', 200), str_in('seo_description', 320), $status, $publishedAt];
    if ($id) {
        q('UPDATE pcs_posts SET slug=?, title=?, excerpt=?, body=?, cover=?, author=?, seo_title=?, seo_description=?, status=?, published_at=?, updated_at=? WHERE id=?', [...$fields, now(), $id]);
        return ['id' => $id, 'slug' => $slug];
    }
    q('INSERT INTO pcs_posts (slug, title, excerpt, body, cover, author, seo_title, seo_description, status, published_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', [...$fields, now(), now()]);
    return ['id' => (int)db()->lastInsertId(), 'slug' => $slug];
}
route('POST', '/admin/posts', function () { require_admin(); return ['ok' => true] + save_post(null); });
route('POST', '/admin/posts/{id}', function ($p) {
    require_admin();
    if (!one('SELECT id FROM pcs_posts WHERE id = ?', [(int)$p['id']])) fail(404, 'Post not found.');
    return ['ok' => true] + save_post((int)$p['id']);
});
route('DELETE', '/admin/posts/{id}', function ($p) {
    require_admin();
    q('DELETE FROM pcs_posts WHERE id = ?', [(int)$p['id']]);
    return ['ok' => true];
});
