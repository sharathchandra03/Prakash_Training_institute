<?php
declare(strict_types=1);

function slugify(string $name): string
{
    $s = mb_strtolower($name);
    $s = str_replace(['&', '–', '—'], [' and ', '-', '-'], $s);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    return trim($s, '-');
}

function duration_text(int $n, int $type): string
{
    $unit = [0 => 'day', 1 => 'month', 2 => 'year'][$type] ?? 'day';
    return $n . ' ' . $unit . ($n === 1 ? '' : 's');
}

function youtube_id(?string $url): string
{
    if (!$url) return '';
    return preg_match('~(?:youtu\.be/|v=|embed/|shorts/)([\w-]{6,})~', $url, $m) ? $m[1] : '';
}

/** Splits a description into intro HTML and the "Benefits" bullet list (if present). */
function split_benefits(string $html): array
{
    $clean = clean_html($html);
    if (!preg_match('#<h[2-6]>[^<]*benefit[^<]*</h[2-6]>#i', $clean, $m, PREG_OFFSET_CAPTURE)) {
        return [$clean, []];
    }
    $intro = trim(substr($clean, 0, $m[0][1]));
    $rest = substr($clean, $m[0][1]);
    preg_match_all('#<li>(.*?)</li>#s', $rest, $li);
    $items = array_values(array_filter(array_map(fn($x) => html_to_text($x), $li[1])));
    return [$intro, $items];
}

/** Three short selling points for the course cards: the ones written in the admin, else the first benefits. */
function course_points(array $c, array $benefits): array
{
    $own = array_values(array_filter(array_map('trim', preg_split('/\R/', (string)($c['card_points'] ?? '')) ?: [])));
    return array_slice($own ?: $benefits, 0, 3);
}
function course_tags(array $c): array
{
    $n = mb_strtolower($c['name'] . ' ' . $c['subtitle']);
    $tags = [];
    $kind = (string)($c['kind'] ?? '');
    if ($kind === 'master') return ['advanced', 'mobile', 'laptop', 'iphone', 'android', 'macbook'];
    if ($kind === 'custom') return ['custom'];
    if ($kind === 'combo') return ['combo', 'mobile', 'laptop', 'iphone', 'android', 'macbook'];
    if (str_contains($n, 'iphone')) $tags[] = 'iphone';
    if (str_contains($n, 'android')) $tags[] = 'android';
    if (str_contains($n, 'laptop')) $tags[] = 'laptop';
    if (str_contains($n, 'macbook')) $tags[] = 'macbook';
    if (str_contains($n, 'mobile') || str_contains($n, 'iphone') || str_contains($n, 'android')) $tags[] = 'mobile';
    if (str_contains($n, 'mobile') && str_contains($n, 'laptop')) { $tags[] = 'iphone'; $tags[] = 'android'; }
    return array_values(array_unique($tags));
}
function is_weekend(array $c): bool
{
    return stripos($c['name'], 'weekend') !== false || stripos((string)$c['timing'], 'sat - sun') !== false;
}

function image_url(string $folder, ?string $file): string
{
    return $file ? '/images/' . $folder . '/' . rawurlencode($file) : '';
}

/** The look choices for a course page banner. Only known values are kept; everything else falls back to the default. */
function hero_style_clean($raw): array
{
    $in = is_array($raw) ? $raw : (json_decode((string)$raw, true) ?: []);
    $pos = ['center', 'top', 'bottom', 'left', 'right'];
    $pick = fn(string $k, array $ok, $def) => in_array($in[$k] ?? null, $ok, true) ? $in[$k] : $def;
    $num = fn(string $k, int $lo, int $hi, int $def) => isset($in[$k]) && is_numeric($in[$k]) ? max($lo, min($hi, (int)$in[$k])) : $def;
    return [
        'bg_show' => !empty($in) && array_key_exists('bg_show', $in) ? (int)!empty($in['bg_show']) : 1,
        'bg_opacity' => $num('bg_opacity', 0, 100, 16),
        'bg_blur' => $num('bg_blur', 0, 20, 0),
        'bg_position' => $pick('bg_position', $pos, 'center'),
        'bg_theme' => $pick('bg_theme', ['navy', 'blue', 'teal', 'green', 'saffron', 'purple', 'black'], 'navy'),
        'img_show' => !empty($in) && array_key_exists('img_show', $in) ? (int)!empty($in['img_show']) : 1,
        'img_fit' => $pick('img_fit', ['cover', 'contain'], 'cover'),
        'img_position' => $pick('img_position', $pos, 'center'),
        'img_zoom' => $num('img_zoom', 100, 160, 100),
        'img_frame' => $pick('img_frame', ['glass', 'plain', 'none'], 'glass'),
        'img_ratio' => $pick('img_ratio', ['16/9', '3/2', '4/3', '1/1', '4/5'], '16/9'),
    ];
}
/** Public shape of a course, used by the website. */
function course_public(array $c): array
{
    [$intro, $benefits] = split_benefits((string)$c['description']);
    return [
        'id'         => (int)$c['_id'],
        'slug'       => slugify($c['name']),
        'name'       => $c['name'],
        'subtitle'   => $c['subtitle'],
        'summary'    => $c['short_dec'],
        'intro_html' => $intro,
        'benefits'   => $benefits,
        'duration'   => trim((string)($c['duration_label'] ?? '')) !== '' ? trim((string)$c['duration_label']) : ((int)$c['duration'] > 0 ? duration_text((int)$c['duration'], (int)$c['duration_type']) : 'Shared when you enquire'),
        'weekend'    => is_weekend($c),
        'timing'     => $c['timing'],
        'kind'       => (string)($c['kind'] ?? ''),
        'level'      => (string)($c['course_level'] ?? ''),
        'cta_label'  => trim((string)($c['cta_label'] ?? '')) !== '' ? trim((string)$c['cta_label']) : 'Enroll Now',
        'points'     => course_points($c, $benefits),
        'image'      => image_url('course', $c['logo']),
        'banner'     => image_url('course', $c['back_logo']),
        'hero_image' => image_url('course', (string)($c['hero_image'] ?? '')),
        'hero_style' => hero_style_clean($c['hero_style'] ?? ''),
        'youtube_id' => youtube_id($c['youtube_link']),
        'tags'       => course_tags($c),
        'updated_at' => $c['updated_at'],
    ];
}

function instructor_public(array $i, array $courseIds = []): array
{
    return [
        'id'         => (int)$i['_id'],
        'name'       => $i['name'],
        'expertise'  => $i['expertise'],
        'experience' => $i['experience'],
        'trained'    => $i['student_trained'],
        'education'  => $i['education'],
        'languages'  => implode(', ', array_filter(array_map('trim', explode(',', (string)$i['languages'])))),
        'bio'        => (string)$i['bio'],
        'img'        => image_url('instructors', $i['profile_image']),
        'courseIds'  => $courseIds,
    ];
}
