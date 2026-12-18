import assert from 'node:assert/strict';
import test from 'node:test';
import { validateEnrollment } from '../src/validation.js';

const input = { courseId: 1, fullName: ' สมชาย ใจดี ', email: ' Student@Example.COM ' };

test('normalizes valid registration', () => {
  assert.deepEqual(validateEnrollment(input), { value: { courseId: 1, fullName: 'สมชาย ใจดี', email: 'student@example.com' } });
});

test('rejects invalid course ids and missing bodies', () => {
  for (const courseId of [undefined, 0, -1, 1.5, '1', 2147483648]) {
    assert.ok(validateEnrollment({ ...input, courseId }).error);
  }
  assert.ok(validateEnrollment(null).error);
});

test('rejects missing, invalid and oversized name or email', () => {
  for (const fullName of ['', '   ', 123, 'a'.repeat(121)]) {
    assert.ok(validateEnrollment({ ...input, fullName }).error);
  }
  for (const email of ['', 'invalid', 'x@y', 'a b@example.com', `${'a'.repeat(255)}@example.com`]) {
    assert.ok(validateEnrollment({ ...input, email }).error);
  }
});
