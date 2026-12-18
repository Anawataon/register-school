import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock3, Code2, Database, Globe2, GraduationCap, LayoutGrid, PenTool, Search, X } from 'lucide-react';
import { enroll, getCourses } from './api.js';

const categoryIcons = {
  'การเขียนโปรแกรม': Code2,
  'ข้อมูลและฐานข้อมูล': Database,
  'การออกแบบ': PenTool,
  'การพัฒนาเว็บ': Globe2,
};

function CourseCard({ course, onEnroll }) {
  const Icon = categoryIcons[course.category] || BookOpen;
  return (
    <article className="course-card">
      <div className={`course-art tone-${course.color}`}>
        <span className="course-code">{course.code}</span>
        <Icon aria-hidden="true" size={48} strokeWidth={1.5} />
      </div>
      <div className="course-content">
        <span className="category">{course.category}</span>
        <h2>{course.title}</h2>
        <p>{course.description}</p>
        <div className="course-meta"><Clock3 size={16} aria-hidden="true" /> {course.durationHours} ชั่วโมง</div>
        <button className="enroll-button" onClick={() => onEnroll(course)} aria-label={`ลงทะเบียน ${course.title}`}>
          ลงทะเบียนเรียน <ArrowRight size={19} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

function EnrollmentDialog({ course, onClose }) {
  const dialog = useRef(null);
  const [student, setStudent] = useState({ fullName: '', email: '' });
  const [errors, setErrors] = useState({});
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function close() {
    if (!pending) onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const values = { fullName: student.fullName.trim(), email: student.email.trim() };
    const validation = {};
    if (!values.fullName || values.fullName.length > 120) validation.fullName = 'กรุณากรอกชื่อ-นามสกุลไม่เกิน 120 ตัวอักษร';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.email.length > 254) validation.email = 'กรุณากรอกอีเมลที่ถูกต้อง';
    setErrors(validation);
    if (Object.keys(validation).length) return;
    setPending(true);
    try {
      setConfirmation(await enroll(course.id, values));
    } catch (error) {
      setErrors({ form: error.status ? error.message : 'ไม่สามารถลงทะเบียนได้ กรุณาลองใหม่อีกครั้ง' });
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog ref={dialog} className="enrollment-dialog" aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); close(); }}>
      <button className="close-button" type="button" aria-label="ปิด" onClick={close} disabled={pending}><X size={23} /></button>
      {confirmation ? (
        <div className="success-content">
          <CheckCircle2 size={52} color="#237a55" aria-hidden="true" />
          <h2 id="dialog-title">ลงทะเบียนสำเร็จ!</h2>
          <p>คุณ {confirmation.fullName} ลงทะเบียนคอร์ส {course.title} เรียบร้อยแล้ว</p>
          <div className="confirmation"><span>หมายเลขยืนยัน</span><strong>{confirmation.id}</strong><span>{confirmation.email}</span></div>
          <button className="primary-button" type="button" onClick={close}>กลับไปที่คอร์สเรียน</button>
        </div>
      ) : (
        <form noValidate onSubmit={submit}>
          <span className="dialog-icon"><GraduationCap size={27} aria-hidden="true" /></span>
          <h2 id="dialog-title">ลงทะเบียนเรียน</h2>
          <p className="dialog-description">กรอกข้อมูลเพื่อยืนยันการลงทะเบียน</p>
          <div className="selected-course"><span>{course.code}</span><strong>{course.title}</strong><small>{course.durationHours} ชั่วโมง</small></div>
          <label htmlFor="fullName">ชื่อ-นามสกุล</label>
          <input id="fullName" autoComplete="name" maxLength={120} required value={student.fullName} onChange={event => setStudent({ ...student, fullName: event.target.value })} placeholder="ชื่อ นามสกุล" aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'name-error' : undefined} />
          {errors.fullName && <p className="field-error" id="name-error">{errors.fullName}</p>}
          <label htmlFor="email">อีเมล</label>
          <input id="email" type="email" autoComplete="email" maxLength={254} required value={student.email} onChange={event => setStudent({ ...student, email: event.target.value })} placeholder="name@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} />
          {errors.email && <p className="field-error" id="email-error">{errors.email}</p>}
          {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
          <button className="primary-button" disabled={pending}>{pending ? 'กำลังลงทะเบียน…' : 'ยืนยันการลงทะเบียน'}</button>
        </form>
      )}
    </dialog>
  );
}

export default function App() {
  const [courses, setCourses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    getCourses(controller.signal)
      .then(data => { if (!controller.signal.aborted) { setCourses(data); setStatus('ready'); } })
      .catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [attempt]);

  const search = query.trim().toLowerCase();
  const results = courses.filter(course => [course.title, course.code, course.category, course.description].some(value => value.toLowerCase().includes(search)));

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="/"><span className="brand-icon"><GraduationCap size={26} aria-hidden="true" /></span><span>ลงทะเบียนเรียน</span></a>
          <span className="nav-current"><LayoutGrid size={17} aria-hidden="true" /> คอร์สเรียนทั้งหมด</span>
        </div>
      </header>
      <main className="container">
        <section className="catalog-heading">
          <div><div className="eyebrow"><BookOpen size={16} aria-hidden="true" /> แคตตาล็อกคอร์สเรียน</div><h1>คอร์สเรียนทั้งหมด</h1><p>ค้นหาคอร์สที่สนใจ แล้วลงทะเบียนเพื่อเริ่มต้นเรียนรู้</p></div>
          <div className="catalog-symbol" aria-hidden="true"><GraduationCap size={78} strokeWidth={1.2} /></div>
        </section>
        <div className="toolbar">
          <h2>เลือกคอร์สเรียน <span className="count">{status === 'ready' ? `${results.length} คอร์ส` : ''}</span></h2>
          <div className="search"><Search size={20} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="ค้นหาคอร์สเรียน…" aria-label="ค้นหาคอร์สเรียน" /></div>
        </div>
        {status === 'loading' && <div className="state" role="status">กำลังโหลดคอร์สเรียน…</div>}
        {status === 'error' && <div className="state" role="alert"><p>ไม่สามารถโหลดคอร์สเรียนได้</p><button className="primary-button" onClick={() => setAttempt(attempt + 1)}>ลองใหม่</button></div>}
        {status === 'ready' && (results.length ? <div className="course-grid">{results.map(course => <CourseCard key={course.id} course={course} onEnroll={setSelected} />)}</div> : <div className="state"><Search size={32} aria-hidden="true" /><p>ไม่พบคอร์สเรียน</p>{query && <button className="text-button" onClick={() => setQuery('')}>ล้างคำค้นหา</button>}</div>)}
      </main>
      {selected && <EnrollmentDialog course={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
