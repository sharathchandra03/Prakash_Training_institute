<?php
declare(strict_types=1);

/**
 * One-time codes for student login and registration.
 * 6 random digits, valid 10 minutes, 5 wrong tries at most, 45 seconds between sends.
 * Only an HMAC of the code is stored.
 */
const OTP_TTL = 600;
const OTP_MAX_TRIES = 5;
const OTP_RESEND_GAP = 45;

function otp_hash(string $purpose, string $target, string $code): string
{
    return hash_hmac('sha256', "$purpose|$target|$code", (string)cfg('app_secret'));
}

/** Creates and sends a code. Returns where it was sent (masked) for display. */
function otp_send(string $purpose, string $email, string $mobile, string $name = ''): array
{
    $target = strtolower($email) . '|' . $mobile;
    $last = one('SELECT created_at FROM pcs_otp WHERE purpose = ? AND target = ? ORDER BY id DESC LIMIT 1', [$purpose, $target]);
    if ($last && time() - strtotime($last['created_at']) < OTP_RESEND_GAP) {
        fail(429, 'Please wait a few seconds before asking for a new code.');
    }
    rate_limit('otp-target:' . $target, 6, 3600);
    rate_limit('otp-ip:' . client_ip(), 15, 3600);

    $code = (string)random_int(100000, 999999);
    q('DELETE FROM pcs_otp WHERE purpose = ? AND target = ?', [$purpose, $target]);
    q('INSERT INTO pcs_otp (purpose, target, code_hash, expires_at, tries, created_at) VALUES (?,?,?,?,0,?)',
        [$purpose, $target, otp_hash($purpose, $target, $code), date('Y-m-d H:i:s', time() + OTP_TTL), now()]);

    $greeting = $name !== '' ? "Hello $name," : 'Hello,';
    $sentTo = [];
    if ($email !== '' && send_mail($email, "Your Prakash Cellular Service code: $code",
        "$greeting\n\nYour one-time code is: $code\n\nIt is valid for 10 minutes. If you did not ask for this code, you can ignore this email.\n\nPrakash Cellular Service – Training Center")) {
        $sentTo[] = mask_email($email);
    }
    if ($mobile !== '' && send_sms($mobile, $code)) $sentTo[] = mask_mobile($mobile);
    if (!$sentTo) fail(502, 'We could not send the code right now. Please call us on +91 99454 99971.');
    return $sentTo;
}

function otp_check(string $purpose, string $email, string $mobile, string $code): void
{
    $target = strtolower($email) . '|' . $mobile;
    $row = one('SELECT * FROM pcs_otp WHERE purpose = ? AND target = ? ORDER BY id DESC LIMIT 1', [$purpose, $target]);
    if (!$row || strtotime($row['expires_at']) < time()) fail(422, 'This code has expired. Please ask for a new one.', ['otp' => 'Code expired']);
    if ((int)$row['tries'] >= OTP_MAX_TRIES) fail(429, 'Too many wrong codes. Please ask for a new one.', ['otp' => 'Too many tries']);
    $code = preg_replace('/\D/', '', $code) ?? '';
    if (!hash_equals($row['code_hash'], otp_hash($purpose, $target, $code))) {
        q('UPDATE pcs_otp SET tries = tries + 1 WHERE id = ?', [$row['id']]);
        fail(422, 'That code is not correct.', ['otp' => 'Incorrect code']);
    }
    q('DELETE FROM pcs_otp WHERE id = ?', [$row['id']]);
}
