export function validateEnrollment(input) {
  const courseId = input?.courseId;
  const fullName = typeof input?.fullName === 'string' ? input.fullName.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';

  if (!Number.isInteger(courseId) || courseId < 1 || courseId > 2147483647) {
    return { error: 'กรุณาเลือกคอร์สเรียนที่ถูกต้อง' };
  }
  if (!fullName || fullName.length > 120) {
    return { error: 'กรุณากรอกชื่อ-นามสกุลไม่เกิน 120 ตัวอักษร' };
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'กรุณากรอกอีเมลที่ถูกต้อง' };
  }
  return { value: { courseId, fullName, email } };
}
