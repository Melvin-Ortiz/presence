<?php
// Tests for site/_monitor/uptime.php (run by CI: php scripts/monitor.test.php).
require __DIR__ . '/../site/_monitor/uptime.php';

$fails = 0;
function check(bool $cond, string $what): void
{
    global $fails;
    echo ($cond ? 'ok   ' : 'FAIL ') . $what . "\n";
    if (!$cond) $fails++;
}

$defs = checks('https://example.supabase.co', 'key');
check(count($defs) === 5, 'five parts are checked');
check($defs[2]['ok'](401, '') && !$defs[2]['ok'](503, '') && !$defs[2]['ok'](0, ''), 'functions: 4xx is up, 5xx and no answer are down');
check($defs[4]['ok'](200, '{"healthy": true}') && !$defs[4]['ok'](200, '{"healthy":false}'), 'ntfy needs "healthy": true');

$round = function (bool $mapOk) use ($defs) {
    $out = [];
    foreach ($defs as $d) {
        $ok = $mapOk || $d['id'] !== 'map';
        $out[$d['id']] = ['id' => $d['id'], 'ok' => $ok, 'status' => $ok ? 200 : 0, 'ms' => 40];
    }
    return $out;
};
$t = strtotime('2027-03-01T10:00:00Z');
$prev = null;
$history = [];
$incidents = [];
$seen = [];
foreach ([true, false, false, false, true] as $i => $mapOk) {
    $now = iso($t + $i * 300);
    [$prev, $history, $events] = advance($prev, $history, $defs, $round($mapOk), $now);
    $incidents = recordIncidents($incidents, $events, $now);
    $seen[] = [$prev['components']['map']['state'], array_column($events, 'type')];
}
check($seen[1] === ['up', []], 'one failed check is not an outage');
check($seen[2] === ['down', ['down']], 'two failed checks in a row are an outage');
check($seen[3] === ['down', []], 'an outage is announced once');
check($seen[4] === ['up', ['up']], 'the first good check ends it');
check($prev['overall'] === 'operational', 'overall is operational again');
check(count($incidents) === 1 && $incidents[0]['until'] === iso($t + 4 * 300), 'the incident is recorded and closed');
check(uptime($history['map']) === 40.0, 'uptime counts the day');
check(minutesBetween(iso($t), iso($t + 610)) === 10, 'minutes are rounded');

$old = [];
$old['api']['2026-01-01'] = ['up' => 1, 'total' => 1, 'ms' => 1];
[, $trimmed] = advance(null, $old, $defs, $round(true), iso($t));
check(!isset($trimmed['api']['2026-01-01']), 'days older than 90 are dropped');

exit($fails === 0 ? 0 : 1);
