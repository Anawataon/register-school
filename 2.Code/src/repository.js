import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export async function initializeDatabase(pool) {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(sql);
}

export function createRepository(pool) {
  return {
    async health() {
      await pool.query('SELECT 1');
    },
    async listCourses() {
      const { rows } = await pool.query(`
        SELECT id, code, title, description, category, duration_hours AS "durationHours", color
        FROM courses ORDER BY id
      `);
      return rows;
    },
    async enroll({ courseId, fullName, email }) {
      // A single insert plus PostgreSQL's foreign key and unique constraints handles concurrent requests.
      const { rows } = await pool.query(`
        INSERT INTO enrollments (id, course_id, full_name, email)
        VALUES ($1, $2, $3, $4)
        RETURNING id, course_id AS "courseId", full_name AS "fullName", email, created_at AS "createdAt"
      `, [randomUUID(), courseId, fullName, email]);
      return rows[0];
    },
  };
}
