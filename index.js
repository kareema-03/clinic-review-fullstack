const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const auth = require('./middlewares/auth');
require('dotenv').config();
const db = require('./db')
const app = express();
app.use(express.json());

// Routesroutes
const appointmentRoutes = require('./routes/appointmentRoutes');

app.use('/appointments', appointmentRoutes);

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

// app.delete('/appointments/:id', auth, async (req, res) => {
//   const userId = req.userId;
//   const id = Number(req.params.id);

//   if (typeof id !== 'number' || !id) {
//     return res.status(400).json({ message: 'Invalid appointment id' });
//   }

//   try{
//     const [rows] = await db.query(
//       'SELECT id, user_id, status FROM appointments WHERE id = ?',
//       [id]
//     );
//     if(rows.length === 0) {
//       return res.status(404).json({ message: 'Appointment not found' })
//     }
//     if(rows[0].user_id !== userId) {
//       return res.status(403).json({ message: 'No access to the select appointments' })
//     }
//     if(rows[0].status === 'cancelled') {
//       return res.status(409).json({ message: 'The selected appointment has already been cancelled.' })
//     }

//    await db.query(
//       "UPDATE appointments SET status = 'cancelled' WHERE id = ? AND user_id = ?",
//       [id, userId]
//     );

//     return res.status(200).json({ id, status: 'cancelled' });

//   } catch(err) {
//     console.error(err)
//     return res.status(500).json({ message: 'Internal server error' })
//   }
// })

app.listen(3000, () => console.log('running on 3000'));