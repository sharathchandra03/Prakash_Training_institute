<?php
declare(strict_types=1);

/** Runs every migrations/*.sql file once, in order. Returns the names that ran. */
function run_migrations(): array
{
    $files = glob(__DIR__ . '/../migrations/*.sql') ?: [];
    sort($files);
    db()->exec('CREATE TABLE IF NOT EXISTS pcs_migrations (name VARCHAR(100) PRIMARY KEY, ran_at DATETIME NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    $done = array_column(all('SELECT name FROM pcs_migrations'), 'name');
    if (!array_diff(array_map('basename', $files), $done)) return [];   // nothing new: the common case
    // Only one request may apply updates at a time (two visitors arriving together after a deploy).
    $got = (int)(one('SELECT GET_LOCK(?, 30) AS g', ['pcs_migrate'])['g'] ?? 0);
    try {
        return apply_migrations($files);
    } finally {
        if ($got === 1) q('SELECT RELEASE_LOCK(?)', ['pcs_migrate']);
    }
}
function apply_migrations(array $files): array
{
    $done = array_column(all('SELECT name FROM pcs_migrations'), 'name');
    $ran = [];
    foreach ($files as $f) {
        $name = basename($f);
        if (in_array($name, $done, true)) continue;
        foreach (split_sql((string)file_get_contents($f)) as $stmt) db()->exec($stmt);
        q('INSERT INTO pcs_migrations (name, ran_at) VALUES (?, ?)', [$name, now()]);
        $ran[] = $name;
    }
    return $ran;
}

/** Splits a SQL file into statements, ignoring ';' inside quotes and '--' comments. */
function split_sql(string $sql): array
{
    $out = []; $buf = ''; $inStr = false; $q = '';
    $len = strlen($sql);
    for ($i = 0; $i < $len; $i++) {
        $ch = $sql[$i];
        if (!$inStr && $ch === '-' && ($sql[$i + 1] ?? '') === '-') {
            while ($i < $len && $sql[$i] !== "\n") $i++;
            continue;
        }
        if ($inStr) {
            $buf .= $ch;
            if ($ch === '\\') { $buf .= $sql[++$i] ?? ''; continue; }
            if ($ch === $q) {
                if (($sql[$i + 1] ?? '') === $q) { $buf .= $sql[++$i]; continue; }
                $inStr = false;
            }
            continue;
        }
        if ($ch === "'" || $ch === '"') { $inStr = true; $q = $ch; $buf .= $ch; continue; }
        if ($ch === ';') { if (trim($buf) !== '') $out[] = trim($buf); $buf = ''; continue; }
        $buf .= $ch;
    }
    if (trim($buf) !== '') $out[] = trim($buf);
    return $out;
}

function setting(string $k, string $default = ''): string
{
    $r = one('SELECT v FROM pcs_settings WHERE k = ?', [$k]);
    return $r ? $r['v'] : $default;
}
