const express = require('express');
const mysql = require('mysql2/promise')
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken')
require('dotenv').config();

const app = express();
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  port: process.env.DB_PORT,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

//http://localhost:3000/health
app.get('/health', async (req, res) => {
  const [rows] = await db.query('SELECT 1 + 1 AS result');
  res.json({ status: 'ok', db: rows[0].result });
});

app.post('/register', async (req, res) => {
  // 1. รับข้อมูลจาก body
  const { name, email, password } = req.body;

  // 2. ตรวจว่ามีครบทุกช่องมั้ย ไม่ครบ -> 400
  if (!name || !email || !password) {
  return res.status(400).json({
    message: 'name, email, password are required'
  });
}

  // 3.ตรวจความแข็งแรงของ password ถ้าไม่ผ่าน -> 400
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    return res.status(400).json({
      message: 'password must contain an uppercase letter and length more than 8'
    })
  }

  try {
    // 4. hash password
    const hash = await bcrypt.hash(password, 10)

    // 5. inset to users table
    const [result] = await db.query('insert into users (name, email, password) values(?, ?, ?)', [name, email, hash])

    // 6. สำเร็จ -> 201 พร้อม {id, name, email}
    return res.status(201).json({
      id: result.insertId,
      name: name,
      email: email
    })

  } catch (err) {
    console.log(err)

    // 7. กรณีอีเมลซ้ำ
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Email is not available. Have you had a user account before?'
      })
    }
    return res.status(500).json({
      message: 'Internal server error'
    })
  }
})

app.post('/login', async (req, res) => {
  const { email, password } = req.body

  if(!email || !password) {
    return res.status(400).json({
      message: 'Enter your email and password'
    })
  }
  if(typeof email !== 'string') {
    return res.status(400).json({
      message: 'Email must be string'
    })
  }

  try {
    // ค้น user ด้วย email
    const [rows] = await db.query('select id, name, email, password from users where email = ?', [email])
    const user = rows[0]
    if (!user) {
      return res.status(401).json({
        message: 'User Account not found please register before'
      })
    }
    const ok = await bcrypt.compare(password, user.password)
    if (!ok) {
      return res.status(401).json({
        message: 'Password incorrect'
      })
    }
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    return res.json({ token });
  } catch(err) {
    console.error(err)
    return res.status(500).json({
      message: 'Internal server error'
    })
  }
})

// ช่วงเวลาที่ระบบเปิดจอง: 09:00 - 15:30 ทุก 30 นาที (ประกาศนอก handler ไม่ต้องสร้างใหม่ทุก request)
const ALLOWED_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30',
];

app.post('/appointments', async (req, res) => {
  // 1. อ่าน token จาก header
  const authHeader = req.headers.authorization; // "Bearer xxxx"
  if (!authHeader) {
    return res.status(401).json({ message: 'Missing token' });
  }

  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Invalid authorization header' });
  }

  // 2. ถอดรหัส token
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    console.error(err);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  const userId = payload.id; // user_id มาจาก token เท่านั้น

  // 3. รับและตรวจข้อมูลจาก body
  const { appointment_date, time_slot } = req.body;

  if (!appointment_date || !time_slot) {
    return res.status(400).json({
      message: 'appointment_date and time_slot are required',
    });
  }

  if (typeof appointment_date !== 'string' || typeof time_slot !== 'string') {
    return res.status(400).json({
      message: 'appointment_date and time_slot must be strings',
    });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointment_date)) {
    return res.status(400).json({ message: 'appointment_date must be YYYY-MM-DD' });
  }

  // เช็คว่าเป็นวันที่จริง (เช่น 2026-99-99 หรือ 2026-02-30 จะไม่ผ่าน)
  const parsed = new Date(`${appointment_date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== appointment_date) {
    return res.status(400).json({ message: 'appointment_date is not a valid date' });
  }

  // ห้ามจองย้อนหลัง (เทียบกับวันนี้ตามเวลาไทย; รูปแบบ YYYY-MM-DD เทียบเป็น string ได้)
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
  if (appointment_date < today) {
    return res.status(400).json({ message: 'appointment_date must not be in the past' });
  }

  if (!ALLOWED_SLOTS.includes(time_slot)) {
    return res.status(400).json({ message: 'time_slot is not available in the system' });
  }

  try {
    // 4. เช็คว่าช่วงนั้นถูกจองไปแล้วหรือยัง
    const [rows] = await db.query(
      'SELECT id FROM appointments WHERE appointment_date = ? AND time_slot = ? AND status <> ?',
      [appointment_date, time_slot, 'cancelled']
    );

    if (rows.length > 0) {
      return res.status(409).json({ message: 'This time slot is already booked' });
    }

    // 5. insert แล้วตอบ 201
    const [result] = await db.query(
      'INSERT INTO appointments (user_id, appointment_date, time_slot) VALUES (?, ?, ?)',
      [userId, appointment_date, time_slot]
    );

    return res.status(201).json({
      id: result.insertId,
      appointment_date,
      time_slot,
      status: 'booked',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

app.get('/appointments/me', async (req, res) => {
  // 1. อ่าน token จาก header
  const authHeader = req.headers.authorization;
  if(!authHeader) {
    return res.status(401).json({
      message: 'Missing tokem'
    })
  }
  console.log('authHeader', authHeader)
  const [schema, token] = authHeader.split(' ');
  if(schema !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Invalid authorization header'})
  }

  // 2. verify
  let payload;
  try{
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch(err) {
    console.error(err)
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
  console.log('payload: ', payload)
  // 3. ใช้ user.id จาก token 
  const userId = payload.id;

  // 3. ดึงรายการนัดหมาย
  try{
    const [rows] = await db.query(
      `SELECT id,
              DATE_FORMAT (appointment_date, '%Y-%m-%d') AS appointment,
              time_slot,
              status
        FROM appointments
        WHERE user_id = ?
        ORDER BY appointment_date, time_slot`,
        [userId] 
      )
    
    console.log(rows)
    return res.status(200).json(rows)
    
  } catch(err) {
    console.error(err)
    return res.status(500).json({ message: 'Internal server error' });
  }
})

app.delete('/appointments/:id', async (req, res) => {

  const authHeader = req.headers.authorization;
  if(!authHeader) {
    return res.status(401).json({ message: 'Missing token '});
  }

  const id = Number(req.params.id);

  if (typeof id !== 'number' || !id) {
    return res.status(400).json({ message: 'Invalid appointment id' });
  }


  const [schema, token] = authHeader.split(' ');
  if(schema !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Invalid token' })
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    console.error(err);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  const userId = payload.id; // user_id มาจาก token เท่านั้น
  
  try{
    const [rows] = await db.query(
      'SELECT id, user_id, status FROM appointments WHERE id = ?',
      [id]
    );
    if(rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' })
    }
    if(rows[0].user_id !== userId) {
      return res.status(403).json({ message: 'No access to the select appointments' })
    }
    if(rows[0].status === 'cancelled') {
      return res.status(409).json({ message: 'The selected appointment has already been cancelled.' })
    }

   await db.query(
      "UPDATE appointments SET status = 'cancelled' WHERE id = ? AND user_id = ?",
      [id, userId]
    );

    return res.status(200).json({ id, status: 'cancelled' });

  } catch(err) {
    console.error(err)
    return res.status(500).json({ message: 'Internal server error' })
  }
})

app.listen(3000, () => console.log('running on 3000'));