<?php
// End-to-end API tests against a temporary database.
// Usage: php -d extension=pdo_sqlite tests/run.php
declare(strict_types=1);

$root = dirname(__DIR__);
$tmp = sys_get_temp_dir() . '/courseshare-test-' . bin2hex(random_bytes(4));
mkdir($tmp);
putenv("DB_PATH=$tmp/test.sqlite");
putenv("SESSION_DIR=$tmp");
$port = random_int(20000, 40000);
$base = "http://127.0.0.1:$port";

$php = [PHP_BINARY, '-d', 'extension=pdo_sqlite'];
$seed = proc_open([...$php, "$root/db/seed.php"], [1 => ['pipe', 'w']], $seedPipes);
stream_get_contents($seedPipes[1]);
proc_close($seed);
$server = proc_open([...$php, '-S', "127.0.0.1:$port", '-t', "$root/public"],
    [1 => ['file', "$tmp/out.log", 'w'], 2 => ['file', "$tmp/err.log", 'w']], $pipes);
for ($i = 0; $i < 50; $i++) {
    if ($socket = @fsockopen('127.0.0.1', $port)) {
        fclose($socket);
        break;
    }
    usleep(100000);
}

/** A tiny browser: keeps its own session cookie and CSRF token. */
final class Client
{
    private string $cookie = '';
    public string $token = '';

    public function __construct(private string $base)
    {
        $page = $this->send('GET', '/index.php')[2];
        preg_match('/name="csrf-token" content="([0-9a-f]+)"/', $page, $m);
        $this->token = $m[1] ?? '';
    }

    public function send(string $method, string $path, mixed $body = null, ?string $token = null): array
    {
        $headers = ["Cookie: {$this->cookie}", 'Content-Type: application/json', 'X-CSRF-Token: ' . ($token ?? $this->token)];
        $raw = file_get_contents($this->base . $path, false, stream_context_create(['http' => [
            'method' => $method, 'header' => $headers, 'ignore_errors' => true,
            'content' => $body === null ? '' : (is_string($body) ? $body : json_encode($body)),
        ]]));
        $response = http_get_last_response_headers();
        foreach ($response as $h) {
            if (preg_match('/^Set-Cookie: (PHPSESSID=[^;]+)/i', $h, $m)) {
                $this->cookie = $m[1];
            }
        }
        preg_match('/ (\d{3})/', $response[0], $status);
        return [(int) $status[1], json_decode($raw, true), $raw];
    }
}

$failed = 0;
$count = 0;
function check(string $name, bool $ok): void
{
    global $failed, $count;
    $count++;
    $failed += $ok ? 0 : 1;
    echo ($ok ? 'PASS' : 'FAIL') . "  $name\n";
}

try {
    $alice = new Client($base);
    $bob = new Client($base);
    $good = ['title' => 'Compiler Design Notes', 'course' => 'cs-401', 'type' => 'Notes', 'week' => '2',
             'url' => 'https://example.com/compilers', 'author' => 'Alice', 'desc' => 'Parsing basics.'];

    [$s, $d] = $alice->send('GET', '/api.php');
    check('List returns the 7 seeded records (200)', $s === 200 && count($d['materials']) === 7);

    [$s, $d] = $alice->send('POST', '/api.php', ['title' => '']);
    check('Missing input is rejected (422)', $s === 422 && isset($d['fields']['title'], $d['fields']['url']));
    [$s, $d] = $alice->send('POST', '/api.php', ['url' => 'ftp://x.org/a'] + $good);
    check('Non-http link is rejected (422)', $s === 422 && isset($d['fields']['url']));
    [$s, $d] = $alice->send('POST', '/api.php', ['week' => 17] + $good);
    check('Week outside 1-16 is rejected (422)', $s === 422 && isset($d['fields']['week']));
    [$s] = $alice->send('POST', '/api.php', '{not json');
    check('Broken JSON is rejected (400)', $s === 400);
    [$s] = $alice->send('POST', '/api.php', $good, 'wrong-token');
    check('Wrong CSRF token is rejected (403)', $s === 403);

    [$s, $d] = $alice->send('POST', '/api.php', $good);
    $id = $d['material']['id'] ?? 0;
    check('Valid create succeeds (201) and tidies the course code', $s === 201 && $d['material']['course'] === 'CS401');
    [$s] = $alice->send('POST', '/api.php', ['title' => 'COMPILER design notes'] + $good);
    check('Duplicate title in the same course is rejected (409)', $s === 409);

    [$s, $d] = $alice->send('PUT', "/api.php?id=$id", ['title' => 'Compiler Design Notes v2'] + $good);
    check('Owner can update (200)', $s === 200 && $d['material']['title'] === 'Compiler Design Notes v2');

    [$s] = $bob->send('PUT', "/api.php?id=$id", ['title' => 'Hijacked title'] + $good);
    check('Another session cannot update (403)', $s === 403);
    [$s] = $bob->send('DELETE', "/api.php?id=$id");
    check('Another session cannot delete (403)', $s === 403);
    [$s] = $alice->send('DELETE', '/api.php?id=1');
    check('Seed records cannot be deleted by a visitor (403)', $s === 403);

    [, $d] = $bob->send('POST', "/api.php?action=helpful&id=$id");
    $first = $d['material']['helpful'];
    [, $d] = $bob->send('POST', "/api.php?action=helpful&id=$id");
    check('Helpful vote counts once, then can be removed', $first === 1 && $d['material']['helpful'] === 0);

    [$s, $d] = $alice->send('GET', '/api.php?q=' . urlencode("' OR 1=1 --"));
    check('SQL injection text in search matches nothing', $s === 200 && $d['materials'] === []);
    [, $d] = $alice->send('GET', '/api.php?q=%25');
    check('A % in search is treated as plain text', $d['materials'] === []);

    $alice->send('POST', '/api.php', ['title' => '<script>alert(1)</script>'] + $good);
    $page = $alice->send('GET', '/index.php')[2];
    check('User text is HTML-encoded in the PHP page',
        str_contains($page, '&lt;script&gt;alert(1)') && !str_contains($page, '<script>alert(1)'));

    [$s] = $alice->send('DELETE', "/api.php?id=$id");
    [$gone] = $alice->send('GET', "/api.php?id=$id");
    check('Owner can delete (200), then the record is gone (404)', $s === 200 && $gone === 404);
    [$s] = $alice->send('PATCH', '/api.php');
    check('Unsupported method is rejected (405)', $s === 405);
} finally {
    proc_terminate($server);
    proc_close($server);
    array_map('unlink', glob("$tmp/*"));
    rmdir($tmp);
}
echo "\n" . ($count - $failed) . "/$count tests passed\n";
exit($failed ? 1 : 0);
