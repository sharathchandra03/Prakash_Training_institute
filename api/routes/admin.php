<?php
declare(strict_types=1);

/* ---------- Admin login ---------- */
route('POST', '/admin/login', function () {
    $email = strtolower(str_in('email', 160));
    $pass = (string)(body()['password'] ?? '');
    rate_limit('admin-login-ip:' . client_ip(), 8, 900);
    rate_limit('admin-login:' . $email, 8, 900);
    $a = one('SELECT * FROM tbl_login WHERE LOWER(email_id) = ? OR LOWER(username) = ?', [$email, $email]);
    if (!$a) { password_verify($pass, '$2y$10$nw.JvhQ5ii9bn1I4oy9XbeyllBPWG3ZQ1co/dSeA4z6hntaZL4X.O'); fail(401, 'Email or password is incorrect.'); }
    if (is_legacy_hash($a['password'])) fail(403, 'The admin password must be reset first. Open /api/install.php to set a new one.');
    if (!password_verify($pass, $a['password'])) fail(401, 'Email or password is incorrect.');
    if (password_needs_rehash($a['password'], PASSWORD_DEFAULT)) q('UPDATE tbl_login SET password = ? WHERE _id = ?', [password_hash($pass, PASSWORD_DEFAULT), $a['_id']]);
    q('UPDATE tbl_login SET last_login = ? WHERE _id = ?', [now(), $a['_id']]);
    login_admin((int)$a['_id']);
    return ['ok' => true, 'admin' => ['name' => $a['username'], 'email' => $a['email_id']], 'csrf' => csrf_token()];
});

route('POST', '/admin/logout', function () {
    unset($_SESSION['admin_id'], $_SESSION['admin_seen']);
    session_regenerate_id(true);
    unset($_SESSION['csrf']);
    return ['ok' => true, 'csrf' => csrf_token()];
});

route('GET', '/admin/me', function () {
    $a = require_admin();
    try { run_migrations(); } catch (Throwable $e) { log_error($e); }
    return ['admin' => ['name' => $a['username'], 'email' => $a['email_id']], 'csrf' => csrf_token()];
});

route('POST', '/admin/password', function () {
    $a = require_admin();
    rate_limit('admin-password:' . $a['_id'], 6, 900);   // stops guessing the current password from a hijacked session
    $cur = (string)(body()['current'] ?? '');
    $new = (string)(body()['password'] ?? '');
    if (!password_verify($cur, $a['password'])) fail(422, 'Your current password is not correct.', ['current' => 'Incorrect']);
    if (mb_strlen($new) < 10) fail(422, 'Use at least 10 characters.', ['password' => 'At least 10 characters']);
    if ($new === $cur) fail(422, 'Choose a password different from the current one.', ['password' => 'Must be new']);
    q('UPDATE tbl_login SET password = ? WHERE _id = ?', [password_hash($new, PASSWORD_DEFAULT), $a['_id']]);
    session_regenerate_id(true);   // a new session id after a credential change
    return ['ok' => true, 'csrf' => csrf_token()];
});

/* ---------- Dashboard ---------- */
route('GET', '/admin/dashboard', function () {
    require_admin();
    $count = function (string $sql, array $p = []): int {
        try { return (int)(one($sql, $p)['n'] ?? 0); } catch (Throwable) { return 0; }
    };
    return [
        'courses'        => $count('SELECT COUNT(*) n FROM tbl_course WHERE status = 1'),
        'posts'          => $count('SELECT COUNT(*) n FROM pcs_posts WHERE status = 1'),
        'drafts'         => $count('SELECT COUNT(*) n FROM pcs_posts WHERE status = 0'),
        'enquiries_open' => $count('SELECT COUNT(*) n FROM tbl_inquery WHERE status = 0'),
        'messages_open'  => $count('SELECT COUNT(*) n FROM tbl_contact_us WHERE status = 0'),
        'latest_enquiries' => all('SELECT i._id id, i.name, i.mobile_no, i.comments, i.created_at, c.name course FROM tbl_inquery i LEFT JOIN tbl_course c ON c._id = i.course_id WHERE i.status = 0 ORDER BY i._id DESC LIMIT 6'),
    ];
});
/* ---------- Courses ---------- */
function course_admin(array $c): array
{
    return [
        'id' => (int)$c['_id'], 'name' => $c['name'], 'subtitle' => $c['subtitle'], 'short_dec' => $c['short_dec'],
        'category_id' => (int)$c['category_id'], 'description' => clean_html((string)$c['description']),
        'logo' => image_url('course', $c['logo']), 'back_logo' => image_url('course', $c['back_logo']),
        'duration' => (int)$c['duration'], 'duration_type' => (int)$c['duration_type'], 'youtube_link' => (string)$c['youtube_link'],
        'timing' => $c['timing'], 'status' => (int)$c['status'],
        'kind' => (string)($c['kind'] ?? ''), 'course_level' => (string)($c['course_level'] ?? ''), 'cta_label' => (string)($c['cta_label'] ?? ''),
        'duration_label' => (string)($c['duration_label'] ?? ''), 'card_points' => (string)($c['card_points'] ?? ''),
        'hero_image' => image_url('course', (string)($c['hero_image'] ?? '')), 'hero_style' => hero_style_clean($c['hero_style'] ?? ''),
        'slug' => slugify($c['name']), 'updated_at' => $c['updated_at'],
    ];
}

route('GET', '/admin/courses', function () {
    require_admin();
    return ['items' => array_map(function ($c) {
        $x = course_admin($c);
        unset($x['description']);
        $x['bookings'] = (int)(one('SELECT COUNT(*) n FROM tbl_bookings WHERE course_id = ?', [$c['_id']])['n'] ?? 0);
        return $x;
    }, all('SELECT * FROM tbl_course ORDER BY _id ASC')),
    'categories' => all('SELECT _id id, name FROM tbl_category ORDER BY name')];
});

route('GET', '/admin/courses/{id}', function ($p) {
    require_admin();
    $c = one('SELECT * FROM tbl_course WHERE _id = ?', [(int)$p['id']]);
    if (!$c) fail(404, 'Course not found.');
    return ['course' => course_admin($c), 'categories' => all('SELECT _id id, name FROM tbl_category ORDER BY name')];
});

function save_course(?array $existing): array
{
    $d = [
        'name' => str_in('name', 200), 'subtitle' => str_in('subtitle', 250), 'short_dec' => text_in('short_dec', 600),
        'category_id' => int_in('category_id', 1), 'description' => clean_html((string)(body()['description'] ?? '')),
        'duration' => int_in('duration', 0), 'duration_type' => int_in('duration_type', 0), 'youtube_link' => str_in('youtube_link', 250),
        'timing' => str_in('timing', 160),
        'kind' => str_in('kind', 20), 'course_level' => str_in('course_level', 80), 'cta_label' => str_in('cta_label', 60),
        'duration_label' => str_in('duration_label', 160), 'card_points' => text_in('card_points', 600),
    ];
    if (!in_array($d['kind'], ['mobile', 'laptop', 'combo', 'custom', 'master', ''], true)) $d['kind'] = '';
    $e = [];
    if (mb_strlen($d['name']) < 3) $e['name'] = 'Enter the course name.';
    elseif (one('SELECT _id FROM tbl_course WHERE name = ? AND _id <> ?', [$d['name'], $existing['_id'] ?? 0])) $e['name'] = 'Another course already has this name.';
    if ($d['duration'] < 1 && $d['duration_label'] === '') $e['duration_label'] = 'Enter the duration text, for example “30 days”.';
    if (!in_array($d['duration_type'], [0, 1, 2], true)) $e['duration_type'] = 'Choose days, months or years.';
    if ($d['timing'] === '') $e['timing'] = 'Enter the class timing.';
    if ($d['youtube_link'] !== '' && youtube_id($d['youtube_link']) === '') $e['youtube_link'] = 'Paste a YouTube video link.';
    if ($e) fail(422, 'Please fix the highlighted fields.', $e);

    $logo = save_upload('logo', 'course', ['image'], 5);
    $back = save_upload('back_logo', 'course', ['image'], 5);
    $hero = save_upload('hero_image', 'course', ['image'], 5);
    $dropLogo = !empty(body()['remove_logo']); $dropBack = !empty(body()['remove_back_logo']); $dropHero = !empty(body()['remove_hero_image']);
    $style = json_encode(hero_style_clean(body()['hero_style'] ?? ''));
    if ($existing) {
        q('UPDATE tbl_course SET name=?, subtitle=?, short_dec=?, category_id=?, description=?, logo=?, back_logo=?, duration=?, duration_type=?, youtube_link=?, timing=?, kind=?, course_level=?, cta_label=?, duration_label=?, card_points=?, updated_at=? WHERE _id=?',
            [$d['name'], $d['subtitle'], $d['short_dec'], $d['category_id'], $d['description'], $logo ?? ($dropLogo ? '' : $existing['logo']), $back ?? ($dropBack ? '' : $existing['back_logo']),
             $d['duration'], $d['duration_type'], $d['youtube_link'], $d['timing'], $d['kind'], $d['course_level'], $d['cta_label'], $d['duration_label'], $d['card_points'], now(), $existing['_id']]);
        $id = (int)$existing['_id'];
    } else {
        q('INSERT INTO tbl_course (name, subtitle, short_dec, category_id, description, logo, back_logo, duration, duration_type, youtube_link, timing, price, rating, status, created_at, updated_at, kind, course_level, cta_label, duration_label, card_points)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,0,0,1,?,?,?,?,?,?,?)',
            [$d['name'], $d['subtitle'], $d['short_dec'], $d['category_id'], $d['description'], $logo ?? '', $back ?? '', $d['duration'], $d['duration_type'], $d['youtube_link'], $d['timing'], now(), now(), $d['kind'], $d['course_level'], $d['cta_label'], $d['duration_label'], $d['card_points']]);
        $id = (int)db()->lastInsertId();
    }
    q('UPDATE tbl_course SET hero_image=?, hero_style=? WHERE _id=?', [$hero ?? ($dropHero ? '' : (string)($existing['hero_image'] ?? '')), $style, $id]);
    return course_admin(one('SELECT * FROM tbl_course WHERE _id = ?', [$id]));
}

route('POST', '/admin/courses', function () { require_admin(); return ['ok' => true, 'course' => save_course(null)]; });
route('POST', '/admin/courses/{id}', function ($p) {
    require_admin();
    $c = one('SELECT * FROM tbl_course WHERE _id = ?', [(int)$p['id']]);
    if (!$c) fail(404, 'Course not found.');
    return ['ok' => true, 'course' => save_course($c)];
});
route('POST', '/admin/courses/{id}/status', function ($p) {
    require_admin();
    q('UPDATE tbl_course SET status = ?, updated_at = ? WHERE _id = ?', [int_in('status', 0) ? 1 : 0, now(), (int)$p['id']]);
    return ['ok' => true];
});
route('DELETE', '/admin/courses/{id}', function ($p) {
    require_admin();
    $id = (int)$p['id'];
    if (one('SELECT _id FROM tbl_bookings WHERE course_id = ? LIMIT 1', [$id])) fail(409, 'This course has bookings, so it cannot be deleted. Hide it instead.');
    if (one('SELECT _id FROM tbl_inquery WHERE course_id = ? LIMIT 1', [$id])) fail(409, 'This course has enquiries, so it cannot be deleted. Hide it instead.');
    q('DELETE FROM tbl_course WHERE _id = ?', [$id]);
    return ['ok' => true];
});

/* Course materials (PDF notes and videos for confirmed students) */
route('GET', '/admin/courses/{id}/materials', function ($p) {
    require_admin();
    return ['items' => array_map(fn($m) => ['id' => (int)$m['_id'], 'type' => (int)$m['type'] === 1 ? 'video' : 'pdf', 'title' => $m['comments'], 'file' => $m['file'],
        'status' => (int)$m['status'], 'url' => '/api/admin/files/materials/' . rawurlencode($m['file']), 'created_at' => $m['created_at']],
        all('SELECT * FROM tbl_course_materials WHERE course_id = ? ORDER BY _id', [(int)$p['id']]))];
});
route('POST', '/admin/courses/{id}/materials', function ($p) {
    require_admin();
    $title = str_in('title', 200);
    if ($title === '') fail(422, 'Give the file a title.', ['title' => 'Required']);
    if (empty($_FILES['file']['name'])) fail(422, 'Choose a PDF or video.', ['file' => 'Required']);
    $file = save_upload('file', 'materials', ['pdf', 'video'], 200);
    $type = str_ends_with($file, '.pdf') ? 0 : 1;
    q('INSERT INTO tbl_course_materials (course_id, type, file, comments, status, created_at, updated_at) VALUES (?,?,?,?,1,?,?)', [(int)$p['id'], $type, $file, $title, now(), now()]);
    return ['ok' => true];
});
route('POST', '/admin/materials/{id}/status', function ($p) {
    require_admin();
    q('UPDATE tbl_course_materials SET status = ?, updated_at = ? WHERE _id = ?', [int_in('status', 0) ? 1 : 0, now(), (int)$p['id']]);
    return ['ok' => true];
});
route('DELETE', '/admin/materials/{id}', function ($p) {
    require_admin();
    $m = one('SELECT * FROM tbl_course_materials WHERE _id = ?', [(int)$p['id']]);
    if ($m) { delete_upload('materials', $m['file']); q('DELETE FROM tbl_course_materials WHERE _id = ?', [$m['_id']]); }
    return ['ok' => true];
});

/* Trainers linked to a course */
route('GET', '/admin/courses/{id}/trainers', function ($p) {
    require_admin();
    return ['items' => all('SELECT ci._id id, ci.status, ci.comments, i._id instructor_id, i.name, i.expertise FROM tbl_course_instructors ci JOIN tbl_instructors i ON i._id = ci.instructors_id WHERE ci.course_id = ? ORDER BY ci._id', [(int)$p['id']])];
});
route('POST', '/admin/courses/{id}/trainers', function ($p) {
    require_admin();
    $iid = int_in('instructor_id', 0);
    if (!one('SELECT _id FROM tbl_instructors WHERE _id = ?', [$iid])) fail(422, 'Choose a trainer.', ['instructor_id' => 'Required']);
    if (one('SELECT _id FROM tbl_course_instructors WHERE course_id = ? AND instructors_id = ?', [(int)$p['id'], $iid])) {
        q('UPDATE tbl_course_instructors SET status = 1, updated_at = ? WHERE course_id = ? AND instructors_id = ?', [now(), (int)$p['id'], $iid]);
    } else {
        q('INSERT INTO tbl_course_instructors (course_id, instructors_id, comments, status, created_at, updated_at) VALUES (?,?,?,1,?,?)', [(int)$p['id'], $iid, str_in('comments', 200), now(), now()]);
    }
    return ['ok' => true];
});
route('DELETE', '/admin/course-trainers/{id}', function ($p) {
    require_admin();
    q('DELETE FROM tbl_course_instructors WHERE _id = ?', [(int)$p['id']]);
    return ['ok' => true];
});

/* ---------- Trainers ---------- */
route('GET', '/admin/trainers', function () {
    require_admin();
    return ['items' => array_map(fn($i) => instructor_public($i) + ['status' => (int)$i['status'], 'email' => $i['email_id'], 'mobile' => $i['mobile_no']],
        all('SELECT * FROM tbl_instructors ORDER BY _id'))];
});
function save_trainer(?array $existing): void
{
    $d = ['name' => str_in('name', 120), 'expertise' => str_in('expertise', 120), 'experience' => str_in('experience', 60), 'student_trained' => str_in('trained', 60),
          'education' => str_in('education', 160), 'languages' => str_in('languages', 200), 'bio' => text_in('bio', 1500),
          'email_id' => str_in('email', 160), 'mobile_no' => normalize_mobile(str_in('mobile', 20))];
    $e = [];
    if ($d['mobile_no'] !== '' && strlen($d['mobile_no']) !== 10) $e['mobile'] = 'Enter a 10-digit mobile number, or leave it empty.';
    if (mb_strlen($d['name']) < 2) $e['name'] = 'Enter the trainer\'s name.';
    if ($d['expertise'] === '') $e['expertise'] = 'Enter what they teach.';
    if ($d['email_id'] !== '' && !filter_var($d['email_id'], FILTER_VALIDATE_EMAIL)) $e['email'] = 'Enter a valid email.';
    if ($e) fail(422, 'Please fix the highlighted fields.', $e);
    $photo = save_upload('photo', 'instructors', ['image'], 5);
    if ($existing) {
        if ($photo) delete_upload('instructors', $existing['profile_image']);
        q('UPDATE tbl_instructors SET name=?, expertise=?, experience=?, student_trained=?, education=?, languages=?, bio=?, email_id=?, mobile_no=?, profile_image=?, modified_at=? WHERE _id=?',
            [$d['name'], $d['expertise'], $d['experience'], $d['student_trained'], $d['education'], $d['languages'], $d['bio'], $d['email_id'], $d['mobile_no'], $photo ?? $existing['profile_image'], now(), $existing['_id']]);
    } else {
        q('INSERT INTO tbl_instructors (name, email_id, mobile_no, profile_image, expertise, education, experience, student_trained, languages, bio, address, country_id, state_id, city_id, pincode, is_block, status, created_at, modified_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,\'\',1,NULL,NULL,0,0,1,?,?)',
            [$d['name'], $d['email_id'], $d['mobile_no'], $photo ?? '', $d['expertise'], $d['education'], $d['experience'], $d['student_trained'], $d['languages'], $d['bio'], now(), now()]);
    }
}
route('POST', '/admin/trainers', function () { require_admin(); save_trainer(null); return ['ok' => true]; });
route('POST', '/admin/trainers/{id}', function ($p) {
    require_admin();
    $i = one('SELECT * FROM tbl_instructors WHERE _id = ?', [(int)$p['id']]);
    if (!$i) fail(404, 'Trainer not found.');
    save_trainer($i);
    return ['ok' => true];
});
route('POST', '/admin/trainers/{id}/status', function ($p) {
    require_admin();
    q('UPDATE tbl_instructors SET status = ?, modified_at = ? WHERE _id = ?', [int_in('status', 0) ? 1 : 0, now(), (int)$p['id']]);
    return ['ok' => true];
});
route('DELETE', '/admin/trainers/{id}', function ($p) {
    require_admin();
    $i = one('SELECT * FROM tbl_instructors WHERE _id = ?', [(int)$p['id']]);
    if ($i) {
        q('DELETE FROM tbl_course_instructors WHERE instructors_id = ?', [$i['_id']]);
        q('DELETE FROM tbl_instructors WHERE _id = ?', [$i['_id']]);
        // keep the photo file if another trainer uses the same one
        if ($i['profile_image'] && !one('SELECT _id FROM tbl_instructors WHERE profile_image = ?', [$i['profile_image']])) delete_upload('instructors', $i['profile_image']);
    }
    return ['ok' => true];
});

/* ---------- Enquiries (call-back / enrollment requests) and contact messages ---------- */
function list_simple(string $table, array $searchCols, string $select): array
{
    [$page, $per, $off] = page_params();
    $args = []; $w = ['1=1'];
    if (isset($_GET['status']) && $_GET['status'] !== '') { $w[] = 't.status = ?'; $args[] = (int)$_GET['status']; }
    if (!empty($_GET['q'])) {
        $s = '%' . trim((string)$_GET['q']) . '%';
        $w[] = '(' . implode(' OR ', array_map(fn($c) => "t.$c LIKE ?", $searchCols)) . ')';
        foreach ($searchCols as $_) $args[] = $s;
    }
    $where = 'WHERE ' . implode(' AND ', $w);
    $join = $table === 'tbl_inquery' ? 'LEFT JOIN tbl_course c ON c._id = t.course_id' : '';
    $total = (int)one("SELECT COUNT(*) n FROM $table t $where", $args)['n'];
    $items = all("SELECT $select FROM $table t $join $where ORDER BY t._id DESC LIMIT $per OFFSET $off", $args);
    return ['items' => $items, 'total' => $total, 'page' => $page, 'per' => $per];
}
function ids_in(): array
{
    $ids = body()['ids'] ?? [];
    return array_values(array_filter(array_map('intval', is_array($ids) ? $ids : []), fn($x) => $x > 0));
}

route('GET', '/admin/enquiries', function () {
    require_admin();
    return list_simple('tbl_inquery', ['name', 'mobile_no', 'comments'], 't._id id, t.name, t.mobile_no mobile, t.comments, t.status, t.created_at, c.name course');
});
route('POST', '/admin/enquiries/status', function () {
    require_admin();
    $ids = ids_in();
    if ($ids) q('UPDATE tbl_inquery SET status = ?, modified_at = ? WHERE _id IN (' . implode(',', $ids) . ')', [int_in('status', 1) ? 1 : 0, now()]);
    return ['ok' => true, 'updated' => count($ids)];
});
route('POST', '/admin/enquiries/delete', function () {
    require_admin();
    $ids = ids_in();
    if ($ids) q('DELETE FROM tbl_inquery WHERE _id IN (' . implode(',', $ids) . ')');
    return ['ok' => true, 'deleted' => count($ids)];
});

route('GET', '/admin/messages', function () {
    require_admin();
    return list_simple('tbl_contact_us', ['name', 'email_id', 'phone', 'subject', 'message'], 't._id id, t.name, t.email_id email, t.phone, t.subject, t.message, t.status, t.created_at');
});
route('POST', '/admin/messages/status', function () {
    require_admin();
    $ids = ids_in();
    if ($ids) q('UPDATE tbl_contact_us SET status = ? WHERE _id IN (' . implode(',', $ids) . ')', [int_in('status', 1) ? 1 : 0]);
    return ['ok' => true, 'updated' => count($ids)];
});
route('POST', '/admin/messages/delete', function () {
    require_admin();
    $ids = ids_in();
    if ($ids) q('DELETE FROM tbl_contact_us WHERE _id IN (' . implode(',', $ids) . ')');
    return ['ok' => true, 'deleted' => count($ids)];
});

/* ---------- Policy pages ---------- */
route('GET', '/admin/pages', function () {
    require_admin();
    return ['items' => array_map(fn($p) => ['id' => (int)$p['_id'], 'name' => $p['name'], 'slug' => $p['url_name'], 'html' => clean_html((string)$p['description']), 'updated' => $p['modified_at']],
        all('SELECT * FROM tbl_cms_pages ORDER BY _id'))];
});
route('POST', '/admin/pages/{id}', function ($p) {
    require_admin();
    $html = clean_html((string)(body()['html'] ?? ''));
    if (mb_strlen(html_to_text($html)) < 20) fail(422, 'The page text is too short.', ['html' => 'Too short']);
    q('UPDATE tbl_cms_pages SET description = ?, modified_at = ? WHERE _id = ?', [$html, now(), (int)$p['id']]);
    return ['ok' => true];
});

/* ---------- Settings ---------- */
route('GET', '/admin/settings', function () {
    require_admin();
    return ['settings' => array_column(all('SELECT k, v FROM pcs_settings'), 'v', 'k')];
});
route('POST', '/admin/settings', function () {
    require_admin();
    $allowed = ['students_trained' => 20, 'founded_year' => 4, 'google_reviews_url' => 400, 'contact_email' => 160, 'ga_id' => 20, 'notify_email' => 160];
    foreach ($allowed as $k => $max) {
        if (!array_key_exists($k, body())) continue;
        $v = str_in($k, $max);
        if ($k === 'google_reviews_url' && $v !== '' && !preg_match('#^https://#', $v)) fail(422, 'The Google link must start with https://', [$k => 'Invalid link']);
        if ($k === 'founded_year' && !preg_match('/^(19|20)\d{2}$/', $v)) fail(422, 'Enter a year like 2000.', [$k => 'Invalid year']);
        if (in_array($k, ['contact_email', 'notify_email'], true) && $v !== '' && !filter_var($v, FILTER_VALIDATE_EMAIL)) fail(422, 'Enter a valid email address.', [$k => 'Invalid email']);
        if ($k === 'ga_id' && $v !== '' && !preg_match('/^G-[A-Z0-9]{4,16}$/', $v)) fail(422, 'A Google Analytics ID looks like G-XXXXXXXXXX.', [$k => 'Invalid ID']);
        q('REPLACE INTO pcs_settings (k, v, updated_at) VALUES (?,?,?)', [$k, $v, now()]);
    }
    return ['ok' => true];
});

/* ---------- Private files for the admin (certificates, materials, student photos) ---------- */
route('GET', '/admin/files/{folder}/{name}', function ($p) {
    require_admin();
    if (!in_array($p['folder'], ['certificate', 'materials', 'students'], true)) fail(404, 'Not found.');
    stream_upload($p['folder'], rawurldecode($p['name']), isset($_GET['download']));
});

route('GET', '/admin/locations', function () {
    require_admin();
    return ['countries' => all('SELECT _id id, name FROM tbl_country ORDER BY name')];
});
