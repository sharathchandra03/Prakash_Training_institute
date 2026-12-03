<?php
declare(strict_types=1);

const BOOKING_STATUS = [0 => 'Waiting for confirmation', 1 => 'Confirmed', 2 => 'Completed', 3 => 'Cancelled'];

function student_summary(int $id): ?array
{
    $s = one('SELECT _id, name, email_id, mobile_no, profile_image, status, is_block FROM tbl_students WHERE _id = ?', [$id]);
    if (!$s || (int)$s['status'] !== 1 || (int)$s['is_block'] === 1) return null;
    return ['id' => (int)$s['_id'], 'name' => $s['name'], 'email' => $s['email_id'], 'mobile' => $s['mobile_no'], 'photo' => $s['profile_image'] ? '/api/me/photo' : ''];
}

function student_profile(array $s): array
{
    return [
        'id' => (int)$s['_id'], 'name' => $s['name'], 'email' => $s['email_id'], 'mobile' => $s['mobile_no'],
        'education' => $s['education'], 'address' => $s['address'], 'country_id' => (int)$s['country_id'],
        'state_id' => (int)$s['state_id'], 'city_id' => (int)$s['city_id'], 'pincode' => $s['pincode'] ? (string)$s['pincode'] : '',
        'photo' => $s['profile_image'] ? '/api/me/photo?v=' . rawurlencode($s['profile_image']) : '',
        'created_at' => $s['created_at'],
    ];
}

/** Shared validation for registration and profile updates. */
function profile_fields(bool $withContact): array
{
    $d = [
        'name' => str_in('name', 80), 'education' => str_in('education', 120), 'address' => text_in('address', 500),
        'country_id' => int_in('country_id'), 'state_id' => int_in('state_id'), 'city_id' => int_in('city_id'),
        'pincode' => preg_replace('/\D/', '', str_in('pincode', 10)) ?? '',
    ];
    $e = [];
    if (mb_strlen($d['name']) < 2) $e['name'] = 'Please enter your full name.';
    if (mb_strlen($d['address']) < 5) $e['address'] = 'Please enter your address.';
    if (!$d['country_id'] || !one('SELECT _id FROM tbl_country WHERE _id = ?', [$d['country_id']])) $e['country_id'] = 'Please choose a country.';
    if (!$d['state_id'] || !one('SELECT _id FROM tbl_state WHERE _id = ? AND country_id = ?', [$d['state_id'], (int)$d['country_id']])) $e['state_id'] = 'Please choose a state.';
    if (!$d['city_id'] || !one('SELECT _id FROM tbl_city WHERE _id = ? AND state_id = ?', [$d['city_id'], (int)$d['state_id']])) $e['city_id'] = 'Please choose a city.';
    if (!preg_match('/^\d{6}$/', $d['pincode'])) $e['pincode'] = 'Please enter a 6-digit PIN code.';
    if ($withContact) {
        $d['email'] = strtolower(str_in('email', 120));
        $d['mobile'] = normalize_mobile(str_in('mobile', 20));
        if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $e['email'] = 'Please enter a valid email address.';
        elseif (one('SELECT _id FROM tbl_students WHERE LOWER(email_id) = ?', [$d['email']])) $e['email'] = 'This email is already registered. Please log in.';
        if (!preg_match('/^[6-9]\d{9}$/', $d['mobile'])) $e['mobile'] = 'Please enter a valid 10-digit mobile number.';
        elseif (one('SELECT _id FROM tbl_students WHERE mobile_no = ?', [$d['mobile']])) $e['mobile'] = 'This mobile number is already registered. Please log in.';
    }
    if ($e) fail(422, 'Please fix the highlighted fields.', $e);
    return $d;
}

/* ---------- Registration ---------- */
route('POST', '/auth/register/start', function () {
    if (student_id()) fail(409, 'You are already logged in.');
    $d = profile_fields(true);
    if (empty(body()['consent'])) fail(422, 'Please accept the terms to continue.', ['consent' => 'Required']);
    $sent = otp_send('register', $d['email'], $d['mobile'], $d['name']);
    $_SESSION['pending_register'] = $d + ['at' => time()];
    return ['ok' => true, 'sent_to' => $sent];
});

route('POST', '/auth/register/verify', function () {
    $d = $_SESSION['pending_register'] ?? null;
    if (!$d || time() - $d['at'] > OTP_TTL) fail(410, 'Your registration has timed out. Please fill the form again.');
    otp_check('register', $d['email'], $d['mobile'], str_in('otp', 10));
    // Re-check uniqueness in case someone registered in the meantime
    if (one('SELECT _id FROM tbl_students WHERE mobile_no = ? OR LOWER(email_id) = ?', [$d['mobile'], $d['email']])) fail(409, 'This mobile number or email is already registered. Please log in.');
    q('INSERT INTO tbl_students (name, email_id, mobile_no, otp, profile_image, education, address, country_id, state_id, city_id, pincode, is_block, status, created_at, modified_at)
       VALUES (?,?,?,NULL,\'\',?,?,?,?,?,?,0,1,?,?)',
        [ucfirst($d['name']), $d['email'], $d['mobile'], $d['education'], $d['address'], $d['country_id'], $d['state_id'], $d['city_id'], (int)$d['pincode'], now(), now()]);
    $id = (int)db()->lastInsertId();
    unset($_SESSION['pending_register']);
    login_student($id);
    send_mail($d['email'], 'Welcome to Prakash Cellular Service',
        "Hello {$d['name']},\n\nThank you for registering with Prakash Cellular Service – Training Center.\nYou can now book a course and follow your bookings under My Courses on our website.\n\nPrakash Cellular Service\n+91 99454 99971");
    return ['ok' => true, 'student' => student_summary($id), 'csrf' => csrf_token()];
});

/* ---------- Login with a one-time code ---------- */
route('POST', '/auth/login/start', function () {
    $id = str_in('identifier', 120);
    rate_limit('login-start:' . client_ip(), 10, 900);
    $s = str_contains($id, '@')
        ? one('SELECT * FROM tbl_students WHERE LOWER(email_id) = ?', [strtolower($id)])
        : one('SELECT * FROM tbl_students WHERE mobile_no = ?', [normalize_mobile($id)]);
    if (!$s) fail(404, 'This mobile number or email is not registered. Please register first.', ['identifier' => 'Not registered']);
    if ((int)$s['is_block'] === 1 || (int)$s['status'] !== 1) fail(403, 'This account is not active. Please call us on +91 99454 99971.');
    $sent = otp_send('login', (string)$s['email_id'], (string)$s['mobile_no'], (string)$s['name']);
    $_SESSION['pending_login'] = ['id' => (int)$s['_id'], 'email' => (string)$s['email_id'], 'mobile' => (string)$s['mobile_no'], 'at' => time()];
    return ['ok' => true, 'sent_to' => $sent];
});

route('POST', '/auth/login/verify', function () {
    $p = $_SESSION['pending_login'] ?? null;
    if (!$p || time() - $p['at'] > OTP_TTL) fail(410, 'Your login has timed out. Please ask for a new code.');
    otp_check('login', $p['email'], $p['mobile'], str_in('otp', 10));
    unset($_SESSION['pending_login']);
    login_student($p['id']);
    return ['ok' => true, 'student' => student_summary($p['id']), 'csrf' => csrf_token()];
});

route('POST', '/auth/resend', function () {
    $purpose = str_in('purpose', 20);
    if ($purpose === 'login' && ($p = $_SESSION['pending_login'] ?? null)) {
        $s = one('SELECT name FROM tbl_students WHERE _id = ?', [$p['id']]);
        $_SESSION['pending_login']['at'] = time();
        return ['ok' => true, 'sent_to' => otp_send('login', $p['email'], $p['mobile'], (string)($s['name'] ?? ''))];
    }
    if ($purpose === 'register' && ($d = $_SESSION['pending_register'] ?? null)) {
        $_SESSION['pending_register']['at'] = time();
        return ['ok' => true, 'sent_to' => otp_send('register', $d['email'], $d['mobile'], $d['name'])];
    }
    fail(410, 'Please start again.');
});

route('POST', '/auth/logout', function () {
    unset($_SESSION['student_id'], $_SESSION['pending_login'], $_SESSION['pending_register']);
    session_regenerate_id(true);
    unset($_SESSION['csrf']);
    return ['ok' => true, 'csrf' => csrf_token()];
});

/* ---------- Profile ---------- */
route('GET', '/me', fn() => ['student' => student_profile(require_student())]);

route('POST', '/me', function () {
    $s = require_student();
    $d = profile_fields(false);
    $photo = save_upload('photo', 'students', ['image'], 3);
    if ($photo) delete_upload('students', $s['profile_image']);
    q('UPDATE tbl_students SET name=?, education=?, address=?, country_id=?, state_id=?, city_id=?, pincode=?, profile_image=?, modified_at=? WHERE _id=?',
        [ucfirst($d['name']), $d['education'], $d['address'], $d['country_id'], $d['state_id'], $d['city_id'], (int)$d['pincode'], $photo ?? $s['profile_image'], now(), $s['_id']]);
    return ['ok' => true, 'student' => student_profile(one('SELECT * FROM tbl_students WHERE _id = ?', [$s['_id']]))];
});

route('GET', '/me/photo', function () {
    $s = require_student();
    if (!$s['profile_image']) fail(404, 'No photo.');
    stream_upload('students', $s['profile_image']);
});

/* ---------- My courses ---------- */
function booking_public(array $b, bool $detail = false): array
{
    $c = one('SELECT * FROM tbl_course WHERE _id = ?', [$b['course_id']]);
    $out = [
        'id' => (int)$b['_id'], 'booking_id' => $b['booking_id'], 'status' => (int)$b['status'],
        'status_label' => BOOKING_STATUS[(int)$b['status']] ?? 'Unknown',
        'course' => $c ? ['id' => (int)$c['_id'], 'name' => $c['name'], 'slug' => slugify($c['name']), 'image' => image_url('course', $c['logo']),
                         'duration' => duration_text((int)$c['duration'], (int)$c['duration_type']), 'timing' => $c['timing']] : null,
        'start_date' => $b['start_date'], 'end_date' => $b['end_date'],
        'token_amount' => (float)$b['token_amount'], 'total_price' => $b['total_price'] !== null ? (float)$b['total_price'] : null,
        'payment' => str_starts_with((string)$b['transaction_id'], 'OFFLINE') ? 'Pay at centre' : (string)$b['transaction_id'],
        'has_certificate' => !empty($b['certificate']),
        'note' => (string)($b['note'] ?? ''),
        'created_at' => $b['created_at'],
    ];
    if ($detail && $c) {
        $canSee = in_array((int)$b['status'], [1, 2], true);
        $out['materials'] = $canSee ? array_map(fn($m) => [
            'id' => (int)$m['_id'], 'type' => (int)$m['type'] === 1 ? 'video' : 'pdf', 'title' => $m['comments'] ?: ((int)$m['type'] === 1 ? 'Video' : 'PDF notes'),
            'url' => '/api/me/materials/' . (int)$m['_id'],
        ], all('SELECT * FROM tbl_course_materials WHERE course_id = ? AND status = 1 ORDER BY _id', [$c['_id']])) : [];
        $out['materials_locked'] = !$canSee;
    }
    return $out;
}

route('GET', '/me/bookings', function () {
    $s = require_student();
    return ['bookings' => array_map('booking_public', all('SELECT * FROM tbl_bookings WHERE student_id = ? ORDER BY _id DESC', [$s['_id']]))];
});

route('GET', '/me/bookings/{id}', function ($p) {
    $s = require_student();
    $b = one('SELECT * FROM tbl_bookings WHERE _id = ? AND student_id = ?', [(int)$p['id'], $s['_id']]);
    if (!$b) fail(404, 'Booking not found.');
    return ['booking' => booking_public($b, true)];
});

route('POST', '/me/bookings/{id}/cancel', function ($p) {
    $s = require_student();
    $b = one('SELECT * FROM tbl_bookings WHERE _id = ? AND student_id = ?', [(int)$p['id'], $s['_id']]);
    if (!$b) fail(404, 'Booking not found.');
    if ((int)$b['status'] !== 0) fail(409, 'Only bookings that are still waiting for confirmation can be cancelled online. Please call us.');
    q('UPDATE tbl_bookings SET status = 3, modified_at = ? WHERE _id = ?', [now(), $b['_id']]);
    notify_institute('Booking cancelled by student ' . $b['booking_id'], ['Booking' => $b['booking_id'], 'Student' => $s['name'], 'Mobile' => $s['mobile_no']]);
    return ['ok' => true, 'booking' => booking_public(one('SELECT * FROM tbl_bookings WHERE _id = ?', [$b['_id']]), true)];
});

route('GET', '/me/bookings/{id}/certificate', function ($p) {
    $s = require_student();
    $b = one('SELECT * FROM tbl_bookings WHERE _id = ? AND student_id = ?', [(int)$p['id'], $s['_id']]);
    if (!$b || empty($b['certificate'])) fail(404, 'Certificate not available yet.');
    stream_upload('certificate', $b['certificate'], isset($_GET['download']));
});

route('GET', '/me/materials/{id}', function ($p) {
    $s = require_student();
    $m = one('SELECT * FROM tbl_course_materials WHERE _id = ? AND status = 1', [(int)$p['id']]);
    if (!$m) fail(404, 'File not found.');
    $ok = one('SELECT _id FROM tbl_bookings WHERE student_id = ? AND course_id = ? AND status IN (1,2) LIMIT 1', [$s['_id'], $m['course_id']]);
    if (!$ok) fail(403, 'Materials open once your booking is confirmed.');
    stream_upload('materials', $m['file'], isset($_GET['download']));
});

/* ---------- Booking and token-fee payment ---------- */
route('POST', '/payments/order', function () {
    $s = require_student();
    $c = one('SELECT * FROM tbl_course WHERE _id = ? AND status = 1', [int_in('course_id', 0)]);
    if (!$c) fail(404, 'Course not found.');
    $open = one('SELECT booking_id FROM tbl_bookings WHERE student_id = ? AND course_id = ? AND status IN (0,1) LIMIT 1', [$s['_id'], $c['_id']]);
    if ($open) fail(409, 'You already have a booking for this course (' . $open['booking_id'] . '). See My Courses.');
    rate_limit('order:' . $s['_id'], 10, 3600);

    if (!razorpay_enabled()) {
        $bid = create_booking((int)$s['_id'], (int)$c['_id'], (float)$c['price'], 'OFFLINE-' . strtoupper(bin2hex(random_bytes(4))));
        $b = one('SELECT * FROM tbl_bookings WHERE _id = ?', [$bid]);
        after_booking($b);
        return ['ok' => true, 'mode' => 'offline', 'booking' => booking_public($b)];
    }

    $amount = (int)round((float)$c['price'] * 100);
    if ($amount < 100) fail(409, 'This course does not have a token fee set. Please call us.');
    $receipt = 'PCS-' . $s['_id'] . '-' . $c['_id'] . '-' . time();
    $order = razorpay_create_order($amount, $receipt, ['student_id' => (string)$s['_id'], 'course' => $c['name']]);
    q('INSERT INTO pcs_payments (order_id, student_id, course_id, amount, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?)',
        [$order['id'], $s['_id'], $c['_id'], $amount, 'created', now(), now()]);
    return [
        'ok' => true, 'mode' => 'razorpay',
        'checkout' => [
            'key' => cfg('payments.key_id'), 'order_id' => $order['id'], 'amount' => $amount, 'currency' => 'INR',
            'name' => 'Prakash Cellular Service', 'description' => 'Token fee: ' . $c['name'],
            'prefill' => ['name' => $s['name'], 'email' => $s['email_id'], 'contact' => $s['mobile_no']],
        ],
    ];
});

route('POST', '/payments/verify', function () {
    $s = require_student();
    $orderId = str_in('razorpay_order_id', 64);
    $paymentId = str_in('razorpay_payment_id', 64);
    $sig = str_in('razorpay_signature', 128);
    $pay = one('SELECT * FROM pcs_payments WHERE order_id = ? AND student_id = ?', [$orderId, $s['_id']]);
    if (!$pay) fail(404, 'Payment not found.');
    if (!razorpay_signature_ok($orderId, $paymentId, $sig)) {
        q("UPDATE pcs_payments SET status = 'failed', updated_at = ? WHERE id = ? AND status <> 'paid'", [now(), $pay['id']]);
        fail(400, 'We could not verify this payment. If money was deducted, please call us with your payment ID ' . $paymentId . '.');
    }
    $b = complete_payment($pay, $paymentId);
    return ['ok' => true, 'booking' => booking_public($b)];
});

/** Razorpay webhook (optional): confirms bookings even if the student closed the page right after paying. */
route('POST', '/payments/webhook', function () {
    $raw = file_get_contents('php://input') ?: '';
    if (!razorpay_webhook_ok($raw, (string)($_SERVER['HTTP_X_RAZORPAY_SIGNATURE'] ?? ''))) fail(400, 'Bad signature.');
    $ev = json_decode($raw, true);
    if (($ev['event'] ?? '') === 'payment.captured' || ($ev['event'] ?? '') === 'order.paid') {
        $pm = $ev['payload']['payment']['entity'] ?? [];
        $pay = !empty($pm['order_id']) ? one('SELECT * FROM pcs_payments WHERE order_id = ?', [$pm['order_id']]) : null;
        if ($pay && (int)($pm['amount'] ?? 0) === (int)$pay['amount']) complete_payment($pay, (string)$pm['id']);
    }
    return ['ok' => true];
});
