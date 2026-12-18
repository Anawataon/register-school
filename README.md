# ระบบลงทะเบียนเรียน

MVP สำหรับดูรายการคอร์สและลงทะเบียนเรียน โดยใช้ React, Node.js และ PostgreSQL

## เริ่มใช้งานด้วย Docker Compose

ต้องมี Docker และ Docker Compose

```sh
docker compose -f 3.Deployment/docker-compose.yml up -d --build --wait
```

เปิด http://localhost:8080 ฐานข้อมูลจะสร้างตารางและข้อมูลคอร์สตัวอย่างเมื่อ Backend เริ่มทำงาน ข้อมูลการลงทะเบียนถูกจัดเก็บใน Docker volume `postgres-data`

หยุดระบบด้วย `docker compose -f 3.Deployment/docker-compose.yml down`

ตั้งค่าพอร์ตและรหัสผ่านฐานข้อมูลได้ด้วยไฟล์ `.env` ที่คัดลอกจาก `3.Deployment/.env.example` โดยรัน Compose จากโฟลเดอร์ `3.Deployment` (ค่ารหัสผ่านเริ่มต้นสำหรับการทดสอบภายในเครื่อง)

## ทดสอบ

```sh
npm --prefix 1.Code ci
npm --prefix 1.Code test
npm --prefix 2.Code ci
npm --prefix 2.Code test
npm --prefix 3.Test ci
cd 3.Test
npx playwright install chromium
npm test
```

Playwright ต้องเชื่อมต่อกับระบบที่ deploy แล้ว โดยใช้ `BASE_URL` หากเปลี่ยนพอร์ตจาก 8080

## โครงสร้าง

- [0.ProductBacklog/PBI#1.md](0.ProductBacklog/PBI%231.md) — User stories และ acceptance criteria
- `1.Code` — React frontend และ unit tests
- `2.Code` — Node.js backend, SQL schema และ unit tests
- `3.Test` — Playwright frontend และ API tests
- `3.Deployment` — Docker Compose

## API

| Method | Path | รายละเอียด |
|---|---|---|
| GET | `/api/health` | ตรวจสอบความพร้อมฐานข้อมูล |
| GET | `/api/courses` | รายการคอร์สทั้งหมด |
| POST | `/api/enrollments` | ลงทะเบียนด้วย `courseId`, `fullName`, `email` |

POST ส่งคืน 201 เมื่อสำเร็จ, 400 เมื่อข้อมูลไม่ถูกต้อง, 404 เมื่อไม่พบคอร์ส และ 409 เมื่ออีเมลลงทะเบียนคอร์สเดิมแล้ว
