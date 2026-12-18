import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

function student() {
  return { fullName: 'สมชาย ทดสอบ', email: `api-${randomUUID()}@example.test` };
}

async function courseIds(request) {
  const response = await request.get('/api/courses');
  expect(response.ok()).toBeTruthy();
  return (await response.json()).map(course => course.id);
}

test('health and course catalog return complete data', async ({ request }) => {
  const health = await request.get('/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });
  const response = await request.get('/api/courses');
  expect(response.status()).toBe(200);
  const courses = await response.json();
  expect(courses.length).toBeGreaterThanOrEqual(6);
  for (const course of courses) {
    expect(course).toEqual(expect.objectContaining({ id: expect.any(Number), code: expect.any(String), title: expect.any(String), description: expect.any(String), category: expect.any(String), durationHours: expect.any(Number), color: expect.any(String) }));
    expect(course.durationHours).toBeGreaterThan(0);
  }
  expect(new Set(courses.map(course => course.id)).size).toBe(courses.length);
});

test('enrollment persists and email duplicates are rejected per course', async ({ request }) => {
  const [courseId, other] = await courseIds(request);
  const data = { courseId, ...student() };
  const created = await request.post('/api/enrollments', { data });
  expect(created.status()).toBe(201);
  expect(await created.json()).toEqual(expect.objectContaining({ id: expect.any(String), createdAt: expect.any(String), ...data }));
  const duplicate = await request.post('/api/enrollments', { data: { ...data, email: data.email.toUpperCase() } });
  expect(duplicate.status()).toBe(409);
  const another = await request.post('/api/enrollments', { data: { ...data, courseId: other } });
  expect(another.status()).toBe(201);
});

test('invalid enrollment and nonexistent courses are rejected', async ({ request }) => {
  const [courseId] = await courseIds(request);
  const data = { courseId, ...student() };
  for (const invalid of [{ ...data, fullName: '' }, { ...data, email: 'invalid' }, { ...data, courseId: '1' }]) {
    expect((await request.post('/api/enrollments', { data: invalid })).status()).toBe(400);
  }
  expect((await request.post('/api/enrollments', { data: { ...data, courseId: 2147483647 } })).status()).toBe(404);
});

test('concurrent enrollment requests produce exactly one registration', async ({ request }) => {
  const [courseId] = await courseIds(request);
  const data = { courseId, ...student() };
  const responses = await Promise.all([request.post('/api/enrollments', { data }), request.post('/api/enrollments', { data })]);
  expect(responses.map(response => response.status()).sort()).toEqual([201, 409]);
});
