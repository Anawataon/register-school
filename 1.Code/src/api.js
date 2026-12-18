async function request(path, options) {
  const response = await fetch(`/api${path}`, options);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่');
    error.status = response.status;
    throw error;
  }
  return data;
}

export function getCourses(signal) {
  return request('/courses', { signal });
}

export function enroll(courseId, student) {
  return request('/enrollments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ courseId, ...student }),
  });
}
