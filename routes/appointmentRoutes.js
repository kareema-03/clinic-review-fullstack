const express = require('express');
const auth = require("../middlewares/auth");
const appointmentController = require('../controllers/appointmentController');

const router = express.Router();

router.get('/me', auth, appointmentController.getMyAppointments);
router.post('/', auth, appointmentController.createAppointment);
router.delete('/:id', auth, appointmentController.cancelAppointment);

module.exports = router;