// controllers/appointmentController
const appointmentService = require('../services/appointmentService')
const AppError = require('../errors/AppError');

const STATUS_BY_TYPE = {
  VALIDATION: 400,
  CONFLICT: 409,
  NOT_FOUND: 404,
  FORBIDDEN: 403,
};

async function getMyAppointments(req, res) {
  try{
    const rows = await appointmentService.getMyAppointments(req.userId);
    return res.status(200).json(rows);
  } catch(err) {
      console.error(err);
      return res.status(500).json({ message: 'Internal server error' });
  }
}

async function createAppointment(req, res) {
  try {
    const { appointment_date, time_slot } = req.body;
    const result = await appointmentService.createAppointment(req.userId, appointment_date, time_slot);
    return res.status(201).json(result);
  } catch (err) {
    if(err instanceof AppError) {
      return res.status(STATUS_BY_TYPE[err.type] ?? 500).json({message: err.message});
    }
    else{
      console.error(err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  }
}

async function cancelAppointment(req, res) {
  try{
    const id = Number(req.params.id);
    const result = await appointmentService.cancelAppointment(req.userId, id);
    return res.status(200).json(result);
  } catch(err) {
    if(err instanceof AppError) {
      return res.status(STATUS_BY_TYPE[err.type] ?? 500).json({message: err.message});
    }
    else{
      console.error(err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  }
}

module.exports = { getMyAppointments, createAppointment, cancelAppointment };