<?php
// JSON endpoint for CourseShare.
//   GET    api.php?q=&course=&type=&sort=    list, courses and summary
//   GET    api.php?id=1                      read one
//   POST   api.php                           create
//   PUT    api.php?id=1                      update (owner only)
//   DELETE api.php?id=1                      delete (owner only)
//   POST   api.php?action=helpful&id=1       add or remove your vote
declare(strict_types=1);

require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/security.php';
require __DIR__ . '/../src/materials.php';

ini_set('display_errors', '0');   // never leak error details into the response
date_default_timezone_set('Asia/Karachi');

function respond(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function read_json(): array
{
    $data = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($data)) {
        respond(400, ['error' => 'The request body must be valid JSON.']);
    }
    return $data;
}

try {
    start_session();
    $me = $_SESSION['owner'];
    $method = $_SERVER['REQUEST_METHOD'];
    $hasId = isset($_GET['id']);
    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $action = $_GET['action'] ?? '';

    if (!in_array($method, ['GET', 'POST', 'PUT', 'DELETE'], true)) {
        header('Allow: GET, POST, PUT, DELETE');
        respond(405, ['error' => 'Method not allowed.']);
    }
    if ($method !== 'GET' && !csrf_is_valid()) {
        respond(403, ['error' => 'Your session has expired. Reload the page and try again.']);
    }

    if ($method === 'GET' && !$hasId) {
        respond(200, [
            'materials' => list_materials($_GET, $me),
            'courses' => db()->query('SELECT DISTINCT course FROM materials ORDER BY course')->fetchAll(PDO::FETCH_COLUMN),
            'summary' => board_summary(),
        ]);
    }

    $creating = $method === 'POST' && $action === '' && !$hasId;
    $row = null;
    if (!$creating) {   // every other request needs an existing record
        $row = $id ? find_material($id, $me) : null;
        if (!$row) {
            respond(404, ['error' => 'That material no longer exists.']);
        }
    }

    if ($method === 'GET') {
        respond(200, ['material' => present($row, $me)]);
    }

    if ($method === 'POST' && !$creating) {
        if ($action !== 'helpful') {
            respond(400, ['error' => 'Unknown action.']);
        }
        $del = db()->prepare('DELETE FROM helpful_votes WHERE material_id = ? AND voter = ?');
        $del->execute([$id, $me]);
        if ($del->rowCount() === 0) {
            db()->prepare('INSERT OR IGNORE INTO helpful_votes (material_id, voter) VALUES (?, ?)')->execute([$id, $me]);
        }
        respond(200, ['material' => present(find_material($id, $me), $me), 'summary' => board_summary()]);
    }

    // Ownership check for update and delete.
    if ($row && !hash_equals($row['owner'], $me)) {
        respond(403, ['error' => 'You can only change materials you shared in this session.']);
    }

    if ($method === 'DELETE') {
        db()->prepare('DELETE FROM materials WHERE id = ? AND owner = ?')->execute([$id, $me]);
        respond(200, ['deleted' => $id]);
    }

    [$v, $errors] = validate_material(read_json());
    if ($errors) {
        respond(422, ['error' => 'Please fix the highlighted fields.', 'fields' => $errors]);
    }
    $values = [$v['title'], $v['course'], $v['type'], $v['week'], $v['url'], $v['author'], $v['desc']];
    try {
        if ($creating) {
            db()->prepare(
                'INSERT INTO materials (title, course, type, week, url, author, description, owner, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([...$values, $me, date('Y-m-d')]);
            $id = (int) db()->lastInsertId();
        } else {
            db()->prepare(
                'UPDATE materials SET title = ?, course = ?, type = ?, week = ?, url = ?, author = ?, description = ?
                 WHERE id = ? AND owner = ?'
            )->execute([...$values, $id, $me]);
        }
    } catch (PDOException $ex) {
        if (str_contains($ex->getMessage(), 'UNIQUE')) {
            respond(409, [
                'error' => "\"{$v['title']}\" already exists for {$v['course']}.",
                'fields' => ['title' => 'Choose a different title.'],
            ]);
        }
        throw $ex;
    }
    respond($creating ? 201 : 200, ['material' => present(find_material($id, $me), $me)]);
} catch (Throwable $ex) {
    error_log((string) $ex);
    respond(500, ['error' => 'Something went wrong on the server.']);
}
