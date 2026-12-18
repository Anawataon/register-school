import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import * as api from './api.js';

vi.mock('./api.js', () => ({ getCourses: vi.fn(), enroll: vi.fn() }));
const courses = [
  { id: 1, code: 'PRG101', title: 'พื้นฐานการเขียนโปรแกรม', description: 'เรียนรู้แนวคิด', category: 'การเขียนโปรแกรม', durationHours: 12, color: 'green' },
  { id: 2, code: 'WEB101', title: 'พัฒนาเว็บไซต์เบื้องต้น', description: 'สร้างเว็บด้วย HTML', category: 'การพัฒนาเว็บ', durationHours: 16, color: 'blue' },
];

beforeEach(() => {
  vi.resetAllMocks();
  api.getCourses.mockResolvedValue(courses);
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});

async function openEnrollment() {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: `ลงทะเบียน ${courses[0].title}` }));
  return screen.getByRole('dialog');
}

describe('course catalog', () => {
  it('lists every course and filters by keywords', async () => {
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('กำลังโหลด');
    expect(await screen.findByRole('heading', { name: courses[0].title })).toBeVisible();
    expect(screen.getByRole('heading', { name: courses[1].title })).toBeVisible();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'HTML' } });
    expect(screen.queryByRole('heading', { name: courses[0].title })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: courses[1].title })).toBeVisible();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'xyzzz' } });
    expect(screen.getByText('ไม่พบคอร์สเรียน')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'ล้างคำค้นหา' }));
    expect(screen.getByRole('heading', { name: courses[0].title })).toBeVisible();
  });

  it('supports retry after loading fails', async () => {
    api.getCourses.mockRejectedValueOnce(new Error('failed'));
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('ไม่สามารถโหลด');
    fireEvent.click(screen.getByRole('button', { name: 'ลองใหม่' }));
    expect(await screen.findByRole('heading', { name: courses[0].title })).toBeVisible();
  });
});

describe('enrollment', () => {
  it('validates required name and email before calling API', async () => {
    const modal = await openEnrollment();
    fireEvent.change(within(modal).getByLabelText('อีเมล'), { target: { value: 'invalid' } });
    fireEvent.click(within(modal).getByRole('button', { name: 'ยืนยันการลงทะเบียน' }));
    expect(within(modal).getByText('กรุณากรอกชื่อ-นามสกุลไม่เกิน 120 ตัวอักษร')).toBeVisible();
    expect(within(modal).getByText('กรุณากรอกอีเมลที่ถูกต้อง')).toBeVisible();
    expect(api.enroll).not.toHaveBeenCalled();
  });

  it('submits chosen course and shows confirmation', async () => {
    api.enroll.mockResolvedValue({ id: 'confirmation-123', fullName: 'สมชาย ใจดี', email: 'student@example.com' });
    const modal = await openEnrollment();
    fireEvent.change(within(modal).getByLabelText('ชื่อ-นามสกุล'), { target: { value: 'สมชาย ใจดี' } });
    fireEvent.change(within(modal).getByLabelText('อีเมล'), { target: { value: 'student@example.com' } });
    fireEvent.click(within(modal).getByRole('button', { name: 'ยืนยันการลงทะเบียน' }));
    expect(await within(modal).findByText('confirmation-123')).toBeVisible();
    expect(api.enroll).toHaveBeenCalledWith(1, { fullName: 'สมชาย ใจดี', email: 'student@example.com' });
    fireEvent.click(within(modal).getByRole('button', { name: 'กลับไปที่คอร์สเรียน' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows API duplicate error and allows retry', async () => {
    api.enroll.mockRejectedValueOnce(Object.assign(new Error('อีเมลนี้ลงทะเบียนคอร์สนี้แล้ว'), { status: 409 }));
    const modal = await openEnrollment();
    fireEvent.change(within(modal).getByLabelText('ชื่อ-นามสกุล'), { target: { value: 'สมชาย ใจดี' } });
    fireEvent.change(within(modal).getByLabelText('อีเมล'), { target: { value: 'student@example.com' } });
    fireEvent.click(within(modal).getByRole('button', { name: 'ยืนยันการลงทะเบียน' }));
    expect(await within(modal).findByRole('alert')).toHaveTextContent('อีเมลนี้ลงทะเบียนคอร์สนี้แล้ว');
    expect(within(modal).getByRole('button', { name: 'ยืนยันการลงทะเบียน' })).toBeEnabled();
    expect(within(modal).getByLabelText('อีเมล')).toHaveValue('student@example.com');
  });
});
