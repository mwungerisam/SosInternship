import express from 'express';
import { 
    createAppointment, 
    getAllAppointments, 
    getDoctorAppointments, 
    getPatientAppointments, 
    cancelAppointment, 
    updateAppointment, 
    deleteAppointment 
} from '../controller/appointments.js';
import protect, { restrictTo } from '../middleware/auth.js';

const AppointmentRoutes = express.Router();

AppointmentRoutes.post("/api/appointments", protect, restrictTo('patient'), createAppointment);
AppointmentRoutes.get("/api/appointments/doctor", protect, restrictTo('doctor'), getDoctorAppointments);
AppointmentRoutes.get("/api/appointments/patient", protect, restrictTo('patient'), getPatientAppointments);
AppointmentRoutes.put("/api/appointments/:id/cancel", protect, cancelAppointment);

// Admin / General routes
AppointmentRoutes.get("/api/appointments", protect, restrictTo('admin'), getAllAppointments);
AppointmentRoutes.put("/api/appointments/:id", protect, updateAppointment);
AppointmentRoutes.delete("/api/appointments/:id", protect, restrictTo('admin'), deleteAppointment);

export default AppointmentRoutes;
