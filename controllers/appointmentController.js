// controllers/appointmentController
const appointmentService = require('../services/appointmentService')

async function getMyAppointments(req, res) {
  const rows = await appointmentService.getMyAppointments(req.userId);
  return res.status(200).json(rows);
}

async function createAppointment(req, res) {
  const { appointment_date, time_slot } = req.body;
  const result = await appointmentService.createAppointment(req.userId, appointment_date, time_slot);
  return res.status(201).json(result);
}

async function cancelAppointment(req, res) {
  const id = Number(req.params.id);
  const result = await appointmentService.cancelAppointment(req.userId, id);
  return res.status(200).json(result);
}

module.exports = { getMyAppointments, createAppointment, cancelAppointment };