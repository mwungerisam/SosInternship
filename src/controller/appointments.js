import Appointment from "../database/models/appointments.js";
import User from "../database/models/users.js";
import DoctorAvailability from "../database/models/doctorAvailability.js";
import { createNotification } from "../utils/notificationHelper.js";
import { Op } from "sequelize";

// Create Appointment (Slot-Based)
export const createAppointment = async (req, res) => {
    try {
        const { availabilityId, reason, notes } = req.body;
        const patientId = req.user.id;

        // 1. Find the Availability Slot
        const availability = await DoctorAvailability.findByPk(availabilityId);
        if (!availability) {
            return res.status(404).json({ message: "Availability slot not found" });
        }

        // 2. Check if the slot is available
        if (!availability.isAvailable) {
            return res.status(400).json({ message: "This slot has already been booked" });
        }

        // 3. Determine Appointment Date
        // If it's a specific date, use it. If it's a repeating day, we still need a date 
        // (but for this simplified version, we'll assume availability has a specificDate).
        let appointmentDate;
        if (availability.specificDate) {
            appointmentDate = new Date(`${availability.specificDate}T${availability.startTime}`);
        } else {
            // Fallback: If no specificDate, the patient still needs to provide one, 
            // but the user's intent was "Specific Day".
            return res.status(400).json({ message: "This slot requires a specific date. Please contact admin." });
        }

        // 4. Create Appointment
        const appointment = await Appointment.create({
            patientId,
            doctorId: availability.doctorId,
            availabilityId,
            appointmentDate,
            reason,
            notes
        });

        // 5. Mark Slot as Unavailable (Prevent double-booking)
        availability.isAvailable = false;
        await availability.save();

        // 6. Notify Doctor
        const patient = await User.findByPk(patientId);
        await createNotification(
            availability.doctorId,
            "New Appointment Booked",
            `A new appointment has been booked by ${patient.fullName} for ${appointmentDate}.`,
            'appointment'
        );

        res.status(201).json({ message: "Appointment booked successfully", appointment });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get All Appointments (Admin)
export const getAllAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.findAll({
            include: [
                { model: User, as: 'patient', attributes: ['fullName', 'email'] },
                { model: User, as: 'doctor', attributes: ['fullName', 'email'] }
            ]
        });
        res.status(200).json(appointments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get Doctor Appointments
export const getDoctorAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.findAll({
            where: { doctorId: req.user.id },
            include: [{ model: User, as: 'patient', attributes: ['fullName', 'email'] }]
        });
        res.status(200).json(appointments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get Patient Appointments
export const getPatientAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.findAll({
            where: { patientId: req.user.id },
            include: [{ model: User, as: 'doctor', attributes: ['fullName', 'email'] }]
        });
        res.status(200).json(appointments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Cancel Appointment (Doctor/Patient/Admin)
export const cancelAppointment = async (req, res) => {
    try {
        const { cancellationReason } = req.body;
        const appointment = await Appointment.findByPk(req.params.id);
        if (!appointment) return res.status(404).json({ message: "Appointment not found" });

        // Authorization
        if (req.user.role !== 'admin' && req.user.id !== appointment.doctorId && req.user.id !== appointment.patientId) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        appointment.status = 'cancelled';
        appointment.cancellationReason = cancellationReason;
        await appointment.save();

        // Notify other party
        if (req.user.id === appointment.doctorId) {
            // Notify Patient
            await createNotification(
                appointment.patientId,
                "Appointment Cancelled",
                `Your appointment on ${appointment.appointmentDate} has been cancelled by the doctor. Reason: ${cancellationReason}`,
                'cancellation'
            );
        } else if (req.user.id === appointment.patientId) {
            // Notify Doctor
            await createNotification(
                appointment.doctorId,
                "Appointment Cancelled",
                `The appointment with patient on ${appointment.appointmentDate} has been cancelled by the patient.`,
                'cancellation'
            );
        }

        res.status(200).json({ message: "Appointment cancelled successfully", appointment });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Update Appointment (Status/Notes)
export const updateAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findByPk(req.params.id);
        if (!appointment) return res.status(404).json({ message: "Appointment not found" });

        if (req.user.role !== 'admin' && req.user.id !== appointment.doctorId) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        await appointment.update(req.body);
        res.status(200).json({ message: "Appointment updated", appointment });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Delete Appointment (Admin)
export const deleteAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findByPk(req.params.id);
        if (!appointment) return res.status(404).json({ message: "Appointment not found" });

        await appointment.destroy();
        res.status(200).json({ message: "Appointment deleted" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
