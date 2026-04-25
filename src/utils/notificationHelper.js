import Notification from "../database/models/notifications.js";

export const createNotification = async (userId, title, message, type) => {
    try {
        return await Notification.create({
            userId,
            title,
            message,
            type,
            isRead: false
        });
    } catch (error) {
        console.error("Notification error:", error);
    }
};