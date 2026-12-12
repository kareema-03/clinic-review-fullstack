// repositories/appointmentRepository
const db = require('../db');

async function findByUserId(userId) {
  const [rows] = await db.query(
      `SELECT id,
              DATE_FORMAT (appointment_date, '%Y-%m-%d') AS appointment_date,
              time_slot,
              status
        FROM appointments
        WHERE user_id = ?
        ORDER BY appointment_date, time_slot`,
        [userId] 
      )
    return rows;
}

async function findActiveBySlot(appointment_date, time_slot) {
  const [rows] = await db.query(
    `SELECT id 
     FROM appointments 
     WHERE appointment_date =  ?
       AND time_slot = ?
       AND status <> ?`
    ,[appointment_date, time_slot, 'cancelled']
  )
  return rows;
}

async function create(userId, appointment_date, time_slot){
  const [result] = await db.query(
    `INSERT INTO appointments (user_id, appointment_date, time_slot) VALUES (?, ?, ?)`
    ,[userId, appointment_date, time_slot]
  )
  return result.insertId;
}

async function findById(id) {
  const [rows] = await db.query(
    `SELECT id, user_id, status FROM appointments WHERE id = ?`, [id]
  );
  return rows;
}

async function markCancelled(userId, id) {
  await db.query("UPDATE appointments SET status = 'cancelled' WHERE id = ? AND user_id = ?",
    [id, userId]
   );
}

module.exports = { findByUserId, findActiveBySlot, create, findById, markCancelled }