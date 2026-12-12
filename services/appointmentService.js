// services/appointmentService
const appointmentRepository = require('../repositories/appointmentRepository')
const AppError = require('../errors/AppError');

const ALLOWED_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30',
];

async function getMyAppointments(userId) {
  return appointmentRepository.findByUserId(userId);
}

async function createAppointment(userId, appointment_date, time_slot) {
  if(!appointment_date || !time_slot) {
    throw new AppError('VALIDATION', 'appointment_date and time_slot are required');
  }
  if(typeof appointment_date !== 'string' || typeof time_slot !== 'string') {
    throw new AppError('VALIDATION', 'appointment_date and time_slot must be strings');
  }
  // check format
   if (!/^\d{4}-\d{2}-\d{2}$/.test(appointment_date)) {
    throw new AppError('VALIDATION','appointment_date must be YYYY-MM-DD');
  }
  // เช็คว่าเป็นวันที่จริง
  const parsed = new Date(`${appointment_date}T00:00:00Z`);
   if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== appointment_date) {
   throw new AppError('VALIDATION', 'appointment_date is not a valid date');
  }

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
  if (appointment_date < today) {
    throw new AppError('VALIDATION', 'appointment_date must not be in the past');
  }

  if (!ALLOWED_SLOTS.includes(time_slot)) {
    throw new AppError('VALIDATION', 'time_slot is not available in the system');
  }

  // เช็คว่าช่วงเวบานั้นถูกจองหรือยัง
  const rows = await appointmentRepository.findActiveBySlot(appointment_date, time_slot);
  if(rows.length > 0) {
    throw new AppError('CONFLICT', 'This time slot is already booked');
  }
  
  // insert
  const id = await appointmentRepository.create(userId, appointment_date, time_slot);
  
  return { id, appointment_date, time_slot, status: 'booked'};

}

async function cancelAppointment(userId, id){
  if(!Number.isInteger(id) || id <= 0) {
    throw new AppError('VALIDATION', 'Invalid appointment id');
  }
  const rows = await appointmentRepository.findById(id)
  const appointment = rows[0];
  if(rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Appointment not found');
  }
  if(appointment.user_id !== userId) {
    throw new AppError('FORBIDDEN', 'You do not have permission to cancel this appointment');
  }
  if(appointment.status === 'cancelled') {
    throw new AppError('CONFLICT', 'The selected appointment has already been cancelled.');
  }
  await appointmentRepository.markCancelled(userId,id);
  return { id, status: 'cancelled' }
}

module.exports = { getMyAppointments, createAppointment, cancelAppointment };