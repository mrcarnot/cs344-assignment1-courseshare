<?php
declare(strict_types=1);
require __DIR__ . '/../src/db.php';
require __DIR__ . '/../src/security.php';
require __DIR__ . '/../src/materials.php';
start_session();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CourseShare – Course Material Sharing Board</title>
  <meta name="description" content="Students share and find course notes, slides, past papers and links.">
  <meta name="csrf-token" content="<?= e($_SESSION['csrf']) ?>">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <a class="skip" href="#materials">Skip to materials</a>

  <header class="site-header">
    <h1>CourseShare</h1>
    <p class="tagline">A board where students share and find course materials.</p>
    <nav aria-label="Main">
      <a href="#browse">Browse</a>
      <a href="#share">Share</a>
      <a href="#summary">Summary</a>
    </nav>
  </header>

  <main>
    <section class="intro" aria-labelledby="about-h">
      <h2 id="about-h">Who is this for?</h2>
      <p><strong>User:</strong> a university student who needs notes, slides or past papers for a course.
         <strong>Workflow:</strong> search or filter the board &rarr; open a material &rarr; share your own material using the form.</p>
    </section>

    <section id="browse" aria-labelledby="browse-h">
      <h2 id="browse-h">Browse materials</h2>
      <form id="filter-form" class="filters" role="search" aria-label="Filter materials">
        <div class="field">
          <label for="q">Search title or description</label>
          <input type="search" id="q" name="q" placeholder="e.g. recursion">
        </div>
        <div class="field">
          <label for="f-course">Course</label>
          <select id="f-course" name="course"><option value="">All courses</option></select>
        </div>
        <div class="field">
          <label for="f-type">Type</label>
          <select id="f-type" name="type">
            <option value="">All types</option>
            <option>Notes</option><option>Slides</option><option>Past paper</option><option>Link</option>
          </select>
        </div>
        <div class="field">
          <label for="f-sort">Sort by</label>
          <select id="f-sort" name="sort">
            <option value="newest">Newest first</option>
            <option value="helpful">Most helpful</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <button type="reset" class="secondary" id="reset-btn">Clear filters</button>
      </form>
      <noscript>
        <p>JavaScript is off, so this is a read-only list.</p>
        <ul>
          <?php foreach (list_materials([], $_SESSION['owner']) as $m): ?>
            <li><?= e($m['title']) ?> (<?= e($m['course']) ?>), shared by <?= e($m['author']) ?></li>
          <?php endforeach; ?>
        </ul>
      </noscript>
      <div id="load-state" class="state" role="status"></div>
      <p id="result-count" role="status" aria-live="polite"></p>
      <ul id="materials" class="cards"></ul>
      <p id="empty" class="empty" hidden>No materials match your filters. Try clearing them or share one below.</p>
    </section>

    <section id="share" aria-labelledby="share-h">
      <h2 id="share-h">Share a material</h2>
      <p><small>Fields marked * are required. You can edit or delete what you share from this browser for 24 hours.</small></p>
      <form id="share-form">
        <div class="grid">
          <div class="field">
            <label for="title">Title <span aria-hidden="true">*</span></label>
            <input type="text" id="title" name="title" required minlength="5" maxlength="80">
          </div>
          <div class="field">
            <label for="course">Course code <span aria-hidden="true">*</span></label>
            <input type="text" id="course" name="course" required pattern="[A-Za-z]{2,4}[ \-]?[0-9]{3}"
                   placeholder="e.g. CS344" title="2–4 letters followed by 3 digits, e.g. CS344">
          </div>
          <div class="field">
            <label for="type">Type <span aria-hidden="true">*</span></label>
            <select id="type" name="type" required>
              <option value="">Choose…</option>
              <option>Notes</option><option>Slides</option><option>Past paper</option><option>Link</option>
            </select>
          </div>
          <div class="field">
            <label for="week">Week (1–16)</label>
            <input type="number" id="week" name="week" min="1" max="16" step="1">
          </div>
          <div class="field">
            <label for="url">Link to material <span aria-hidden="true">*</span></label>
            <input type="url" id="url" name="url" required placeholder="https://…">
          </div>
          <div class="field">
            <label for="author">Your name <span aria-hidden="true">*</span></label>
            <input type="text" id="author" name="author" required minlength="2" maxlength="40" autocomplete="name">
          </div>
        </div>
        <div class="field">
          <label for="desc">Short description</label>
          <textarea id="desc" name="desc" rows="3" maxlength="200"></textarea>
          <small id="desc-count">0 / 200</small>
        </div>
        <p id="form-msg" role="alert"></p>
        <div class="form-actions">
          <button type="submit" id="submit-btn">Share material</button>
          <button type="button" class="secondary" id="cancel-btn" hidden>Cancel editing</button>
        </div>
      </form>
    </section>

    <section id="summary" aria-labelledby="sum-h">
      <h2 id="sum-h">Board summary</h2>
      <dl class="stats" id="stats"></dl>
    </section>
  </main>

  <footer>
    <p>CS344 Web Engineering – Assignment 2 · Idea #37 · PHP, PDO, SQLite and Fetch.</p>
  </footer>
  <script src="app.js"></script>
</body>
</html>
