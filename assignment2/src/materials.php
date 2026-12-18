<?php
declare(strict_types=1);

const TYPES = ['Notes', 'Slides', 'Past paper', 'Link'];

function text_length(string $s): int
{
    return (int) preg_match_all('/./us', $s);
}

/** Server-side validation. Returns [clean values, errors by field]. */
function validate_material(array $in): array
{
    $str = static fn(string $k): string => is_string($in[$k] ?? null) ? trim($in[$k]) : '';
    $errors = [];
    $title = $str('title');
    $course = strtoupper((string) preg_replace('/[\s-]/', '', $str('course')));
    $type = $str('type');
    $url = $str('url');
    $author = $str('author');
    $desc = $str('desc');
    $week = $in['week'] ?? null;

    if (text_length($title) < 5 || text_length($title) > 80) {
        $errors['title'] = 'Title must be 5 to 80 characters.';
    }
    if (!preg_match('/^[A-Z]{2,4}[0-9]{3}$/D', $course)) {
        $errors['course'] = 'Course code must be 2 to 4 letters and 3 digits, e.g. CS344.';
    }
    if (!in_array($type, TYPES, true)) {
        $errors['type'] = 'Choose a type from the list.';
    }
    if ($week === null || $week === '') {
        $week = null;
    } else {
        $week = filter_var($week, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 16]]);
        if ($week === false) {
            $errors['week'] = 'Week must be a whole number from 1 to 16.';
        }
    }
    if (strlen($url) > 500 || !preg_match('#^https?://#i', $url) || !filter_var($url, FILTER_VALIDATE_URL)) {
        $errors['url'] = 'Enter a full http:// or https:// link.';
    }
    if (text_length($author) < 2 || text_length($author) > 40) {
        $errors['author'] = 'Name must be 2 to 40 characters.';
    }
    if (text_length($desc) > 200) {
        $errors['desc'] = 'Description can be at most 200 characters.';
    }
    return [compact('title', 'course', 'type', 'week', 'url', 'author', 'desc'), $errors];
}

/** Turns a database row into the JSON record. The owner id is never sent to the browser. */
function present(array $row, string $me): array
{
    return [
        'id' => (int) $row['id'],
        'title' => $row['title'],
        'course' => $row['course'],
        'type' => $row['type'],
        'week' => $row['week'] === null ? null : (int) $row['week'],
        'url' => $row['url'],
        'author' => $row['author'],
        'desc' => $row['description'],
        'created' => $row['created_at'],
        'helpful' => (int) $row['helpful'],
        'marked' => (bool) $row['marked'],
        'mine' => hash_equals($row['owner'], $me),
    ];
}

const SELECT_MATERIAL = 'SELECT m.*,
    m.base_helpful + (SELECT COUNT(*) FROM helpful_votes v WHERE v.material_id = m.id) AS helpful,
    EXISTS (SELECT 1 FROM helpful_votes v WHERE v.material_id = m.id AND v.voter = ?) AS marked
    FROM materials m';

function find_material(int $id, string $me): ?array
{
    $st = db()->prepare(SELECT_MATERIAL . ' WHERE m.id = ?');
    $st->execute([$me, $id]);
    return $st->fetch() ?: null;
}

function list_materials(array $filter, string $me): array
{
    $get = static fn(string $k): string => is_string($filter[$k] ?? null) ? trim($filter[$k]) : '';
    $where = [];
    $params = [$me];
    if ($get('q') !== '') {
        $where[] = "(m.title LIKE ? ESCAPE '\\' OR m.description LIKE ? ESCAPE '\\')";
        $like = '%' . addcslashes($get('q'), '%_\\') . '%';
        array_push($params, $like, $like);
    }
    foreach (['course', 'type'] as $field) {
        if ($get($field) !== '') {
            $where[] = "m.$field = ?";   // column name comes from the fixed list above
            $params[] = $get($field);
        }
    }
    // ORDER BY cannot be a parameter, so only these fixed strings are ever used.
    $order = match ($get('sort')) {
        'helpful' => 'helpful DESC, m.id DESC',
        'title' => 'm.title ASC',
        default => 'm.created_at DESC, m.id DESC',
    };
    $sql = SELECT_MATERIAL . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . " ORDER BY $order";
    $st = db()->prepare($sql);
    $st->execute($params);
    return array_map(static fn(array $r): array => present($r, $me), $st->fetchAll());
}

function board_summary(): array
{
    $totals = db()->query(
        'SELECT COUNT(*) AS total, COUNT(DISTINCT course) AS courses,
                COALESCE(SUM(base_helpful), 0) + (SELECT COUNT(*) FROM helpful_votes) AS votes
         FROM materials'
    )->fetch();
    $top = db()->query(
        'SELECT course, COUNT(*) AS n FROM materials GROUP BY course ORDER BY n DESC, course LIMIT 1'
    )->fetch();
    return [
        'total' => (int) $totals['total'],
        'courses' => (int) $totals['courses'],
        'average' => $totals['total'] ? round($totals['votes'] / $totals['total'], 1) : 0,
        'top' => $top ? "{$top['course']} ({$top['n']})" : '—',
    ];
}
