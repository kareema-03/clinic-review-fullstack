const express = require('express');
require('dotenv').config();
const db = require('./db')
const app = express();
app.use(express.json());

// Routesroutes
const appointmentRoutes = require('./routes/appointmentRoutes');
const authRoutes = require('./routes/authRoutes');

app.use('/appointments', appointmentRoutes);
app.use('/', authRoutes);

//http://localhost:3000/health
app.get('/health', async (req, res) => {
  const [rows] = await db.query('SELECT 1 + 1 AS result');
  res.json({ status: 'ok', db: rows[0].result });
});

app.listen(3000, () => console.log('running on 3000'));