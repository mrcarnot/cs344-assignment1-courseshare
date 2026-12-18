<?php
// Creates the database and inserts the Assignment 1 sample records.
// Usage: php -d extension=pdo_sqlite db/seed.php [--reset]
declare(strict_types=1);
require __DIR__ . '/../src/db.php';

if (in_array('--reset', $argv, true) && is_file(db_path())) {
    unlink(db_path());
}
$pdo = db();
if ((int) $pdo->query('SELECT COUNT(*) FROM materials')->fetchColumn() > 0) {
    echo "Database already has records. Use --reset to start again.\n";
    exit;
}
$rows = [
    ['Week 3 HTML Forms Notes', 'CS344', 'Notes', 3, 'https://example.com/cs344-forms', 'Ayesha', 'Summary of form elements and validation attributes.', 7, '2026-10-02'],
    ['CSS Flexbox vs Grid Slides', 'CS344', 'Slides', 4, 'https://example.com/cs344-layout', 'Bilal', 'Lecture slides with layout diagrams.', 5, '2026-10-09'],
    ['Data Structures Midterm 2025', 'CS201', 'Past paper', 8, 'https://example.com/cs201-mid', 'Hamza', 'Last year midterm with my own solutions.', 12, '2026-10-11'],
    ['Linear Algebra Cheat Sheet', 'MT210', 'Notes', 6, 'https://example.com/mt210-sheet', 'Sana', 'One-page formula sheet for eigenvalues and matrices.', 9, '2026-10-05'],
    ['Recursion Visualiser (link)', 'CS201', 'Link', 5, 'https://example.com/recursion-vis', 'Usman', 'Interactive site to step through recursive calls.', 3, '2026-10-14'],
    ['Operating Systems Scheduling Slides', 'CS310', 'Slides', 7, 'https://example.com/cs310-sched', 'Fatima', 'FCFS, SJF and Round Robin worked examples.', 6, '2026-10-16'],
    ['Database Normalisation Notes', 'CS320', 'Notes', 9, 'https://example.com/cs320-norm', 'Zain', '1NF to BCNF with examples.', 4, '2026-10-18'],
];
$insert = $pdo->prepare(
    "INSERT INTO materials (title, course, type, week, url, author, description, base_helpful, created_at, owner)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed')"
);
foreach ($rows as $row) {
    $insert->execute($row);
}
echo 'Seeded ' . count($rows) . " materials.\n";
