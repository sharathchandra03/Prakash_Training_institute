<?php
declare(strict_types=1);

/** Everything the public website needs in one request. */
route('GET', '/bootstrap', function () {
    // After a new version is deployed, create any new tables/columns before reading them.
    try { run_migrations(); } catch (Throwable $e) { log_error($e); }
    $courses = array_map('course_public', all('SELECT * FROM tbl_course WHERE status = 1 ORDER BY _id ASC'));
    $links = all('SELECT ci.course_id, ci.instructors_id FROM tbl_course_instructors ci WHERE ci.status = 1');
    $byInstructor = [];
    foreach ($links as $l) $byInstructor[(int)$l['instructors_id']][] = (int)$l['course_id'];
    $instructors = array_map(fn($i) => instructor_public($i, $byInstructor[(int)$i['_id']] ?? []),
        all('SELECT * FROM tbl_instructors WHERE status = 1 AND is_block = 0 ORDER BY _id ASC'));
    return [
        'courses'     => $courses,
        'instructors' => $instructors,
        'settings'    => [
            'students_trained'   => setting('students_trained', '3,000+'),
            'founded_year'       => setting('founded_year', '2000'),
            'google_reviews_url' => setting('google_reviews_url', ''),
            'contact_email'      => setting('contact_email', ''),
            'ga_id'              => setting('ga_id', ''),
        ],
        'content'  => (object)content_overrides(),
        'csrf'     => csrf_token(),
    ];
});

route('GET', '/csrf', fn() => ['csrf' => csrf_token()]);

/** Address the site is being visited on, so nothing is tied to one domain. */
function current_origin(): string
{
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $host = preg_replace('/[^a-z0-9.\-:]/i', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost'));
    return ($https ? 'https://' : 'http://') . $host;
}

route('GET', '/sitemap.xml', function () {
    $base = current_origin();
    $paths = ['', 'courses', 'about-us', 'dr-prakash-vishwakarma', 'gallery', 'blog', 'contactus', 'enquire', 'terms-conditions', 'privacy-policy', 'cookie-policy'];
    $lastmod = [];
    try {
        foreach (all('SELECT slug, updated_at FROM pcs_posts WHERE status = 1 AND published_at <= ? ORDER BY id', [now()]) as $b) {
            $paths[] = $p = 'blog/' . $b['slug'];
            if ($b['updated_at'] && strtotime($b['updated_at'])) $lastmod[$p] = date('Y-m-d', strtotime($b['updated_at']));
        }
    } catch (Throwable) { /* blog tables not created yet */ }
    foreach (all('SELECT name, updated_at FROM tbl_course WHERE status = 1 ORDER BY _id') as $c) {
        $paths[] = $p = 'courses/' . slugify($c['name']);
        if ($c['updated_at'] && strtotime($c['updated_at'])) $lastmod[$p] = date('Y-m-d', strtotime($c['updated_at']));
    }
    header('Content-Type: application/xml; charset=utf-8');
    header('Cache-Control: public, max-age=3600');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
    foreach ($paths as $p) echo '  <url><loc>' . htmlspecialchars($p === '' ? "$base/" : "$base/$p", ENT_XML1) . '</loc>' . (isset($lastmod[$p]) ? "<lastmod>{$lastmod[$p]}</lastmod>" : '') . "</url>\n";
    echo "</urlset>\n";
    return null;
});

route('GET', '/robots.txt', function () {
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: public, max-age=3600');
    echo "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nAllow: /api/bootstrap\nAllow: /api/cms/\n\nSitemap: " . current_origin() . "/sitemap.xml\n";
    return null;
});

route('GET', '/cms/{slug}', function ($p) {
    $page = one('SELECT name, url_name, description, modified_at FROM tbl_cms_pages WHERE url_name = ?', [$p['slug']]);
    if (!$page) fail(404, 'Page not found.');
    return ['title' => $page['name'], 'html' => clean_html((string)$page['description']), 'updated' => $page['modified_at']];
});

route('GET', '/locations/countries', fn() => all('SELECT _id AS id, name FROM tbl_country WHERE status = 1 ORDER BY name'));
route('GET', '/locations/states', fn() => all('SELECT _id AS id, state_name AS name FROM tbl_state WHERE country_id = ? AND status = 1 ORDER BY state_name', [(int)($_GET['country_id'] ?? 0)]));
route('GET', '/locations/cities', fn() => all('SELECT _id AS id, city_name AS name FROM tbl_city WHERE state_id = ? AND status = 1 ORDER BY city_name', [(int)($_GET['state_id'] ?? 0)]));

/**
 * Website forms. Call-back and enrolment requests go to tbl_inquery (Admin > Enquiries),
 * contact messages go to tbl_contact_us (Admin > Messages), the same tables the old site used.
 */
route('POST', '/enquiry', function () {
    $type = str_in('type', 20);
    if (!in_array($type, ['callback', 'enrol', 'contact'], true)) fail(400, 'Invalid request.');
    if (str_in('website', 200) !== '') return ['ok' => true]; // honeypot: silently drop bots

    $name = str_in('name', 80);
    $phone = str_in('phone', 20);
    $email = str_in('email', 120);
    $course = str_in('course', 120);
    $message = text_in('message', 2000);

    $e = [];
    if (mb_strlen($name) < 2) $e['name'] = 'Please enter your name.';
    if ($type !== 'contact' && !validate_phone($phone)) $e['phone'] = 'Please enter a valid mobile number.';
    if ($type === 'contact' && $phone !== '' && !validate_phone($phone)) $e['phone'] = 'Please enter a valid mobile number.';
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $e['email'] = 'Please enter a valid email address.';
    if ($type === 'contact' && $email === '') $e['email'] = 'Please enter your email address.';
    if ($type === 'contact' && mb_strlen($message) < 5) $e['message'] = 'Please write a short message.';
    if ($type === 'enrol' && $course === '') $e['course'] = 'Please choose a course.';
    if ($type === 'enrol' && empty(body()['consent'])) $e['consent'] = 'Please accept the privacy policy to continue.';
    $courseRow = $course !== '' ? one('SELECT _id, name FROM tbl_course WHERE name = ?', [$course]) : null;
    if ($course !== '' && $course !== 'Not sure yet' && !$courseRow) $e['course'] = 'Please choose a course from the list.';
    if ($e) fail(422, 'Please fix the highlighted fields.', $e);

    rate_limit('enquiry:' . client_ip(), 6, 3600);

    if ($type === 'contact') {
        q('INSERT INTO tbl_contact_us (email_id, name, phone, subject, message, status, created_at) VALUES (?,?,?,?,?,0,?)',
            [$email, $name, normalize_mobile($phone), $course !== '' ? $course : 'General enquiry', $message, now()]);
        notify_institute('New contact message from ' . $name, ['Name' => $name, 'Phone' => $phone, 'Email' => $email, 'Course' => $course, 'Message' => $message]);
    } else {
        $extra = [];
        if ($type === 'enrol') {
            foreach (['email' => 'Email', 'city' => 'City', 'batch' => 'Batch', 'language' => 'Language'] as $k => $label) {
                $v = str_in($k, 120);
                if ($v !== '') $extra[] = "$label: $v";
            }
        }
        $comments = trim(($type === 'enrol' ? 'Enrolment request' : 'Call back request') . ($extra ? ' | ' . implode(' | ', $extra) : '') . ($message !== '' ? "\n" . $message : ''));
        q('INSERT INTO tbl_inquery (course_id, name, mobile_no, comments, status, created_at, modified_at) VALUES (?,?,?,?,0,?,?)',
            [$courseRow ? (int)$courseRow['_id'] : null, $name, normalize_mobile($phone), $comments, now(), now()]);
        notify_institute(($type === 'enrol' ? 'Enrolment request' : 'Call back request') . ' from ' . $name,
            ['Name' => $name, 'Mobile' => $phone, 'Course' => $course, 'Details' => $comments]);
    }
    return ['ok' => true, 'message' => 'Thank you! Our team will contact you shortly.'];
});
