<?php
declare(strict_types=1);

/**
 * Safe file upload. The type is detected from the file's content (not its name),
 * checked against an allow-list, and saved under a random name with a fixed extension.
 * $kinds: any of 'image', 'pdf', 'video'.
 */
function save_upload(string $field, string $folder, array $kinds, int $maxMb): ?string
{
    if (empty($_FILES[$field]) || ($_FILES[$field]['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return null;
    $f = $_FILES[$field];
    if ($f['error'] !== UPLOAD_ERR_OK) {
        $msg = in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'The file is too large.' : 'The upload failed. Please try again.';
        fail(422, $msg, [$field => $msg]);
    }
    if (!is_uploaded_file($f['tmp_name'])) fail(400, 'Invalid upload.');
    if ($f['size'] > $maxMb * 1024 * 1024) fail(422, "The file must be under {$maxMb} MB.", [$field => "Max {$maxMb} MB"]);

    $map = [
        'image' => ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'],
        'pdf'   => ['application/pdf' => 'pdf'],
        'video' => ['video/mp4' => 'mp4', 'video/webm' => 'webm', 'video/quicktime' => 'mov'],
    ];
    $allowed = [];
    foreach ($kinds as $k) $allowed += $map[$k];
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
    if (!isset($allowed[$mime])) {
        $names = ['image' => 'JPG, PNG or WEBP image', 'pdf' => 'PDF', 'video' => 'MP4, WEBM or MOV video'];
        $want = implode(' or ', array_map(fn($k) => $names[$k], $kinds));
        fail(422, "Please upload a $want.", [$field => "Allowed: $want"]);
    }
    if (str_starts_with($mime, 'image/') && @getimagesize($f['tmp_name']) === false) fail(422, 'This image file is damaged.', [$field => 'Invalid image']);

    $name = random_int(1000, 9999) . time() . '.' . $allowed[$mime];
    $dest = uploads_dir($folder) . '/' . $name;
    if (!move_uploaded_file($f['tmp_name'], $dest)) fail(500, 'Could not save the file.');
    @chmod($dest, 0644);
    return $name;
}

function delete_upload(string $folder, ?string $name): void
{
    if (!$name || !preg_match('/^[\w.-]+$/', $name)) return;
    $p = uploads_dir($folder) . '/' . $name;
    if (is_file($p)) @unlink($p);
}

/** Streams a stored file (used for files that need a login: materials, certificates, student photos). */
function stream_upload(string $folder, string $name, bool $download = false): never
{
    if (!preg_match('/^[\w.-]+$/', $name)) fail(404, 'File not found.');
    $p = uploads_dir($folder) . '/' . $name;
    if (!is_file($p)) fail(404, 'File not found.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($p) ?: 'application/octet-stream';
    $size = filesize($p);
    header('Content-Type: ' . $mime);
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, max-age=3600');
    header('Content-Disposition: ' . ($download ? 'attachment' : 'inline') . '; filename="' . $name . '"');
    header('Accept-Ranges: bytes');

    $start = 0; $end = $size - 1;
    if (isset($_SERVER['HTTP_RANGE']) && preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'], $m)) {
        if ($m[1] !== '') $start = (int)$m[1];
        if ($m[2] !== '') $end = min((int)$m[2], $size - 1);
        if ($start > $end || $start >= $size) { http_response_code(416); header("Content-Range: bytes */$size"); exit; }
        http_response_code(206);
        header("Content-Range: bytes $start-$end/$size");
    }
    header('Content-Length: ' . ($end - $start + 1));
    $fh = fopen($p, 'rb');
    fseek($fh, $start);
    $left = $end - $start + 1;
    while ($left > 0 && !feof($fh)) {
        $chunk = fread($fh, (int)min(8192, $left));
        echo $chunk;
        $left -= strlen($chunk);
        flush();
    }
    fclose($fh);
    exit;
}
