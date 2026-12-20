const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');

let mongo;
beforeAll(async () => { mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri()); });
afterAll(async () => { await mongoose.disconnect(); await mongo.stop(); });
afterEach(async () => { await mongoose.connection.db.dropDatabase(); });

const sample = { company: 'Frigga Cloud', role: 'Software Developer Intern' };

test('creates an application', async () => {
  const res = await request(app).post('/api/applications').send(sample);
  expect(res.status).toBe(201);
  expect(res.body.status).toBe('Applied');
});

test('rejects missing company with 400', async () => {
  const res = await request(app).post('/api/applications').send({ role: 'Dev' });
  expect(res.status).toBe(400);
  expect(res.body.details).toContain('Company is required');
});

test('rejects invalid status', async () => {
  const res = await request(app).post('/api/applications').send({ ...sample, status: 'Nope' });
  expect(res.status).toBe(400);
});

test('lists and filters by status', async () => {
  await request(app).post('/api/applications').send(sample);
  await request(app).post('/api/applications').send({ ...sample, company: 'X', status: 'Offer' });
  const res = await request(app).get('/api/applications?status=Offer');
  expect(res.body).toHaveLength(1);
  expect(res.body[0].company).toBe('X');
});

test('updates an application', async () => {
  const { body } = await request(app).post('/api/applications').send(sample);
  const res = await request(app).put(`/api/applications/${body._id}`).send({ status: 'Interview' });
  expect(res.status).toBe(200);
  expect(res.body.status).toBe('Interview');
  expect(res.body.company).toBe('Frigga Cloud');
});

test('returns 400 for bad id and 404 for missing', async () => {
  expect((await request(app).delete('/api/applications/abc')).status).toBe(400);
  const missing = new mongoose.Types.ObjectId();
  expect((await request(app).delete(`/api/applications/${missing}`)).status).toBe(404);
});

test('deletes an application', async () => {
  const { body } = await request(app).post('/api/applications').send(sample);
  expect((await request(app).delete(`/api/applications/${body._id}`)).status).toBe(200);
  expect((await request(app).get('/api/applications')).body).toHaveLength(0);
});

test('stats counts by status', async () => {
  await request(app).post('/api/applications').send(sample);
  await request(app).post('/api/applications').send({ ...sample, status: 'Offer' });
  const res = await request(app).get('/api/applications/stats');
  expect(res.body).toMatchObject({ total: 2, Applied: 1, Offer: 1 });
});

const dayFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000).toISOString();

test('sorts by nearest deadline, no-deadline last', async () => {
  await request(app).post('/api/applications').send({ ...sample, company: 'NoDeadline' });
  await request(app).post('/api/applications').send({ ...sample, company: 'Later', deadline: dayFromNow(10) });
  await request(app).post('/api/applications').send({ ...sample, company: 'Sooner', deadline: dayFromNow(2) });
  const res = await request(app).get('/api/applications?sort=deadline');
  expect(res.body.map((a) => a.company)).toEqual(['Sooner', 'Later', 'NoDeadline']);
});

test('stats count overdue and due-soon only for active applications', async () => {
  await request(app).post('/api/applications').send({ ...sample, deadline: dayFromNow(-3) });
  await request(app).post('/api/applications').send({ ...sample, deadline: dayFromNow(3) });
  await request(app).post('/api/applications').send({ ...sample, status: 'Offer', deadline: dayFromNow(-3) });
  const res = await request(app).get('/api/applications/stats');
  expect(res.body.overdue).toBe(1);
  expect(res.body.dueSoon).toBe(1);
});

test('rejects an invalid deadline', async () => {
  const res = await request(app).post('/api/applications').send({ ...sample, deadline: 'not-a-date' });
  expect(res.status).toBe(400);
});
