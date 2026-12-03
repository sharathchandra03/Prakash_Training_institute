<?php
declare(strict_types=1);

/**
 * Sends a plain-text email.
 * mail.mode:
 *   'smtp' – through a mailbox (Hostinger: smtp.hostinger.com, port 465, SSL). Most reliable.
 *   'mail' – the host's PHP mail() function.
 *   'log'  – testing only: writes the email to storage/mail.log.
 */
function send_mail(string $to, string $subject, string $text): bool
{
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) return false;
    $subject = trim(preg_replace('/[\r\n]+/', ' ', $subject) ?? '');
    $mode = (string)cfg('mail.mode', 'mail');
    if ($mode === 'log') {
        $entry = '[' . now() . "] TO: $to\nSUBJECT: $subject\n$text\n" . str_repeat('-', 60) . "\n";
        return @file_put_contents(storage_dir() . '/mail.log', $entry, FILE_APPEND | LOCK_EX) !== false;
    }
    $from = (string)cfg('mail.from', 'no-reply@localhost');
    $fromName = (string)cfg('mail.from_name', 'Prakash Cellular Service');
    $replyTo = (string)cfg('mail.notify_to', $from);
    $encSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $headers = [
        'From: =?UTF-8?B?' . base64_encode($fromName) . "?= <$from>",
        "Reply-To: $replyTo",
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ];
    $body = chunk_split(base64_encode($text));
    if ($mode === 'smtp') return smtp_send($from, $to, $encSubject, $headers, $body);
    return @mail($to, $encSubject, $body, implode("\r\n", $headers), '-f' . $from);
}

/** Minimal SMTP client (AUTH LOGIN over SSL/STARTTLS). No external libraries needed. */
function smtp_send(string $from, string $to, string $subject, array $headers, string $body): bool
{
    $host = (string)cfg('mail.smtp_host', 'smtp.hostinger.com');
    $port = (int)cfg('mail.smtp_port', 465);
    $secure = (string)cfg('mail.smtp_secure', 'ssl'); // ssl | tls | none
    $user = (string)cfg('mail.smtp_user', $from);
    $pass = (string)cfg('mail.smtp_pass', '');
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'SNI_enabled' => true, 'peer_name' => $host]]);
    $fp = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . "$host:$port", $errno, $errstr, 20, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) { log_error(new RuntimeException("SMTP connect to $host:$port failed: $errstr ($errno)")); return false; }
    stream_set_timeout($fp, 25);

    $read = function () use ($fp): string {
        $out = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $out .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break; // last line of a multi-line reply
        }
        return $out;
    };
    $cmd = function (?string $line, array $ok) use ($fp, $read): string {
        if ($line !== null) fwrite($fp, $line . "\r\n");
        $reply = $read();
        if (!in_array((int)substr($reply, 0, 3), $ok, true)) throw new RuntimeException('SMTP error: ' . trim($reply));
        return $reply;
    };

    try {
        $helloHost = parse_url((string)cfg('site_url', ''), PHP_URL_HOST) ?: 'localhost';
        $cmd(null, [220]);
        $cmd("EHLO $helloHost", [250]);
        if ($secure === 'tls') {
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) throw new RuntimeException('SMTP STARTTLS failed');
            $cmd("EHLO $helloHost", [250]);
        }
        if ($user !== '' && $pass !== '') {
            $cmd('AUTH LOGIN', [334]);
            $cmd(base64_encode($user), [334]);
            $cmd(base64_encode($pass), [235]);
        }
        $cmd("MAIL FROM:<$from>", [250]);
        $cmd("RCPT TO:<$to>", [250, 251]);
        $cmd('DATA', [354]);
        $domain = substr(strrchr($from, '@') ?: '@localhost', 1);
        $msg = implode("\r\n", array_merge($headers, [
            "To: <$to>", "Subject: $subject", 'Date: ' . date('r'), 'Message-ID: <' . bin2hex(random_bytes(12)) . "@$domain>",
        ])) . "\r\n\r\n" . str_replace("\n", "\r\n", str_replace("\r\n", "\n", $body));
        fwrite($fp, $msg . "\r\n.\r\n");
        $cmd(null, [250]);
        try { $cmd('QUIT', [221]); } catch (Throwable) { /* some servers just close */ }
        fclose($fp);
        return true;
    } catch (Throwable $e) {
        log_error($e);
        @fclose($fp);
        return false;
    }
}

function notify_institute(string $subject, array $fields): void
{
    $to = (string)cfg('mail.notify_to', '');
    if ($to === '') return;
    $lines = [];
    foreach ($fields as $k => $v) if ($v !== '' && $v !== null) $lines[] = "$k: $v";
    send_mail($to, '[Website] ' . $subject, implode("\n", $lines) . "\n\nOpen the admin panel: " . rtrim((string)cfg('site_url'), '/') . '/admin');
}

/** Optional SMS through a URL template from config (sms.url). */
function send_sms(string $mobile, string $otp): bool
{
    $tpl = (string)cfg('sms.url', '');
    if ($tpl === '') return false;
    $url = str_replace(['{mobile}', '{otp}'], [rawurlencode($mobile), rawurlencode($otp)], $tpl);
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15]);
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return $res !== false && $code >= 200 && $code < 300;
}
