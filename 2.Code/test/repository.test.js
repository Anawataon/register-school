import assert from 'node:assert/strict';
import test from 'node:test';
import { createRepository } from '../src/repository.js';

test('queries all courses in deterministic order', async () => {
  const courses = [{ id: 1, title: 'React' }];
  const repository = createRepository({ query: async sql => {
    assert.match(sql, /FROM courses ORDER BY id/);
    return { rows: courses };
  } });
  assert.deepEqual(await repository.listCourses(), courses);
});

test('uses parameter binding for insert and returns persisted confirmation', async () => {
  const input = { courseId: 2, fullName: "O'Connor", email: 'test@example.com' };
  const repository = createRepository({ query: async (sql, parameters) => {
    assert.match(sql, /VALUES \(\$1, \$2, \$3, \$4\)/);
    assert.deepEqual(parameters.slice(1), [input.courseId, input.fullName, input.email]);
    assert.match(parameters[0], /^[\da-f-]{36}$/);
    return { rows: [{ id: parameters[0], ...input }] };
  } });
  const result = await repository.enroll(input);
  assert.equal(result.fullName, input.fullName);
  assert.ok(result.id);
});
