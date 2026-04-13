import express from 'express';
import { getAllAvailability, getDoctorAvailability, createAvailability, updateAvailability, deleteAvailability } from '../controller/doctorAvailability.js';
import protect, { restrictTo } from '../middleware/auth.js';

const AvailabilityRoutes = express.Router();

AvailabilityRoutes.get("/api/availability", protect, getAllAvailability);
AvailabilityRoutes.get("/api/availability/doctor/:doctorId", protect, getDoctorAvailability);
AvailabilityRoutes.post("/api/availability", protect, restrictTo('doctor', 'admin'), createAvailability);
AvailabilityRoutes.put("/api/availability/:id", protect, restrictTo('doctor', 'admin'), updateAvailability);
AvailabilityRoutes.delete("/api/availability/:id", protect, restrictTo('doctor', 'admin'), deleteAvailability);

export default AvailabilityRoutes;
