import express from 'express';
import { validateEnrollment } from './validation.js';

export function createApp(repository) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await repository.health();
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  app.get('/api/courses', async (_req, res) => {
    res.json(await repository.listCourses());
  });

  app.post('/api/enrollments', async (req, res) => {
    const { value, error } = validateEnrollment(req.body);
    if (error) return res.status(400).json({ message: error });
    try {
      res.status(201).json(await repository.enroll(value));
    } catch (error) {
      if (error.code === '23503') return res.status(404).json({ message: 'ไม่พบคอร์สเรียนที่เลือก' });
      if (error.code === '23505' && error.constraint === 'enrollments_course_id_email_key') {
        return res.status(409).json({ message: 'อีเมลนี้ลงทะเบียนคอร์สนี้แล้ว' });
      }
      throw error;
    }
  });

  app.use((_req, res) => res.status(404).json({ message: 'ไม่พบข้อมูลที่ร้องขอ' }));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'ข้อมูล JSON ไม่ถูกต้อง' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'ข้อมูลมีขนาดใหญ่เกินไป' });
    console.error('Request failed:', error.message);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง' });
  });
  return app;
}
