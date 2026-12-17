<?php
// Uptime monitor for the public status page (docs/INCIDENTES.md), run on Hostinger.
// A cron job in hPanel runs it every 5 minutes:
//   php /home/<user>/domains/getpresenceapp.com/public_html/_monitor/uptime.php
// It checks the server, sign-in, functions, map and notifications from outside Supabase and
// writes estado-data/status.json, history.json and incidents.json next to the site, where the
// status page reads them. A part is "down" after 2 failed checks in a row (about 10 minutes), so
// one slow answer does not page anyone. Going down opens a GitHub issue labelled "incidente" and
// sends an ntfy alert; coming back comments, closes the issue and sends a second alert.
// The checks also keep the free Supabase project from pausing for inactivity.
//
// Settings come from config.php in this folder, which the Public site workflow writes from the
// repository secrets on every deploy (nothing secret lives in the repository).

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

const DOWN_AFTER = 2;
const HISTORY_DAYS = 90;
const TIMEOUT_S = 10;
const OLD_DATA = 'https://raw.githubusercontent.com/Melvin-Ortiz/presence/status-data/';

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$dataDir = $argv[1] ?? dirname(__DIR__) . '/estado-data';

/** What is checked. `ok` decides from the HTTP status and body whether the part works. */
function checks(string $url, string $key): array
{
    $auth = ['apikey: ' . $key, 'Authorization: Bearer ' . $key];
    return [
        [
            'id' => 'api', 'name' => 'Servidor', 'description' => 'Base de datos y API',
            'url' => $url . '/rest/v1/rpc/status_ping', 'method' => 'POST', 'body' => '{}',
            'headers' => array_merge($auth, ['Content-Type: application/json']),
            'ok' => fn ($s, $b) => $s === 200,
        ],
        [
            'id' => 'auth', 'name' => 'Inicio de sesión', 'description' => 'Cuentas y sesiones',
            'url' => $url . '/auth/v1/health', 'headers' => $auth,
            'ok' => fn ($s, $b) => $s === 200,
        ],
        [
            // Without a signed-in user the gateway answers 401 and the function 405: both mean
            // the service is up. Only timeouts and 5xx count as down.
            'id' => 'functions', 'name' => 'Funciones',
            'description' => 'Exportar datos, borrar cuenta, avisos de chat',
            'url' => $url . '/functions/v1/export-data', 'headers' => ['apikey: ' . $key],
            'ok' => fn ($s, $b) => $s > 0 && $s < 500,
        ],
        [
            'id' => 'map', 'name' => 'Mapa', 'description' => 'OpenFreeMap',
            'url' => 'https://tiles.openfreemap.org/styles/liberty',
            'ok' => fn ($s, $b) => $s === 200,
        ],
        [
            'id' => 'push', 'name' => 'Avisos', 'description' => 'Notificaciones por ntfy',
            'url' => 'https://ntfy.sh/v1/health',
            'ok' => fn ($s, $b) => $s === 200 && preg_match('/"healthy"\s*:\s*true/', $b) === 1,
        ],
    ];
}

/** Runs the given checks in parallel. Returns [id => ['ok', 'status', 'ms']]. */
function probe(array $defs): array
{
    $multi = curl_multi_init();
    $handles = [];
    foreach ($defs as $d) {
        $h = curl_init($d['url']);
        curl_setopt_array($h, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => TIMEOUT_S,
            CURLOPT_CONNECTTIMEOUT => TIMEOUT_S,
            CURLOPT_HTTPHEADER => array_merge($d['headers'] ?? [], ['User-Agent: presence-status']),
            CURLOPT_CUSTOMREQUEST => $d['method'] ?? 'GET',
        ]);
        if (isset($d['body'])) curl_setopt($h, CURLOPT_POSTFIELDS, $d['body']);
        curl_multi_add_handle($multi, $h);
        $handles[$d['id']] = [$h, $d];
    }
    do {
        $status = curl_multi_exec($multi, $running);
        if ($running) curl_multi_select($multi, 1.0);
    } while ($running && $status === CURLM_OK);
    $out = [];
    foreach ($handles as $id => [$h, $d]) {
        $code = curl_errno($h) ? 0 : (int) curl_getinfo($h, CURLINFO_RESPONSE_CODE);
        $body = (string) curl_multi_getcontent($h);
        $out[$id] = [
            'id' => $id,
            'ok' => (bool) $d['ok']($code, $body),
            'status' => $code,
            'ms' => (int) round(curl_getinfo($h, CURLINFO_TOTAL_TIME) * 1000),
        ];
        curl_multi_remove_handle($multi, $h);
        curl_close($h);
    }
    curl_multi_close($multi);
    return $out;
}

function iso(int $t): string
{
    return gmdate('Y-m-d\TH:i:s.000\Z', $t);
}

/** Folds one round of results into the previous state: new status, history and events. */
function advance(?array $prev, array $history, array $defs, array $results, string $now): array
{
    $components = [];
    $events = [];
    foreach ($defs as $def) {
        $r = $results[$def['id']] ?? null;
        $ok = $r['ok'] ?? false;
        $before = $prev['components'][$def['id']] ?? ['state' => 'up', 'fails' => 0, 'since' => $now];
        $fails = $ok ? 0 : ($before['fails'] ?? 0) + 1;
        $state = $before['state'];
        $since = $before['since'];
        $issue = $before['issue'] ?? null;
        if ($ok && $before['state'] === 'down') {
            $state = 'up';
            $events[] = ['type' => 'up', 'id' => $def['id'], 'name' => $def['name'], 'since' => $before['since'], 'issue' => $issue];
            $since = $now;
            $issue = null;
        } elseif (!$ok && $before['state'] === 'up' && $fails >= DOWN_AFTER) {
            $state = 'down';
            $since = $now;
            $events[] = ['type' => 'down', 'id' => $def['id'], 'name' => $def['name'], 'status' => $r['status'] ?? 0];
        }
        $components[$def['id']] = [
            'name' => $def['name'],
            'description' => $def['description'],
            'state' => $state,
            'fails' => $fails,
            'since' => $since,
            'issue' => $issue,
            'last' => ['ok' => $ok, 'status' => $r['status'] ?? 0, 'ms' => $r['ms'] ?? null, 'at' => $now],
        ];
    }

    $today = substr($now, 0, 10);
    foreach ($results as $r) {
        $d = $history[$r['id']][$today] ?? ['up' => 0, 'total' => 0, 'ms' => 0];
        $d['total'] += 1;
        if ($r['ok']) {
            $d['up'] += 1;
            $d['ms'] += $r['ms'];
        }
        $history[$r['id']][$today] = $d;
    }
    $cutoff = gmdate('Y-m-d', strtotime($now) - HISTORY_DAYS * 86400);
    foreach ($history as $id => $days) {
        foreach (array_keys($days) as $k) {
            if ($k < $cutoff) unset($history[$id][$k]);
        }
    }

    $down = count(array_filter($components, fn ($c) => $c['state'] === 'down'));
    $overall = $down === 0 ? 'operational' : ($down >= 3 ? 'outage' : 'degraded');
    return [['updated_at' => $now, 'overall' => $overall, 'components' => $components], $history, $events];
}

/** The incident list the status page shows: one entry per outage, open until it answers again. */
function recordIncidents(array $list, array $events, string $now): array
{
    foreach ($events as $e) {
        if ($e['type'] === 'down') {
            $list[] = ['id' => $e['id'], 'name' => $e['name'], 'since' => $now, 'until' => null];
        } elseif ($e['type'] === 'up') {
            for ($i = count($list) - 1; $i >= 0; $i--) {
                if ($list[$i]['id'] === $e['id'] && $list[$i]['until'] === null) {
                    $list[$i]['until'] = $now;
                    break;
                }
            }
        }
    }
    $cutoff = strtotime($now) - HISTORY_DAYS * 86400;
    $list = array_values(array_filter($list, fn ($i) => strtotime($i['until'] ?? $now) >= $cutoff));
    return array_slice($list, -60);
}

/** Uptime percentage of one component over the stored days (null without data). */
function uptime(?array $days): ?float
{
    $up = 0;
    $total = 0;
    foreach ($days ?? [] as $d) {
        $up += $d['up'];
        $total += $d['total'];
    }
    return $total === 0 ? null : round(1000 * $up / $total) / 10;
}

function minutesBetween(string $from, string $to): int
{
    return max(1, (int) round((strtotime($to) - strtotime($from)) / 60));
}

function http(string $method, string $url, array $headers, ?string $body = null): array
{
    $h = curl_init($url);
    curl_setopt_array($h, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => array_merge($headers, ['User-Agent: presence-status']),
    ]);
    if ($body !== null) curl_setopt($h, CURLOPT_POSTFIELDS, $body);
    $res = curl_exec($h);
    $code = (int) curl_getinfo($h, CURLINFO_RESPONSE_CODE);
    curl_close($h);
    return [$code, is_string($res) ? json_decode($res, true) : null];
}

function announce(array $events, array &$status, array $config): void
{
    $token = $config['github_token'] ?? '';
    $repo = $config['github_repo'] ?? '';
    $topic = $config['ntfy_topic'] ?? '';
    $gh = function (string $method, string $path, array $body) use ($token, $repo) {
        return http($method, "https://api.github.com/repos/$repo$path", [
            "Authorization: Bearer $token",
            'Accept: application/vnd.github+json',
            'Content-Type: application/json',
        ], json_encode($body, JSON_UNESCAPED_UNICODE));
    };
    foreach ($events as $e) {
        $c = &$status['components'][$e['id']];
        if ($token !== '' && $repo !== '') {
            if ($e['type'] === 'down') {
                $gh('POST', '/labels', ['name' => 'incidente', 'color' => 'B60205', 'description' => 'Caída o degradación del servicio']);
                $last = $e['status'] === 0 ? 'sin respuesta' : 'HTTP ' . $e['status'];
                [$code, $issue] = $gh('POST', '/issues', [
                    'title' => 'Caída: ' . $e['name'],
                    'labels' => ['incidente'],
                    'body' => "**{$e['name']}** no responde desde {$c['since']} (UTC).\n\n" .
                        "Último resultado: $last.\n\n" .
                        'Este aviso se abrió solo y se cerrará solo cuando vuelva a responder. ' .
                        'Las novedades se publican aquí y en la página de estado.',
                ]);
                if ($code === 201 && isset($issue['number'])) {
                    $c['issue'] = $issue['number'];
                } else {
                    fwrite(STDERR, "issue for {$e['id']}: GitHub $code\n");
                }
            } elseif (!empty($e['issue'])) {
                $mins = minutesBetween($e['since'], $status['updated_at']);
                $gh('POST', "/issues/{$e['issue']}/comments", ['body' => "Resuelto: **{$e['name']}** vuelve a responder. Duración: $mins min."]);
                $gh('PATCH', "/issues/{$e['issue']}", ['state' => 'closed', 'state_reason' => 'completed']);
            }
        }
        if ($topic !== '') {
            $down = $e['type'] === 'down';
            $message = $down
                ? 'No responde desde hace ~' . (DOWN_AFTER * 5) . ' min.'
                : 'Vuelve a responder tras ' . minutesBetween($e['since'], $status['updated_at']) . ' min.';
            http('POST', 'https://ntfy.sh/' . rawurlencode($topic), [
                'Title: ' . ($down ? 'Caída: ' : 'Resuelto: ') . $e['name'],
                'Priority: ' . ($down ? '5' : '3'),
                'Tags: ' . ($down ? 'rotating_light' : 'white_check_mark'),
            ], $message);
        }
        unset($c);
    }
}

function readJson(string $path, $fallback)
{
    if (!is_file($path)) return $fallback;
    $v = json_decode((string) file_get_contents($path), true);
    return $v ?? $fallback;
}

/** Writes through a temporary file, so the page never reads a half-written file. */
function writeJson(string $path, $value, bool $pretty = false): void
{
    $flags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | ($pretty ? JSON_PRETTY_PRINT : 0);
    $json = json_encode($value, $flags);
    // Empty PHP arrays encode as [], but these are objects keyed by id or day.
    file_put_contents("$path.tmp", $json . "\n");
    rename("$path.tmp", $path);
}

/** First run on Hostinger: carry over the 90 days kept by the old GitHub monitor. */
function seed(string $dir): void
{
    foreach (['status.json', 'history.json', 'incidents.json'] as $f) {
        if (is_file("$dir/$f")) continue;
        $body = @file_get_contents(OLD_DATA . $f, false, stream_context_create(['http' => ['timeout' => 10]]));
        if (is_string($body) && json_decode($body) !== null) file_put_contents("$dir/$f", $body);
    }
}

function main(array $config, string $dir): int
{
    $url = rtrim($config['supabase_url'] ?? '', '/');
    $key = $config['supabase_key'] ?? '';
    if ($url === '' || $key === '') {
        fwrite(STDERR, "config.php needs supabase_url and supabase_key\n");
        return 1;
    }
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    // Lets the old github.io copy of the page read the data, and keeps it from being cached.
    file_put_contents("$dir/.htaccess", "<IfModule mod_headers.c>\n  Header set Access-Control-Allow-Origin \"*\"\n  Header set Cache-Control \"no-store\"\n</IfModule>\n");

    // One run at a time, even if a run is slow and the next cron tick arrives.
    $lock = fopen("$dir/.lock", 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) return 0;

    seed($dir);
    $defs = checks($url, $key);
    // Twice, a few seconds apart, only for what failed: a blip is not an outage.
    $results = probe($defs);
    $failed = array_values(array_filter($defs, fn ($d) => !$results[$d['id']]['ok']));
    if ($failed) {
        sleep(5);
        $results = array_merge($results, probe($failed));
    }

    $prev = readJson("$dir/status.json", null);
    $history = readJson("$dir/history.json", []);
    $incidents = readJson("$dir/incidents.json", []);
    $now = iso(time());
    [$status, $history, $events] = advance($prev, $history, $defs, $results, $now);
    announce($events, $status, $config);
    foreach ($status['components'] as $id => &$c) {
        $c['uptime_90d'] = uptime($history[$id] ?? null);
    }
    unset($c);
    writeJson("$dir/status.json", $status, true);
    writeJson("$dir/history.json", (object) $history);
    writeJson("$dir/incidents.json", recordIncidents($incidents, $events, $now));
    flock($lock, LOCK_UN);
    foreach ($events as $e) fwrite(STDERR, "event: {$e['type']} {$e['id']}\n");
    return 0;
}

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    exit(main($config, $dataDir));
}
