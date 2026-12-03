<?php
declare(strict_types=1);
/**
 * One-time setup. Open https://YOUR-DOMAIN/api/install.php after uploading the site.
 * - Checks the server (PHP version and extensions, writable folders).
 * - Creates every database table, with the courses and pages, in an empty database.
 *   Optionally imports a backup .sql of the old site first (students, bookings, enquiries).
 * - Sets the admin login, payments and email (SMTP), then sends a test email.
 * Re-running it later requires the database password, so nobody else can change the setup.
 */
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/migrate.php';
require __DIR__ . '/lib/mailer.php';

header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
session_boot();
if (empty($_SESSION['install_csrf'])) $_SESSION['install_csrf'] = bin2hex(random_bytes(16));

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
$hostNow = preg_replace('/[^a-z0-9.\-:]/i', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost'));
$originNow = ($https ? 'https://' : 'http://') . $hostNow;
$mailDomain = preg_replace('/^www\./', '', explode(':', $hostNow)[0]);

/* ---------- Server checks ---------- */
$apiDir = __DIR__;
$imagesDir = dirname(__DIR__) . '/images';
$checks = [
    ['PHP 8.1 or newer (this server: ' . PHP_VERSION . ')', version_compare(PHP_VERSION, '8.1.0', '>=')],
    ['PDO MySQL extension', extension_loaded('pdo_mysql')],
    ['cURL extension (payments, SMS)', extension_loaded('curl')],
    ['fileinfo extension (safe uploads)', extension_loaded('fileinfo')],
    ['DOM extension (cleans course text)', extension_loaded('dom')],
    ['mbstring extension', extension_loaded('mbstring')],
    ['OpenSSL (secure email)', extension_loaded('openssl')],
    ['api folder is writable (to save the settings file)', is_writable($apiDir) || is_writable(config_path())],
    ['images folder is writable (uploads)', is_dir($imagesDir) ? is_writable($imagesDir) : is_writable(dirname($imagesDir))],
];
$serverOk = !in_array(false, array_column($checks, 1), true);

$cfgFile = config_path();
$existing = is_file($cfgFile) ? (require $cfgFile) : null;
$errors = [];
$done = null;
$v = fn(string $k, $d = '') => htmlspecialchars((string)($_POST[$k] ?? $d), ENT_QUOTES);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $serverOk) {
    @set_time_limit(300);
    if (!hash_equals($_SESSION['install_csrf'], (string)($_POST['csrf'] ?? ''))) $errors[] = 'The form expired. Please reload the page.';
    $dbc = [
        'host' => trim((string)($_POST['db_host'] ?? 'localhost')) ?: 'localhost', 'port' => (int)($_POST['db_port'] ?? 3306) ?: 3306,
        'name' => trim((string)($_POST['db_name'] ?? '')), 'user' => trim((string)($_POST['db_user'] ?? '')), 'password' => (string)($_POST['db_password'] ?? ''),
    ];
    // Only a database on this same server: stops anyone from pointing a fresh upload at their own database.
    if (!in_array(strtolower($dbc['host']), ['localhost', '127.0.0.1'], true)) $errors[] = 'Database host must be "localhost" (the database on this hosting account).';
    if ($dbc['name'] === '' || $dbc['user'] === '') $errors[] = 'Enter the database name and user from Hostinger.';
    if ($existing && !hash_equals((string)$existing['db']['password'], $dbc['password'])) $errors[] = 'The database password does not match the saved configuration.';

    $adminEmail = strtolower(trim((string)($_POST['admin_email'] ?? '')));
    $adminPass = (string)($_POST['admin_password'] ?? '');
    $changeAdmin = !$existing || $adminPass !== '';
    if ($changeAdmin) {
        if (!filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) $errors[] = 'Enter a valid admin email.';
        if (strlen($adminPass) < 10) $errors[] = 'The admin password must have at least 10 characters.';
        if ($adminPass !== (string)($_POST['admin_password2'] ?? '')) $errors[] = 'The two admin passwords do not match.';
    }
    $payMode = ($_POST['pay_mode'] ?? 'offline') === 'razorpay' ? 'razorpay' : 'offline';
    $keyId = trim((string)($_POST['rzp_key_id'] ?? ''));
    $keySecret = trim((string)($_POST['rzp_key_secret'] ?? '')) ?: (string)($existing['payments']['key_secret'] ?? '');
    if ($payMode === 'razorpay' && (!preg_match('/^rzp_(live|test)_\w+$/', $keyId) || $keySecret === '')) $errors[] = 'Enter the Razorpay Key ID (rzp_live_...) and Key Secret, or choose "Pay at the centre".';

    $mailFrom = strtolower(trim((string)($_POST['mail_from'] ?? '')));
    $smtpPass = (string)($_POST['smtp_pass'] ?? '') ?: (string)($existing['mail']['smtp_pass'] ?? '');
    $notifyTo = strtolower(trim((string)($_POST['notify_to'] ?? ''))) ?: $adminEmail;
    $contactEmail = strtolower(trim((string)($_POST['contact_email'] ?? ''))) ?: $notifyTo;
    if (!filter_var($mailFrom, FILTER_VALIDATE_EMAIL)) $errors[] = 'Enter the email address the website sends from (create it in Hostinger > Emails).';
    foreach (['Alerts' => $notifyTo, 'Public contact' => $contactEmail] as $label => $em) if ($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) $errors[] = "$label email is not valid.";

    $importFile = null;
    if (($_POST['data'] ?? 'fresh') === 'import') {
        $f = $_FILES['backup'] ?? null;
        if (!$f || $f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) $errors[] = 'Choose the backup .sql file to import (or select "Start fresh").';
        elseif (!preg_match('/\.sql$/i', (string)$f['name'])) $errors[] = 'The backup must be a .sql file.';
        else $importFile = $f['tmp_name'];
    }

    $pdo = null;
    if (!$errors) {
        try {
            $pdo = new PDO(sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $dbc['host'], $dbc['port'], $dbc['name']), $dbc['user'], $dbc['password'],
                [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        } catch (Throwable $e) {
            $errors[] = 'Could not connect to the database. Check the name, user and password in Hostinger > Databases. (' . htmlspecialchars($e->getMessage()) . ')';
        }
    }

    if (!$errors) {
        $siteUrl = rtrim(trim((string)($_POST['site_url'] ?? '')) ?: $originNow, '/');
        $config = [
            'db' => $dbc,
            'app_secret' => $existing['app_secret'] ?? bin2hex(random_bytes(32)),
            'site_url' => $siteUrl,
            'site_name' => 'Prakash Cellular Service',
            'uploads_dir' => $existing['uploads_dir'] ?? dirname(__DIR__) . '/images',
            'storage_dir' => $existing['storage_dir'] ?? __DIR__ . '/storage',
            'mail' => [
                'mode' => $smtpPass !== '' ? 'smtp' : 'mail',
                'from' => $mailFrom,
                'from_name' => 'Prakash Cellular Service',
                'notify_to' => $notifyTo,
                'smtp_host' => trim((string)($_POST['smtp_host'] ?? '')) ?: 'smtp.hostinger.com',
                'smtp_port' => (int)($_POST['smtp_port'] ?? 465) ?: 465,
                'smtp_secure' => in_array($_POST['smtp_secure'] ?? 'ssl', ['ssl', 'tls', 'none'], true) ? $_POST['smtp_secure'] : 'ssl',
                'smtp_user' => $mailFrom,
                'smtp_pass' => $smtpPass,
            ],
            'sms' => ['url' => trim((string)($_POST['sms_url'] ?? ($existing['sms']['url'] ?? '')))],
            'payments' => [
                'mode' => $payMode, 'key_id' => $keyId, 'key_secret' => $keySecret,
                'webhook_secret' => trim((string)($_POST['rzp_webhook'] ?? '')) ?: (string)($existing['payments']['webhook_secret'] ?? ''),
            ],
            'debug' => false,
        ];
        $php = "<?php\n// Written by install.php on " . date('Y-m-d H:i') . ". Keep this file private.\nreturn " . var_export($config, true) . ";\n";
        if (@file_put_contents($cfgFile, $php, LOCK_EX) === false) {
            $errors[] = 'Could not save api/config.php. In Hostinger File Manager, set the api folder permission to 755 and try again.';
        } else {
            @chmod($cfgFile, 0640);
            try {
                $imported = null;
                if ($importFile) {
                    $has = $pdo->query("SHOW TABLES LIKE 'tbl_course'")->fetchColumn();
                    if ($has) {
                        $imported = 'skipped: this database already has the website tables, so the backup was not imported (nothing was overwritten).';
                    } else {
                        $n = 0;
                        foreach (split_sql((string)file_get_contents($importFile)) as $stmt) { db()->exec($stmt); $n++; }
                        $imported = "done ($n statements).";
                    }
                }
                $ran = run_migrations();
                if ($changeAdmin) {
                    $hash = password_hash($adminPass, PASSWORD_DEFAULT);
                    if (one('SELECT _id FROM tbl_login WHERE _id = 1')) q('UPDATE tbl_login SET username = ?, email_id = ?, password = ? WHERE _id = 1', ['admin', $adminEmail, $hash]);
                    else q('INSERT INTO tbl_login (_id, username, email_id, password) VALUES (1, ?, ?, ?)', ['admin', $adminEmail, $hash]);
                    // Old admin accounts with MD5 passwords (from an imported backup) are disabled
                    q("UPDATE tbl_login SET password = CONCAT('disabled-', password) WHERE _id <> 1 AND password REGEXP '^[a-f0-9]{32}$'");
                }
                q('REPLACE INTO pcs_settings (k, v, updated_at) VALUES (?,?,?)', ['contact_email', $contactEmail, now()]);
                foreach (['certificate', 'materials', 'students'] as $fd) @file_put_contents(uploads_dir($fd) . '/.htaccess', "Require all denied\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
                @file_put_contents(storage_dir() . '/.htaccess', "Require all denied\n");
                $testTo = $changeAdmin ? $adminEmail : $notifyTo;
                $mailOk = send_mail($testTo, 'Test email from your website', "Hello,\n\nThis is a test from $siteUrl/api/install.php.\nIf you are reading this, login codes and booking emails will be delivered.\n\nPrakash Cellular Service website");
                $counts = [];
                foreach (['tbl_course' => 'courses', 'tbl_students' => 'students', 'tbl_bookings' => 'bookings', 'tbl_inquery' => 'enquiries', 'tbl_contact_us' => 'messages'] as $t => $label) {
                    $counts[] = (int)one("SELECT COUNT(*) n FROM $t")['n'] . " $label";
                }
                $done = ['migrations' => $ran, 'imported' => $imported, 'admin' => $changeAdmin ? $adminEmail : null, 'pay' => $payMode,
                         'mail' => $mailOk, 'mail_to' => $testTo, 'mail_mode' => $config['mail']['mode'], 'counts' => implode(', ', $counts), 'url' => $siteUrl];
                $_SESSION['install_csrf'] = bin2hex(random_bytes(16));
                $existing = require $cfgFile;
            } catch (Throwable $e) {
                $errors[] = 'Database setup failed: ' . htmlspecialchars($e->getMessage());
            }
        }
    }
}
$csrf = $_SESSION['install_csrf'];
$ex = $existing ?? [];
$exMail = $ex['mail'] ?? [];
?><!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Website setup · Prakash Cellular Service</title>
<style>
body{font:15px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f2f6fb;color:#0d1b33;margin:0;padding:32px 16px}
main{max-width:780px;margin:auto;background:#fff;border:1px solid #e1e7f0;border-radius:16px;padding:28px 32px;box-shadow:0 8px 28px rgba(6,20,46,.08)}
h1{margin:0 0 4px;font-size:1.6rem}h2{font-size:1.05rem;margin:28px 0 8px;border-top:1px solid #e1e7f0;padding-top:20px}
label{display:block;font-weight:600;font-size:.88rem;margin:12px 0 4px}input,select{width:100%;box-sizing:border-box;padding:.65em .8em;border:1.5px solid #cdd7e5;border-radius:10px;font:inherit}
input[type=radio]{width:auto;margin-right:8px}.radio{font-weight:500;display:flex;align-items:flex-start;gap:4px}
.row{display:grid;grid-template-columns:1fr 1fr;gap:14px}.hint{color:#5d6b84;font-size:.84rem;margin:4px 0 0}
.err{background:#fdecec;border:1px solid #f5c2c2;color:#8f1d1d;padding:12px 16px;border-radius:10px}.ok{background:#e7f7ee;border:1px solid #b6e6c8;color:#11592f;padding:16px;border-radius:10px}
.warn{background:#fff6e5;border:1px solid #ffd79a;color:#7a4a00;padding:12px 16px;border-radius:10px;margin-top:10px}
.checks{list-style:none;padding:0;margin:8px 0;display:grid;gap:4px}.checks li::before{content:"✔ ";color:#138808;font-weight:700}.checks li.no::before{content:"✘ ";color:#c62828}
button{margin-top:24px;background:#ff9933;border:0;color:#1a0d00;font-weight:700;padding:.85em 1.6em;border-radius:12px;font-size:1rem;cursor:pointer}
button[disabled]{opacity:.5}code{background:#f2f6fb;padding:.1em .35em;border-radius:5px}
@media(max-width:600px){.row{grid-template-columns:1fr}}
</style></head><body><main>
<h1>Website setup</h1>
<p class="hint">Prakash Cellular Service – Training Center. <?= $existing ? 'The site is already set up. Change settings or reset the admin password below. Enter the database password to confirm it is you.' : 'Fill this in once after uploading the site to Hostinger.' ?></p>

<h2>Server check</h2>
<ul class="checks"><?php foreach ($checks as [$label, $ok]) echo '<li class="' . ($ok ? '' : 'no') . '">' . htmlspecialchars($label) . '</li>'; ?></ul>
<?php if (!$serverOk): ?><div class="err">Fix the items marked ✘ first. On Hostinger: hPanel &gt; Advanced &gt; PHP Configuration (choose PHP 8.2 or 8.3 and enable the extension), then reload this page.</div><?php endif; ?>

<?php if ($errors): ?><div class="err"><strong>Please fix:</strong><ul><?php foreach ($errors as $e) echo "<li>$e</li>"; ?></ul></div><?php endif; ?>
<?php if ($done): ?>
  <div class="ok"><strong>Setup complete.</strong><br>
  Database: <?= htmlspecialchars($done['counts']) ?>.<br>
  <?= $done['imported'] ? 'Backup import: ' . htmlspecialchars($done['imported']) . '<br>' : '' ?>
  Updates applied: <?= $done['migrations'] ? htmlspecialchars(implode(', ', $done['migrations'])) : 'already up to date' ?>.<br>
  <?= $done['admin'] ? 'Admin login: <strong>' . htmlspecialchars($done['admin']) . '</strong> with the password you chose.<br>' : '' ?>
  Payments: <?= $done['pay'] === 'razorpay' ? 'online token fee with Razorpay' : 'students reserve a seat and pay at the centre' ?>.<br><br>
  <a href="/admin">Open the admin panel</a> · <a href="/">Open the website</a></div>
  <?php if ($done['mail']): ?>
    <div class="ok" style="margin-top:10px">A test email was sent to <strong><?= htmlspecialchars($done['mail_to']) ?></strong> (<?= $done['mail_mode'] === 'smtp' ? 'through your mailbox' : 'with PHP mail' ?>). Check the inbox and the spam folder. If it arrived, student login codes will arrive too.</div>
  <?php else: ?>
    <div class="warn"><strong>The test email could not be sent.</strong> Students need email to log in. Check the "send from" mailbox exists in Hostinger &gt; Emails and that its password is correct, then save this form again.</div>
  <?php endif; ?>
<?php endif; ?>

<form method="post" enctype="multipart/form-data" autocomplete="off">
<input type="hidden" name="csrf" value="<?= $csrf ?>">

<h2>1. Database</h2>
<p class="hint">Hostinger: hPanel &gt; Databases &gt; Management &gt; create a new MySQL database. Copy its name, user and password here (Hostinger names start with <code>u123456789_</code>).</p>
<div class="row"><div><label>Database name</label><input name="db_name" required value="<?= $v('db_name', $ex['db']['name'] ?? '') ?>"></div>
<div><label>Database user</label><input name="db_user" required value="<?= $v('db_user', $ex['db']['user'] ?? '') ?>"></div></div>
<div class="row"><div><label>Database password</label><input type="password" name="db_password" required></div>
<div><label>Host</label><input name="db_host" value="<?= $v('db_host', $ex['db']['host'] ?? 'localhost') ?>"><input type="hidden" name="db_port" value="<?= (int)($ex['db']['port'] ?? 3306) ?>"></div></div>

<?php if (!$existing): ?>
<label>Data</label>
<label class="radio"><input type="radio" name="data" value="fresh" <?= ($_POST['data'] ?? 'fresh') === 'fresh' ? 'checked' : '' ?>> Start fresh: the 6 courses, policy pages and state/city lists. No old students or enquiries.</label>
<label class="radio"><input type="radio" name="data" value="import" <?= ($_POST['data'] ?? '') === 'import' ? 'checked' : '' ?>> Import my backup of the old website (.sql file) with its students, bookings and enquiries.</label>
<input type="file" name="backup" accept=".sql">
<p class="hint">Use an empty database for the import. Your backup is in <code>Documents/PCS-backup</code> on your Mac.</p>
<?php endif; ?>

<h2>2. Admin login</h2>
<p class="hint"><?= $existing ? 'Leave the password empty to keep the current admin login.' : 'You log in at /admin with these.' ?></p>
<label>Admin email</label><input type="email" name="admin_email" value="<?= $v('admin_email', '') ?>" <?= $existing ? '' : 'required' ?>>
<div class="row"><div><label>Admin password (10+ characters)</label><input type="password" name="admin_password" minlength="10" <?= $existing ? '' : 'required' ?>></div>
<div><label>Repeat password</label><input type="password" name="admin_password2" <?= $existing ? '' : 'required' ?>></div></div>

<h2>3. Email</h2>
<p class="hint">Students log in with a code sent by email, and you get an email for every enquiry and booking. In Hostinger &gt; Emails, create a mailbox on your domain (for example <code>no-reply@<?= htmlspecialchars($mailDomain) ?></code>) and enter it with its password.</p>
<div class="row"><div><label>Send from (mailbox)</label><input type="email" name="mail_from" required value="<?= $v('mail_from', $exMail['from'] ?? 'no-reply@' . $mailDomain) ?>"></div>
<div><label>Mailbox password</label><input type="password" name="smtp_pass" placeholder="<?= !empty($exMail['smtp_pass']) ? 'saved (leave empty to keep)' : 'password of this mailbox' ?>"></div></div>
<div class="row"><div><label>Send enquiry and booking alerts to</label><input type="email" name="notify_to" value="<?= $v('notify_to', $exMail['notify_to'] ?? '') ?>" placeholder="your email (defaults to the admin email)"></div>
<div><label>Public contact email (shown on the website)</label><input type="email" name="contact_email" value="<?= $v('contact_email', '') ?>" placeholder="defaults to the alerts email"></div></div>
<details><summary class="hint">Advanced email settings</summary>
<div class="row"><div><label>SMTP server</label><input name="smtp_host" value="<?= $v('smtp_host', $exMail['smtp_host'] ?? 'smtp.hostinger.com') ?>"></div>
<div class="row"><div><label>Port</label><input name="smtp_port" value="<?= $v('smtp_port', $exMail['smtp_port'] ?? 465) ?>"></div>
<div><label>Security</label><select name="smtp_secure"><?php foreach (['ssl' => 'SSL (465)', 'tls' => 'STARTTLS (587)', 'none' => 'None'] as $k => $l) echo "<option value=\"$k\"" . (($exMail['smtp_secure'] ?? 'ssl') === $k ? ' selected' : '') . ">$l</option>"; ?></select></div></div></div>
<label>SMS for login codes (optional)</label><input name="sms_url" placeholder="SMS gateway URL with {mobile} and {otp}" value="<?= $v('sms_url', $ex['sms']['url'] ?? '') ?>">
</details>

<h2>4. Token-fee payment</h2>
<select name="pay_mode">
  <option value="offline" <?= (($_POST['pay_mode'] ?? $ex['payments']['mode'] ?? 'offline') === 'offline') ? 'selected' : '' ?>>Pay at the centre (no online payment)</option>
  <option value="razorpay" <?= (($_POST['pay_mode'] ?? $ex['payments']['mode'] ?? '') === 'razorpay') ? 'selected' : '' ?>>Online with Razorpay</option>
</select>
<p class="hint">For Razorpay, use your <strong>live</strong> keys from Razorpay Dashboard &gt; Account &amp; Settings &gt; API Keys, and add this website's domain in Razorpay.</p>
<div class="row"><div><label>Razorpay Key ID</label><input name="rzp_key_id" placeholder="rzp_live_..." value="<?= $v('rzp_key_id', $ex['payments']['key_id'] ?? '') ?>"></div>
<div><label>Razorpay Key Secret</label><input type="password" name="rzp_key_secret" placeholder="<?= !empty($ex['payments']['key_secret']) ? 'saved (leave empty to keep)' : '' ?>"></div></div>
<label>Webhook secret (optional)</label><input type="password" name="rzp_webhook" placeholder="Webhook URL: <?= htmlspecialchars($originNow) ?>/api/payments/webhook">

<h2>5. Website address</h2>
<input name="site_url" value="<?= $v('site_url', $ex['site_url'] ?? $originNow) ?>">
<p class="hint">Filled in automatically. Change it after you connect your final domain, then save again.</p>

<button type="submit" <?= $serverOk ? '' : 'disabled' ?>><?= $existing ? 'Save changes' : 'Finish setup' ?></button>
</form>
</main></body></html>
