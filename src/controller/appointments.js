import Appointment from "../database/models/appointments.js";
import User from "../database/models/users.js";
import DoctorAvailability from "../database/models/doctorAvailability.js";
import { createNotification } from "../utils/notificationHelper.js";
import { Op } from "sequelize";

// Create Appointment (Recurring or Specific Date)
export const createAppointment = async (req, res) => {
    try {
        const { availabilityId, requestedDate, reason, notes } = req.body;
        const patientId = req.user.id;

        // 1. Find the Availability Slot
        const availability = await DoctorAvailability.findByPk(availabilityId);
        if (!availability) {
            return res.status(404).json({ message: "Availability slot not found" });
        }

        // 2. Validate if the requestedDate matches the doctor's availability
        const dateObj = new Date(requestedDate);
        if (isNaN(dateObj.getTime())) {
            return res.status(400).json({ message: "Invalid date format. Use YYYY-MM-DD." });
        }

        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const requestedDay = days[dateObj.getDay()];

        // Case A: Specific Date Slot
        if (availability.specificDate && availability.specificDate !== requestedDate) {
            return res.status(400).json({ message: `This slot is only available on ${availability.specificDate}` });
        }

        // Case B: Recurring Day Slot (e.g., "Monday" or "Monday, Wednesday, Friday")
        if (!availability.specificDate && availability.dayOfWeek && !availability.dayOfWeek.includes(requestedDay)) {
            return res.status(400).json({ message: `The doctor is not available on ${requestedDay}. This slot is for: ${availability.dayOfWeek}.` });
        }

        // 3. Set Appointment Date
        const appointmentDate = new Date(`${requestedDate}T00:00:00`);

        // 4. Check for double-booking on this specific date/time
        const existingAppointment = await Appointment.findOne({
            where: {
                doctorId: availability.doctorId,
                appointmentDate,
                status: { [Op.ne]: 'cancelled' }
            }
        });

        if (existingAppointment) {
            return res.status(400).json({ message: "This specific time slot is already taken on this date." });
        }

        // 5. Create Appointment (Status defaults to 'pending')
        const appointment = await Appointment.create({
            patientId,
            doctorId: availability.doctorId,
            availabilityId,
            appointmentDate,
            reason,
            notes
        });

        // 6. Notify Doctor
        const patient = await User.findByPk(patientId);
        await createNotification(
            availability.doctorId,
            "New Pending Appointment",
            `A new appointment has been requested by ${patient.fullName} for ${requestedDate}. Please review and approve it with any time instructions.`,
            'appointment'
        );

        res.status(201).json({ message: "Appointment requested successfully. Waiting for doctor approval.", appointment });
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

// Approve Appointment (Doctor Only)
export const approveAppointment = async (req, res) => {
    try {
        const { doctorNote } = req.body;
        const appointment = await Appointment.findByPk(req.params.id);
        if (!appointment) return res.status(404).json({ message: "Appointment not found" });

        // Authorization: Only the assigned doctor or admin
        if (req.user.role !== 'admin' && req.user.id !== appointment.doctorId) {
            return res.status(403).json({ message: "Unauthorized: Only the assigned doctor can approve." });
        }

        appointment.status = 'confirmed';
        if (doctorNote) {
            appointment.doctorNote = doctorNote;
        }
        await appointment.save();

        // Format dates correctly to YYYY-MM-DD
        const dateObj = new Date(appointment.appointmentDate);
const formattedDate = !isNaN(dateObj)
    ? dateObj.toISOString().split('T')[0]
    : appointment.appointmentDate;

        // Notify Patient
        let notificationMsg = `Your appointment scheduled for ${formattedDate} has been approved by the doctor.`;
        if (doctorNote) {
            notificationMsg += ` Doctor's Note: "${doctorNote}"`;
        }

        await createNotification(
            appointment.patientId,
            "Appointment Approved ✅",
            notificationMsg,
            'appointment'
        );

        res.status(200).json({ message: "Appointment approved successfully", appointment });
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
