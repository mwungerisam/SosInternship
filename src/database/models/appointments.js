import { DataTypes, Model } from "sequelize";
import sequelize from "../../config/db.js";
import User from "./users.js";
import DoctorAvailability from "./doctorAvailability.js";

class Appointment extends Model {}

Appointment.init({
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false
    },
    patientId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' }
    },
    doctorId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' }
    },
    availabilityId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'doctor_availability', key: 'id' }
    },
    appointmentDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    doctorNote: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    reason: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: 'pending',
        allowNull: false
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    cancellationReason: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    sequelize,
    modelName: 'Appointment',
    tableName: 'appointments',
    timestamps: true
});

// Associations
Appointment.belongsTo(User, { as: 'patient', foreignKey: 'patientId' });
Appointment.belongsTo(User, { as: 'doctor', foreignKey: 'doctorId' });
Appointment.belongsTo(DoctorAvailability, { as: 'availability', foreignKey: 'availabilityId' });

User.hasMany(Appointment, { as: 'patientAppointments', foreignKey: 'patientId' });
User.hasMany(Appointment, { as: 'doctorAppointments', foreignKey: 'doctorId' });
DoctorAvailability.hasOne(Appointment, { as: 'appointment', foreignKey: 'availabilityId' });

export default Appointment;
