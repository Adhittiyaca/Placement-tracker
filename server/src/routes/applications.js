const express = require('express');
const mongoose = require('mongoose');
const Application = require('../models/Application');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const ACTIVE = ['Applied', 'Assessment', 'Interview'];
const DAY = 24 * 60 * 60 * 1000;

const validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application id' });
  }
  next();
};

// GET /api/applications?status=Applied&q=google&sort=deadline
router.get('/', wrap(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ company: rx }, { role: rx }];
  }
  const docs = await Application.find(filter).sort({ createdAt: -1 });
  if (req.query.sort === 'deadline') {
    // nearest deadline first; applications without a deadline go last
    const key = (d) => (d.deadline ? d.deadline.getTime() : Number.MAX_SAFE_INTEGER);
    docs.sort((a, b) => key(a) - key(b));
  }
  res.json(docs);
}));

// GET /api/applications/stats
router.get('/stats', wrap(async (req, res) => {
  const rows = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const stats = Object.fromEntries(Application.STATUSES.map((s) => [s, 0]));
  rows.forEach((r) => (stats[r._id] = r.count));

  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const inAWeek = new Date(startOfToday.getTime() + 7 * DAY);
  const [overdue, dueSoon] = await Promise.all([
    Application.countDocuments({ status: { $in: ACTIVE }, deadline: { $lt: startOfToday } }),
    Application.countDocuments({ status: { $in: ACTIVE }, deadline: { $gte: startOfToday, $lte: inAWeek } }),
  ]);
  res.json({ total: Object.values(stats).reduce((a, b) => a + b, 0), ...stats, overdue, dueSoon });
}));

router.post('/', wrap(async (req, res) => {
  const { company, role, status, appliedOn, deadline, link, notes } = req.body;
  res.status(201).json(await Application.create({ company, role, status, appliedOn, deadline, link, notes }));
}));

router.put('/:id', validateId, wrap(async (req, res) => {
  const { company, role, status, appliedOn, deadline, link, notes } = req.body;
  const doc = await Application.findByIdAndUpdate(
    req.params.id,
    { company, role, status, appliedOn, deadline, link, notes },
    { new: true, runValidators: true, omitUndefined: true }
  );
  if (!doc) return res.status(404).json({ error: 'Application not found' });
  res.json(doc);
}));

router.delete('/:id', validateId, wrap(async (req, res) => {
  const doc = await Application.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Application not found' });
  res.json({ message: 'Deleted' });
}));

module.exports = router;
