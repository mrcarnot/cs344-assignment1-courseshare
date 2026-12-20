import { Router } from 'express';
import mongoose from 'mongoose';
import { Material, User } from './models.js';
import { HttpError, requireUser } from './auth.js';

const text = v => (typeof v === 'string' ? v.trim() : '');
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (ids, id) => ids.some(x => String(x) === String(id));

/** The record sent to the browser. Owner and voter ids stay on the server. */
function present(m, user) {
  return {
    id: String(m._id), title: m.title, course: m.course, type: m.type, week: m.week,
    url: m.url, author: m.author, desc: m.desc, created: m.created,
    helpful: m.baseHelpful + m.helpfulBy.length,
    marked: !!user && has(m.helpfulBy, user._id),
    saved: !!user && has(user.bookmarks, m._id),
    canEdit: !!user && (user.role === 'admin' || String(m.owner) === String(user._id)),
  };
}

/** Only these fields can be set by a client. */
function input(body) {
  return {
    title: text(body.title),
    course: text(body.course).replace(/[\s-]/g, '').toUpperCase(),
    type: text(body.type),
    week: body.week === '' || body.week == null ? null : Number(body.week),
    url: text(body.url),
    desc: text(body.desc),
  };
}

async function summary() {
  const all = await Material.find({}, 'course baseHelpful helpfulBy').lean();
  const perCourse = {};
  let votes = 0;
  for (const m of all) {
    perCourse[m.course] = (perCourse[m.course] || 0) + 1;
    votes += m.baseHelpful + m.helpfulBy.length;
  }
  const top = Object.entries(perCourse).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return {
    total: all.length,
    courses: Object.keys(perCourse).length,
    average: all.length ? Math.round((votes / all.length) * 10) / 10 : 0,
    top: top ? `${top[0]} (${top[1]})` : '—',
  };
}

async function find(req) {
  const material = mongoose.isValidObjectId(req.params.id) && await Material.findById(req.params.id);
  if (!material) throw new HttpError(404, 'That material no longer exists.');
  return material;
}

async function findOwned(req) {
  const material = await find(req);
  if (req.user.role !== 'admin' && String(material.owner) !== String(req.user._id)) {
    throw new HttpError(403, 'You can only change materials you shared.');
  }
  return material;
}

export const materialRoutes = Router();

materialRoutes.get('/', async (req, res) => {
  const filter = {};
  const q = text(req.query.q);
  if (q) {
    const like = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: like }, { desc: like }];
  }
  if (text(req.query.course)) filter.course = text(req.query.course);
  if (text(req.query.type)) filter.type = text(req.query.type);
  if (req.query.saved === '1') {
    if (!req.user) throw new HttpError(401, 'Sign in to see your saved materials.');
    filter._id = { $in: req.user.bookmarks };
  }
  const items = (await Material.find(filter).sort({ created: -1, _id: -1 }).lean()).map(m => present(m, req.user));
  if (req.query.sort === 'helpful') items.sort((a, b) => b.helpful - a.helpful);
  if (req.query.sort === 'title') items.sort((a, b) => a.title.localeCompare(b.title));
  res.json({ materials: items, courses: (await Material.distinct('course')).sort(), summary: await summary() });
});

materialRoutes.get('/:id', async (req, res) => {
  res.json({ material: present(await find(req), req.user) });
});

materialRoutes.post('/', requireUser, async (req, res) => {
  const material = await Material.create({ ...input(req.body), author: req.user.name, owner: req.user._id });
  res.status(201).location(`/api/materials/${material._id}`).json({ material: present(material, req.user) });
});

materialRoutes.put('/:id', requireUser, async (req, res) => {
  const material = await findOwned(req);
  material.set(input(req.body));
  await material.save();
  res.json({ material: present(material, req.user) });
});

materialRoutes.delete('/:id', requireUser, async (req, res) => {
  const material = await findOwned(req);
  await material.deleteOne();
  await User.updateMany({}, { $pull: { bookmarks: material._id } });
  res.status(204).end();
});

// Helpful votes and bookmarks: PUT switches on, DELETE switches off.
for (const [method, operator] of [['put', '$addToSet'], ['delete', '$pull']]) {
  materialRoutes[method]('/:id/helpful', requireUser, async (req, res) => {
    const { _id } = await find(req);
    const material = await Material.findByIdAndUpdate(_id, { [operator]: { helpfulBy: req.user._id } }, { returnDocument: 'after' });
    res.json({ material: present(material, req.user), summary: await summary() });
  });

  materialRoutes[method]('/:id/bookmark', requireUser, async (req, res) => {
    const material = await find(req);
    const user = await User.findByIdAndUpdate(req.user._id, { [operator]: { bookmarks: material._id } }, { returnDocument: 'after' });
    res.json({ material: present(material, user) });
  });
}
