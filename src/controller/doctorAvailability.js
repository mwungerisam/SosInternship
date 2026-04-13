import DoctorAvailability from "../database/models/doctorAvailability.js";
import User from "../database/models/users.js";

// Get all availability (Admin)
export const getAllAvailability = async (req, res) => {
    try {
        const availability = await DoctorAvailability.findAll({
            include: [{ model: User, as: 'doctor', attributes: ['fullName', 'email'] }]
        });
        res.status(200).json(availability);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get specific doctor availability
export const getDoctorAvailability = async (req, res) => {
    try {
        const availability = await DoctorAvailability.findAll({
            where: { doctorId: req.params.doctorId },
            include: [{ model: User, as: 'doctor', attributes: ['fullName', 'email'] }]
        });
        res.status(200).json(availability);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Create availability (Doctor/Admin)
export const createAvailability = async (req, res) => {
    try {
        const { doctorId, dayOfWeek, specificDate, startTime, endTime } = req.body;
        
        // Only doctor themselves or admin can create
        if (req.user.role !== 'admin' && req.user.id !== doctorId) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        const availability = await DoctorAvailability.create({
            doctorId,
            dayOfWeek,
            specificDate,
            startTime,
            endTime
        });
        res.status(201).json({ message: "Availability created", availability });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Update availability
export const updateAvailability = async (req, res) => {
    try {
        const availability = await DoctorAvailability.findByPk(req.params.id);
        if (!availability) return res.status(404).json({ message: "Availability not found" });

        if (req.user.role !== 'admin' && req.user.id !== availability.doctorId) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        await availability.update(req.body);
        res.status(200).json({ message: "Availability updated", availability });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Delete availability
export const deleteAvailability = async (req, res) => {
    try {
        const availability = await DoctorAvailability.findByPk(req.params.id);
        if (!availability) return res.status(404).json({ message: "Availability not found" });

        if (req.user.role !== 'admin' && req.user.id !== availability.doctorId) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        await availability.destroy();
        res.status(200).json({ message: "Availability deleted" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
