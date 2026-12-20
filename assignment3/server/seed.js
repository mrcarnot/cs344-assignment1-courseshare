// Creates two demo accounts and the seven records from Assignments 1 and 2.
// "npm run seed -- --reset" empties the database first.
import './env.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { Material, User } from './models.js';

const rows = [
  ['Week 3 HTML Forms Notes', 'CS344', 'Notes', 3, 'cs344-forms', 'Ayesha', 'Summary of form elements and validation attributes.', 7, '2026-10-02'],
  ['CSS Flexbox vs Grid Slides', 'CS344', 'Slides', 4, 'cs344-layout', 'Bilal', 'Lecture slides with layout diagrams.', 5, '2026-10-09'],
  ['Data Structures Midterm 2025', 'CS201', 'Past paper', 8, 'cs201-mid', 'Hamza', 'Last year midterm with my own solutions.', 12, '2026-10-11'],
  ['Linear Algebra Cheat Sheet', 'MT210', 'Notes', 6, 'mt210-sheet', 'Sana', 'One-page formula sheet for eigenvalues and matrices.', 9, '2026-10-05'],
  ['Recursion Visualiser (link)', 'CS201', 'Link', 5, 'recursion-vis', 'Usman', 'Interactive site to step through recursive calls.', 3, '2026-10-14'],
  ['Operating Systems Scheduling Slides', 'CS310', 'Slides', 7, 'cs310-sched', 'Fatima', 'FCFS, SJF and Round Robin worked examples.', 6, '2026-10-16'],
  ['Database Normalisation Notes', 'CS320', 'Notes', 9, 'cs320-norm', 'Zain', '1NF to BCNF with examples.', 4, '2026-10-18'],
];

export async function seed(password) {
  if (!password || password.length < 8) throw new Error('Set SEED_PASSWORD (8 or more characters) in .env.');
  await Promise.all([User.init(), Material.init()]);   // make sure unique indexes exist
  if (await User.exists({})) return false;
  const passwordHash = await bcrypt.hash(password, 12);
  const [admin] = await User.create([
    { name: 'Board Admin', email: 'admin@example.com', passwordHash, role: 'admin' },
    { name: 'Demo Student', email: 'student@example.com', passwordHash },
  ]);
  await Material.create(rows.map(([title, course, type, week, slug, author, desc, baseHelpful, created]) =>
    ({ title, course, type, week, url: `https://example.com/${slug}`, author, desc, baseHelpful, created, owner: admin._id })));
  return true;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  if (process.argv.includes('--reset')) await mongoose.connection.dropDatabase();
  console.log(await seed(process.env.SEED_PASSWORD) ? 'Seeded 2 accounts and 7 materials.' : 'Already seeded. Use: npm run seed -- --reset');
  await mongoose.disconnect();
}
