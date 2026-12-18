<?php
declare(strict_types=1);

function db_path(): string
{
    return getenv('DB_PATH') ?: __DIR__ . '/../data/courseshare.sqlite';
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dir = dirname(db_path());
        if (!is_dir($dir)) {
            mkdir($dir, 0777, true);
        }
        $pdo = new PDO('sqlite:' . db_path(), null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec('PRAGMA foreign_keys = ON');
        $pdo->exec(file_get_contents(__DIR__ . '/../db/schema.sql'));
    }
    return $pdo;
}
