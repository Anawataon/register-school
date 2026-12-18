import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const courseTitle = 'พื้นฐานการเขียนโปรแกรม';

async function openForm(page) {
  await page.goto('/');
  await page.getByRole('button', { name: `ลงทะเบียน ${courseTitle}` }).click();
  return page.getByRole('dialog');
}

test('shows all courses and supports search and empty state', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'คอร์สเรียนทั้งหมด' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(6);
  await page.getByRole('searchbox').fill('SQL');
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'พื้นฐานฐานข้อมูลและ SQL' })).toBeVisible();
  await page.getByRole('searchbox').fill('no-results-123');
  await expect(page.getByText('ไม่พบคอร์สเรียน')).toBeVisible();
  await page.getByRole('button', { name: 'ล้างคำค้นหา' }).click();
  await expect(page.getByRole('article')).toHaveCount(6);
});

test('validates enrollment and shows a persisted confirmation', async ({ page }) => {
  let dialog = await openForm(page);
  await dialog.getByRole('button', { name: 'ยืนยันการลงทะเบียน' }).click();
  await expect(dialog.getByText('กรุณากรอกชื่อ-นามสกุลไม่เกิน 120 ตัวอักษร')).toBeVisible();
  await expect(dialog.getByText('กรุณากรอกอีเมลที่ถูกต้อง')).toBeVisible();
  const email = `ui-${randomUUID()}@example.test`;
  await dialog.getByLabel('ชื่อ-นามสกุล').fill('นักเรียน ทดสอบ');
  await dialog.getByLabel('อีเมล').fill(email);
  await dialog.getByRole('button', { name: 'ยืนยันการลงทะเบียน' }).click();
  await expect(dialog.getByRole('heading', { name: 'ลงทะเบียนสำเร็จ!' })).toBeVisible();
  await expect(dialog.getByText('หมายเลขยืนยัน')).toBeVisible();
  await expect(dialog.getByText(email)).toBeVisible();
  await dialog.getByRole('button', { name: 'กลับไปที่คอร์สเรียน' }).click();
  await expect(dialog).not.toBeVisible();
  dialog = await openForm(page);
  await dialog.getByLabel('ชื่อ-นามสกุล').fill('นักเรียน ทดสอบ');
  await dialog.getByLabel('อีเมล').fill(email);
  await dialog.getByRole('button', { name: 'ยืนยันการลงทะเบียน' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('อีเมลนี้ลงทะเบียนคอร์สนี้แล้ว');
});

test('recovers from a failed catalog request', async ({ page }) => {
  await page.route('**/api/courses', route => route.abort(), { times: 1 });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('ไม่สามารถโหลดคอร์สเรียนได้');
  await page.getByRole('button', { name: 'ลองใหม่' }).click();
  await expect(page.getByRole('article')).toHaveCount(6);
});
