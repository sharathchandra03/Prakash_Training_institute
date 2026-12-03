<?php
declare(strict_types=1);

function razorpay_enabled(): bool
{
    return cfg('payments.mode') === 'razorpay' && cfg('payments.key_id') && cfg('payments.key_secret');
}

/** Creates a Razorpay order. The amount always comes from the database, never from the browser. */
function razorpay_create_order(int $amountPaise, string $receipt, array $notes): array
{
    $ch = curl_init('https://api.razorpay.com/v1/orders');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_USERPWD        => cfg('payments.key_id') . ':' . cfg('payments.key_secret'),
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS     => json_encode(['amount' => $amountPaise, 'currency' => 'INR', 'receipt' => $receipt, 'notes' => $notes]),
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $data = is_string($res) ? json_decode($res, true) : null;
    if ($code !== 200 || empty($data['id'])) {
        log_error(new RuntimeException('Razorpay order failed: HTTP ' . $code . ' ' . substr((string)$res, 0, 300)));
        fail(502, 'The payment service is not responding. Please try again in a minute.');
    }
    return $data;
}

function razorpay_signature_ok(string $orderId, string $paymentId, string $signature): bool
{
    $expected = hash_hmac('sha256', $orderId . '|' . $paymentId, (string)cfg('payments.key_secret'));
    return $signature !== '' && hash_equals($expected, $signature);
}

function razorpay_webhook_ok(string $body, string $signature): bool
{
    $secret = (string)cfg('payments.webhook_secret', '');
    return $secret !== '' && $signature !== '' && hash_equals(hash_hmac('sha256', $body, $secret), $signature);
}

/** Marks a payment as paid and creates the booking exactly once. Returns the booking row. */
function complete_payment(array $pay, string $paymentId): array
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $p = one('SELECT * FROM pcs_payments WHERE id = ? FOR UPDATE', [$pay['id']]);
        if ($p['status'] === 'paid' && $p['booking_id']) {
            $pdo->commit();
            return one('SELECT * FROM tbl_bookings WHERE _id = ?', [$p['booking_id']]);
        }
        $bookingId = create_booking((int)$p['student_id'], (int)$p['course_id'], (float)$p['amount'] / 100, $paymentId);
        q("UPDATE pcs_payments SET status = 'paid', payment_id = ?, booking_id = ?, updated_at = ? WHERE id = ?", [$paymentId, $bookingId, now(), $p['id']]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    $b = one('SELECT * FROM tbl_bookings WHERE _id = ?', [$bookingId]);
    after_booking($b);
    return $b;
}

function create_booking(int $studentId, int $courseId, float $token, string $transactionId): int
{
    q('INSERT INTO tbl_bookings (booking_id, student_id, course_id, token_amount, transaction_id, status, created_at, modified_at)
       VALUES (?,?,?,?,?,0,?,?)', [strtoupper(bin2hex(random_bytes(6))), $studentId, $courseId, $token, $transactionId, now(), now()]);
    return (int)db()->lastInsertId();
}

function after_booking(array $b): void
{
    $s = one('SELECT name, email_id, mobile_no FROM tbl_students WHERE _id = ?', [$b['student_id']]);
    $c = one('SELECT name, timing FROM tbl_course WHERE _id = ?', [$b['course_id']]);
    notify_institute('New course booking ' . $b['booking_id'], [
        'Booking' => $b['booking_id'], 'Course' => $c['name'] ?? '', 'Student' => $s['name'] ?? '', 'Mobile' => $s['mobile_no'] ?? '',
        'Email' => $s['email_id'] ?? '', 'Token fee' => '₹' . $b['token_amount'], 'Payment' => $b['transaction_id'],
    ]);
    if (!empty($s['email_id'])) {
        $paid = str_starts_with($b['transaction_id'], 'OFFLINE') ? 'You can pay the token fee at the centre.' : "Token fee paid: ₹{$b['token_amount']} (payment {$b['transaction_id']}).";
        send_mail($s['email_id'], 'Your booking ' . $b['booking_id'] . ' – Prakash Cellular Service',
            "Hello {$s['name']},\n\nThank you for registering for the {$c['name']}.\nBooking ID: {$b['booking_id']}\n$paid\n\n"
            . "Our team will call you to confirm your batch start date. You can follow your booking under My Courses on our website.\n\n"
            . "Prakash Cellular Service – Training Center\n+91 99454 99971");
    }
}
